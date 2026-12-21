import type { PodTelemetry } from '../types/scada';
import type { ScenarioProfile, SimulationStepInput } from './plantEngine';
import { fraction, WATER_CP, LATENT_J_KG } from './engineering';

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function wave(tick: number, freq: number, phase = 0): number {
  return Math.sin(tick * freq + phase);
}


const POD_CONFIGS = [
  { id: 'POD-A1', name: 'GPU Pod Alpha', workloadType: 'Foundation Model Training', gpuCount: 256, weight: 0.28 },
  { id: 'POD-A2', name: 'GPU Pod Beta', workloadType: 'LLM Distributed Pre-Train', gpuCount: 256, weight: 0.26 },
  { id: 'POD-A3', name: 'GPU Pod Gamma', workloadType: 'Real-Time Inference Cluster', gpuCount: 256, weight: 0.24 },
  { id: 'POD-A4', name: 'GPU Pod Delta', workloadType: 'Multimodal Tensor Compute', gpuCount: 256, weight: 0.22 },
];

// Steady-state theoretical facility. Only the selected profile and explicit
// facility controls affect this model. No scaling of prototype sensor readings.
export function projectFacility(input: SimulationStepInput, profile: ScenarioProfile) {
  const { controls: c, tick, faults, thresholds } = input;
  const ambientDryBulbC = profile.ambientDryBulbC;
  const ambientWetBulbC = profile.ambientWetBulbC;
  const itComputeLoadMw = clamp(profile.baseItLoadMw + profile.volatility * wave(tick, 0.015), 0.1, 12);
  const pump2Pct = c.cduPump2Active ? Math.min(fraction(c.cduPump2VfdPct),
    faults.cduPump2Fault || profile.id === 'pump-fault' ? 0.18 : 1) * 100 : 0;
  const pump2FlowLpm = 7400 * pump2Pct / 100;
  // The dedicated primary pump remains at 78% irrespective of the bench drive.
  const primaryFlowLpm = 7400 * 0.78 + pump2FlowLpm;
  const cduPressureBar = 3.4 * (primaryFlowLpm / 11400) ** 2;
  const towerApproachC = 4.6 + Math.max(0, ambientWetBulbC - 20) * 0.14;
  const unassistedC = ambientWetBulbC + towerApproachC;
  const targetC = clamp(c.targetSupplyTempC, 20, 34);
  const supplyTempC = Math.min(unassistedC, targetC);
  const chillerBackupLoadKw = (unassistedC - supplyTempC) * primaryFlowLpm / 60 * WATER_CP / 1000 / 5;
  const dlcHeatMw = itComputeLoadMw * 0.85;
  const deltaTC = dlcHeatMw * 1e6 / (primaryFlowLpm / 60 * WATER_CP);
  const returnTempC = supplyTempC + deltaTC;
  const heatExchangerEffPct = 91.5 - Math.abs(primaryFlowLpm - 11400) * 0.00055;
  const availableMw = dlcHeatMw * fraction(c.recoveryBypassValvePct) * fraction(heatExchangerEffPct);
  const carnot = Math.max(0, returnTempC - ambientDryBulbC) / (returnTempC + 273.15);
  const orcInputMw = c.orcGeneratorEnabled && carnot > 0 ? availableMw * 0.28 * fraction(c.orcTargetLoadPct) : 0;
  const orcThermalEffPct = orcInputMw > 0 ? 35 * carnot : 0;
  const orcElectricOutputKw = orcInputMw * 1000 * orcThermalEffPct / 100;
  const sourceMw = c.heatPumpEnabled ? availableMw - orcInputMw : 0;
  const systemCop = sourceMw > 0 ? clamp(4.65 - (42 - returnTempC) * 0.05, 3.1, 5.4) : null;
  const compressorKw = systemCop ? sourceMw * 1000 / (systemCop - 1) : 0;
  const heatPumpExportMw = sourceMw + compressorKw / 1000;
  const wasteHeatCapturedMw = orcInputMw + sourceMw;
  const heatRejectedMw = itComputeLoadMw - sourceMw - orcElectricOutputKw / 1000;
  const netElectricSavingKw = orcElectricOutputKw - compressorKw;
  const dailyCo2AvoidedTons = 24 * (heatPumpExportMw * 0.20 + netElectricSavingKw / 1000 * 0.34);

  // One-pass tower balance at constant inventory. Gross demand includes
  // blowdown once. Only the accepted permeate and condensate displace makeup.
  const evaporationLossLpm = heatRejectedMw * 1e6 * 0.75 / LATENT_J_KG * 60;
  const blowdownLpm = evaporationLossLpm / 3;
  const condensateCaptureLpm = evaporationLossLpm * 0.44;
  const roConductivityUs = (faults.roFoulingFault ? 31.5 : 11.4) + (c.roSkidMode === 'BYPASS' ? 18 : 0);
  const divert = roConductivityUs > thresholds.highRoConductivityUs + 12;
  const yieldFraction = c.roSkidMode === 'AUTO' ? 0.92 : c.roSkidMode === 'FLUSH' ? 0.58 : 0;
  const blowdownReclaimedLpm = divert ? 0 : blowdownLpm * yieldFraction * (faults.roFoulingFault ? 0.62 : 1);
  const totalRecoveredLpm = condensateCaptureLpm + blowdownReclaimedLpm;
  const rawMakeupLpm = evaporationLossLpm + blowdownLpm - totalRecoveredLpm;
  const recoveryEfficiencyPct = 100 * totalRecoveredLpm / (evaporationLossLpm + blowdownLpm);
  const wueLkWh = rawMakeupLpm * 60 / (itComputeLoadMw * 1000);
  const coolingAuxKw = 128 * (0.78 ** 3 + (pump2Pct / 100) ** 3) + 192 * 0.7 ** 3 + chillerBackupLoadKw + compressorKw;
  const waterTreatmentKw = (c.roSkidMode === 'BYPASS' ? 24 : 92) + blowdownReclaimedLpm * 0.55;
  const totalFacilityLoadMw = itComputeLoadMw + (coolingAuxKw + waterTreatmentKw) / 1000;
  const netGridDrawMw = totalFacilityLoadMw - orcElectricOutputKw / 1000;
  const pue = totalFacilityLoadMw / itComputeLoadMw;

  const pods: PodTelemetry[] = POD_CONFIGS.map(({ weight, ...pod }) => ({
    ...pod, itLoadMw: itComputeLoadMw * weight, gpuUtilizationPct: itComputeLoadMw / 12 * 100,
    supplyTempC, returnTempC, deltaTC, flowLpm: primaryFlowLpm * weight,
    pressureBar: cduPressureBar, thermalCapturedMw: wasteHeatCapturedMw * weight,
    status: returnTempC >= thresholds.highGpuReturnTempC ? 'warning'
      : returnTempC >= thresholds.highGpuReturnTempC - 4 ? 'elevated' : 'optimal',
  }));

  return {
    ambientDryBulbC, ambientWetBulbC, pods,
    cooling: {
      supplyTempC, returnTempC, deltaTC, primaryFlowLpm, secondaryFlowLpm: primaryFlowLpm * 0.94,
      pump2FlowLpm, pump2Pct, cduPressureBar, heatRejectedMw, heatExchangerEffPct, towerApproachC, chillerBackupLoadKw,
    },
    water: {
      wueLkWh, recoveryEfficiencyPct, condensateCaptureLpm, blowdownReclaimedLpm, blowdownLpm,
      totalRecoveredLpm, rawMakeupLpm, evaporationLossLpm, dailyWaterSavedKl: totalRecoveredLpm * 1440 / 1000,
      bufferTankLevelPct: 74, condensateTankLevelPct: 63, roPermeateTankPct: 81.5,
      roConductivityUs, roPh: 7.15, turbidityNtu: faults.roFoulingFault ? 1.42 : 0.24,
    },
    energy: {
      wasteHeatCapturedMw, orcElectricOutputKw, heatPumpExportMw, compressorKw, systemCop,
      orcThermalEffPct, recoverySharePct: wasteHeatCapturedMw / itComputeLoadMw * 100,
      dailyCo2AvoidedTons, annualCo2AvoidedTons: dailyCo2AvoidedTons * 365, netElectricSavingKw,
      dailyElectricMwh: orcElectricOutputKw * 24 / 1000, dailyHeatMwh: heatPumpExportMw * 24,
    },
    power: {
      totalFacilityLoadMw, itComputeLoadMw, coolingAuxKw, waterTreatmentKw, orcOffsetKw: orcElectricOutputKw,
      netGridDrawMw, pue, ere: (netGridDrawMw - heatPumpExportMw) / itComputeLoadMw,
      gridVoltageKv: 13.8, powerFactor: 0.972, thdPct: 2.1,
    },
  };
}
