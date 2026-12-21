import type { EquipmentControls, PrototypeTelemetry } from '../types/scada';
import type { ScenarioProfile } from './plantEngine';

export const WATER_CP = 4184; // J/(kg K)
export const WATER_DENSITY = 1; // kg/L, constant-density approximation
export const LATENT_J_KG = 2_430_000;
export const MIN_FLOW_LPM = 0.55;
export const LOW_LEVEL_PCT = 10;
export const TRIP_C = 88;

// Nominal design assumptions only. Limits keep the lumped model within its intended range.
export const RATING_FIELDS = {
  heaterW: ['Heater (W)', 10, 300, 1],
  fanW: ['Fan (W)', 1, 30, 1],
  pumpW: ['Pump (W)', 1, 40, 1],
  maxFlowLpm: ['Pump at full speed (L/min)', 0.6, 4, 0.05],
  reservoirL: ['Tank capacity (L)', 1, 20, 0.1],
  busV: ['DC bus (V)', 5, 24, 0.1],
  maxBusA: ['DC current limit (A)', 5, 50, 0.5],
  seebeckVperK: ['TEG array (V/K)', 0.01, 0.5, 0.005],
  internalOhm: ['TEG resistance (Ω)', 0.5, 30, 0.1],
} as const;

export type Ratings = Record<keyof typeof RATING_FIELDS, number>;
export const DEFAULT_RATINGS: Ratings = {
  heaterW: 200, fanW: 10, pumpW: 21, maxFlowLpm: 1.65, reservoirL: 4,
  busV: 12, maxBusA: 20, seebeckVperK: 0.16, internalOhm: 5,
};

export function checkRatings(r: Ratings) {
  for (const key of Object.keys(RATING_FIELDS) as (keyof Ratings)[]) {
    const [name, min, max] = RATING_FIELDS[key];
    if (!Number.isFinite(r[key]) || r[key] < min || r[key] > max) throw new RangeError(name);
  }
  if (r.heaterW + r.pumpW + r.fanW > r.busV * r.maxBusA) {
    throw new RangeError('Combined rated load exceeds the supply rating');
  }
}

export function fraction(percent: number) {
  return Number.isFinite(percent) ? Math.max(0, Math.min(100, percent)) / 100 : 0;
}

export function ratio(numerator: number, denominator: number) {
  const result = denominator > 0 && Number.isFinite(denominator) ? numerator / denominator : NaN;
  return Number.isFinite(result) ? result : null;
}

export function massFlowKgS(flowLpm: number) {
  if (!Number.isFinite(flowLpm) || flowLpm < 0) throw new RangeError('Invalid flow');
  return flowLpm * WATER_DENSITY / 60;
}

export function waterHeatW(flowLpm: number, inletC: number, outletC: number) {
  if (!Number.isFinite(inletC) || !Number.isFinite(outletC)) throw new RangeError('Invalid temperature');
  return massFlowKgS(flowLpm) * WATER_CP * (outletC - inletC);
}

export function wattHours(watts: number, seconds: number) {
  if (![watts, seconds].every(v => Number.isFinite(v) && v >= 0)) throw new RangeError('Invalid power or duration');
  return watts * seconds / 3600;
}

export const BLOCK_CAPACITY_J_K = 520;

export function initialBench(ambientC: number, ratings: Ratings) {
  return {
    ambientC, blockC: ambientC, inletC: ambientC, overTemp: false,
    reservoirL: ratings.reservoirL * 0.8,
    ...zeroCounters(),
  };
}

export function zeroCounters() {
  return {
    runtimeSeconds: 0, totalWaterCirculatedL: 0, waterRecoveredMl: 0, evaporatedMl: 0,
    recoveredEnergyWh: 0, heaterEnergyWh: 0, tegThermalEnergyWh: 0, smpsEnergyWh: 0,
  };
}
export type BenchState = ReturnType<typeof initialBench>;

export function tegOutput(hotC: number, coldC: number, thermalW: number, loadPct: number, r: Ratings) {
  const deltaK = Math.max(0, hotC - coldC);
  const load = fraction(loadPct);
  if (![hotC, coldC, thermalW].every(Number.isFinite) || coldC <= -273.15 || thermalW < 0) {
    throw new RangeError('Invalid TEG conditions');
  }
  // Resistive load ranges from open circuit to matched load. Cap delivered
  // power by the available heat and a fraction of the Carnot limit.
  const resistance = load > 0 ? r.internalOhm / load : 0;
  const idealCurrent = r.seebeckVperK * deltaK / (r.internalOhm + resistance);
  const efficiencyLimit = deltaK > 0 ? Math.min(0.065, 0.4 * deltaK / (hotC + 273.15)) : 0;
  const current = load > 0 ? Math.min(idealCurrent, Math.sqrt(thermalW * efficiencyLimit / resistance)) : 0;
  const voltage = current * resistance;
  const power = voltage * current;
  return {
    tegHotTempC: hotC, tegColdTempC: coldC, tegDeltaTC: deltaK, tegThermalInputW: thermalW,
    tegVoltageV: voltage, tegCurrentA: current, tegPowerW: power,
    tegEfficiencyPct: ratio(100 * power, thermalW),
  };
}

interface BenchInput {
  profile: ScenarioProfile;
  controls: EquipmentControls;
  pumpFault: boolean;
  thermalFault: boolean;
  stopped: boolean;
  ratings: Ratings;
}

function sample(s: BenchState, input: BenchInput): PrototypeTelemetry {
  const { profile, controls: c, ratings: r, stopped, pumpFault, thermalFault } = input;
  const level = 100 * s.reservoirL / r.reservoirL;
  const dry = level <= LOW_LEVEL_PCT;
  const pump = !stopped && !dry && c.cduPump1Active
    ? Math.min(fraction(c.cduPump1VfdPct), pumpFault ? 0.12 : 1) : 0;
  const fan = !stopped && c.coolingFan1Active ? fraction(c.coolingFan1SpeedPct) : 0;
  const flow = pump * r.maxFlowLpm;
  const heaterInhibit = stopped ? 'Emergency stop' : dry ? 'Low reservoir'
    : flow < MIN_FLOW_LPM ? 'Insufficient flow' : s.overTemp || s.blockC >= TRIP_C ? 'Overtemperature' : null;
  const requestedDuty = c.masterMode === 'AUTO' ? profile.baseHeaterDutyPct : c.heaterDutyPct;
  const duty = c.heaterEnabled && !heaterInhibit ? fraction(requestedDuty) : 0;
  const heaterPowerW = r.heaterW * duty;
  const cpuFanPowerW = r.fanW * fan ** 3;
  const waterPumpPowerW = r.pumpW * pump ** 3;
  const totalCoolingPowerW = waterPumpPowerW + cpuFanPowerW;
  const smpsPowerW = heaterPowerW + totalCoolingPowerW;

  const capacityRate = massFlowKgS(flow) * WATER_CP;
  const gradient = Math.max(0, s.blockC - s.inletC);
  const conductance = (thermalFault ? 0.65 : 3.5) * Math.sqrt(flow / 1.25);
  const directW = capacityRate > 0 ? -Math.expm1(-conductance / capacityRate) * capacityRate * gradient : 0;
  const tegInputW = Math.min(gradient * 0.95, heaterPowerW * 0.3);
  const teg = tegOutput(s.blockC, s.inletC, tegInputW, c.tegEnabled ? c.tegLoadPct : 0, r);
  const waterW = directW + tegInputW - teg.tegPowerW;
  const outletC = s.inletC + (ratio(waterW, capacityRate) ?? 0);
  const heatRemovedByWaterW = waterHeatW(flow, s.inletC, outletC);
  const heatToAirW = 0.52 * (s.blockC - s.ambientC);
  const towerRejectionW = (2 + (pump ? 34 * fan : 0)) * (s.inletC - s.ambientC);
  const inletHumidityPct = profile.ambientRhPct;
  const latentW = pump ? Math.max(0, towerRejectionW) * fan * (1 - inletHumidityPct / 100) : 0;
  const evaporationRateMlMin = latentW / LATENT_J_KG * 60_000 / WATER_DENSITY;
  const waterRecoveryRateMlMin = evaporationRateMlMin * (0.35 + 0.35 * fan);
  const outletHumidityPct = Math.min(100, inletHumidityPct + evaporationRateMlMin * 12);

  return {
    runtimeSeconds: s.runtimeSeconds, esp32Connected: false, usbSerialBaud: 115200, smpsOnline: !stopped,
    ambientTempC: s.ambientC, heatLoadTempC: s.blockC, waterInletTempC: s.inletC,
    waterOutletTempC: outletC, waterDeltaTC: outletC - s.inletC, waterFlowLpm: flow,
    waterMassFlowKgS: massFlowKgS(flow), totalWaterCirculatedL: s.totalWaterCirculatedL,
    waterRecoveredMl: s.waterRecoveredMl, waterRecoveryRateMlMin, evaporationRateMlMin,
    evaporatedMl: s.evaporatedMl, netLossMl: Math.max(0, s.evaporatedMl - s.waterRecoveredMl),
    netLossRateMlMin: evaporationRateMlMin - waterRecoveryRateMlMin,
    waterRecoveryPct: ratio(100 * s.waterRecoveredMl, s.evaporatedMl),
    reservoirVolumeL: s.reservoirL, reservoirCapacityL: r.reservoirL, reservoirLevelPct: level,
    inletHumidityPct, outletHumidityPct, smpsVoltageV: stopped ? 0 : r.busV,
    smpsCurrentA: smpsPowerW / r.busV, smpsPowerW, heaterPowerW, cpuFanPowerW, waterPumpPowerW,
    totalCoolingPowerW, heaterInhibit, actualHeaterDutyPct: duty * 100, actualPumpPct: pump * 100, actualFanPct: fan * 100,
    heatRemovedByWaterW, heatToAirW, towerRejectionW, coolingPerformanceRatio: ratio(heatRemovedByWaterW, totalCoolingPowerW),
    ...teg, recoveredEnergyWh: s.recoveredEnergyWh, tegThermalEnergyWh: s.tegThermalEnergyWh,
    smpsEnergyWh: s.smpsEnergyWh, heaterEnergyWh: s.heaterEnergyWh,
  };
}

// Each step integrates the preceding sample, then publishes the new endpoint.
// This keeps command changes instantaneous without adding time to the counters.
export function advanceBench(input: BenchInput, seconds: number, previous?: BenchState) {
  const { ratings, profile } = input;
  checkRatings(ratings);
  if (!Number.isFinite(seconds) || seconds < 0 || seconds > 3600) throw new RangeError('Invalid time step');
  const s = previous ? { ...previous } : initialBench(profile.ambientDryBulbC, ratings);
  if (Object.values(s).some(v => typeof v === 'number' && !Number.isFinite(v))
    || s.reservoirL < 0 || s.reservoirL > ratings.reservoirL
    || Object.keys(zeroCounters()).some(k => s[k as keyof ReturnType<typeof zeroCounters>] < 0)
    || s.waterRecoveredMl > s.evaporatedMl || s.recoveredEnergyWh > s.tegThermalEnergyWh) {
    throw new RangeError('Invalid physical state');
  }
  for (let remaining = seconds; remaining > 0; remaining -= 1) {
    const dt = Math.min(1, remaining);
    const p = sample(s, input);
    const storedW = p.heaterPowerW - p.heatRemovedByWaterW - p.tegPowerW - p.heatToAirW;
    s.blockC += dt * storedW / BLOCK_CAPACITY_J_K;
    s.overTemp = s.blockC >= TRIP_C || (s.overTemp && s.blockC > TRIP_C - 8);
    if (s.reservoirL > 0) {
      s.inletC += dt * (p.heatRemovedByWaterW - p.towerRejectionW) / (s.reservoirL * WATER_DENSITY * WATER_CP);
    }
    s.ambientC += (profile.ambientDryBulbC - s.ambientC) * (1 - Math.exp(-dt / 90));
    s.runtimeSeconds += dt;
    s.totalWaterCirculatedL += p.waterFlowLpm * dt / 60;
    const evaporated = Math.min(1000 * s.reservoirL, p.evaporationRateMlMin * dt / 60);
    const recovered = Math.min(evaporated, p.waterRecoveryRateMlMin * dt / 60);
    s.waterRecoveredMl += recovered;
    s.evaporatedMl += evaporated;
    s.reservoirL = Math.max(0, s.reservoirL - (evaporated - recovered) / 1000);
    s.recoveredEnergyWh += wattHours(p.tegPowerW, dt);
    s.tegThermalEnergyWh += wattHours(p.tegThermalInputW, dt);
    s.heaterEnergyWh += wattHours(p.heaterPowerW, dt);
    s.smpsEnergyWh += wattHours(p.smpsPowerW, dt);
  }
  return { state: s, proto: sample(s, input) };
}
