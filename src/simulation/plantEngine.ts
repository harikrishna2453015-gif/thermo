import {
  AlarmEvent,
  AlarmThresholds,
  EquipmentControls,
  FaultInjectionState,
  HistoricalRecord,
  PlantTelemetry,
  SafetyInterlock,
  ScenarioId,
  SensorTag,
  TelemetryPoint,
} from '../types/scada';
import { advanceBench, DEFAULT_RATINGS, LOW_LEVEL_PCT, MIN_FLOW_LPM, TRIP_C } from './engineering';
import type { Ratings, BenchState } from './engineering';
import { formatTimeShort } from '../utils/units';
import { projectFacility } from './facility';

export interface ScenarioProfile {
  id: ScenarioId;
  name: string;
  shortName: string;
  description: string;
  baseItLoadMw: number;
  baseHeaterDutyPct: number;
  ambientDryBulbC: number;
  ambientWetBulbC: number;
  ambientRhPct: number;
  volatility: number;
  recommendedValvePct: number;
}

export const SCENARIO_PROFILES: Record<ScenarioId, ScenarioProfile> = {
  'nominal-training': {
    id: 'nominal-training',
    name: 'Nominal AI Training',
    shortName: 'Nominal',
    description: 'Balanced benchtop heat load & 12 MW cluster twin with steady TEG & mist recovery.',
    baseItLoadMw: 9.6,
    baseHeaterDutyPct: 72,
    ambientDryBulbC: 26.8,
    ambientWetBulbC: 19.0,
    ambientRhPct: 48.5,
    volatility: 0.16,
    recommendedValvePct: 82,
  },
  'peak-inference': {
    id: 'peak-inference',
    name: 'Peak LLM Inference',
    shortName: 'Peak Load',
    description: 'High thermal flux burst pushing heater & GPU cluster load near peak capacity.',
    baseItLoadMw: 11.5,
    baseHeaterDutyPct: 92,
    ambientDryBulbC: 29.8,
    ambientWetBulbC: 21.1,
    ambientRhPct: 44.0,
    volatility: 0.34,
    recommendedValvePct: 86,
  },
  'hot-summer': {
    id: 'hot-summer',
    name: 'Hot Ambient Summer',
    shortName: 'Hot Ambient',
    description: 'Elevated 38 °C ambient stress test raising cooling inlet temp and tower vapor recovery.',
    baseItLoadMw: 10.1,
    baseHeaterDutyPct: 78,
    ambientDryBulbC: 38.4,
    ambientWetBulbC: 25.4,
    ambientRhPct: 38.0,
    volatility: 0.22,
    recommendedValvePct: 76,
  },
  'max-recovery': {
    id: 'max-recovery',
    name: 'Max Heat Recovery Surge',
    shortName: 'Max Recovery',
    description: 'Prioritizes TEG thermal ΔT, waste heat capture, and closed-loop water condensation.',
    baseItLoadMw: 10.8,
    baseHeaterDutyPct: 86,
    ambientDryBulbC: 23.2,
    ambientWetBulbC: 16.5,
    ambientRhPct: 54.0,
    volatility: 0.14,
    recommendedValvePct: 94,
  },
  'pump-fault': {
    id: 'pump-fault',
    name: 'Pump Degradation Demo',
    shortName: 'Fault Demo',
    description: 'Reduces prototype flow below the heater permissive and derates the twin’s secondary pump.',
    baseItLoadMw: 9.8,
    baseHeaterDutyPct: 76,
    ambientDryBulbC: 28.5,
    ambientWetBulbC: 20.2,
    ambientRhPct: 50.0,
    volatility: 0.2,
    recommendedValvePct: 70,
  },
};

export const DEFAULT_CONTROLS: EquipmentControls = {
  masterMode: 'AUTO',
  cduPump1Active: true,
  cduPump1VfdPct: 78,
  cduPump2Active: true,
  cduPump2VfdPct: 76,
  coolingFan1Active: true,
  coolingFan1SpeedPct: 72,
  heaterEnabled: true,
  heaterDutyPct: 72,
  recoveryBypassValvePct: 82,
  tegEnabled: true,
  tegLoadPct: 85,
  orcGeneratorEnabled: true,
  orcTargetLoadPct: 85,
  heatPumpEnabled: true,
  roSkidMode: 'AUTO',
  targetSupplyTempC: 27.5,
};

export const DEFAULT_THRESHOLDS: AlarmThresholds = {
  highCoolantSupplyTempC: 32.0,
  highGpuReturnTempC: 54.0,
  lowBufferTankPct: 28.0,
  highPueWarning: 1.24,
  highRoConductivityUs: 24.0,
  lowEnergyRecoveryEffPct: 45.0,
};

export interface SimulationStepInput {
  tick: number;
  timestamp: number;
  dtSeconds?: number;
  scenario: ScenarioId;
  controls: EquipmentControls;
  thresholds: AlarmThresholds;
  faults: FaultInjectionState;
  previous?: BenchState;
  ratings?: Ratings;
  stopped?: boolean;
}


export function stepPlantSimulation(input: SimulationStepInput) {
  const { timestamp, scenario, controls, thresholds, faults, stopped = false, ratings = DEFAULT_RATINGS } = input;
  if (![input.tick, timestamp, ...Object.values(controls), ...Object.values(thresholds)]
    .every(v => typeof v !== 'number' || Number.isFinite(v))) throw new RangeError('Invalid simulation input');
  const profile = SCENARIO_PROFILES[scenario];
  const pumpFaulted = scenario === 'pump-fault' || faults.cduPump2Fault;
  const { proto, state } = advanceBench({
    controls, profile, ratings, stopped, pumpFault: pumpFaulted, thermalFault: faults.thermalSpikeFault,
  }, input.dtSeconds ?? 1, input.previous);
  const {
    heatLoadTempC, waterInletTempC, waterOutletTempC, ambientTempC: benchAmbientTempC,
    waterFlowLpm, waterDeltaTC, heatRemovedByWaterW, inletHumidityPct, outletHumidityPct,
    smpsVoltageV, smpsCurrentA, heaterPowerW, cpuFanPowerW, waterPumpPowerW, totalCoolingPowerW,
    tegHotTempC, tegColdTempC, tegVoltageV, tegCurrentA, tegPowerW,
  } = proto;
  const facility = projectFacility(input, profile);
  const { bufferTankLevelPct, roConductivityUs } = facility.water;
  const { pue } = facility.power;

  const tagStatus = (val: number, high: number, low?: number): SensorTag['status'] => {
    if (val >= high * 1.07 || (low !== undefined && val <= low * 0.85)) return 'critical';
    if (val >= high || (low !== undefined && val <= low)) return 'warning';
    return 'normal';
  };

  const tags: SensorTag[] = [
    {
      tagId: 'TT-102',
      name: 'CPU Heat Load Block Temp',
      subsystem: 'Prototype Thermal Loop',
      category: 'thermal',
      value: heatLoadTempC,
      unit: '°C',
      rawMetricType: 'temp',
      minNormal: 42,
      maxNormal: 76,
      highLimit: 80,
      status: heatLoadTempC >= 86 ? 'critical' : heatLoadTempC >= 80 ? 'warning' : 'normal',
      trend: heaterPowerW > 150 ? 'up' : 'stable',
    },
    {
      tagId: 'TT-101',
      name: 'Water Inlet Temp (Cooling Loop)',
      subsystem: 'Prototype Cooling Loop',
      category: 'water',
      value: waterInletTempC,
      unit: '°C',
      rawMetricType: 'temp',
      minNormal: 22,
      maxNormal: 32,
      highLimit: thresholds.highCoolantSupplyTempC,
      status: tagStatus(waterInletTempC, thresholds.highCoolantSupplyTempC),
      trend: 'stable',
    },
    {
      tagId: 'TT-103',
      name: 'Water Outlet Temp (Heat Block)',
      subsystem: 'Prototype Cooling Loop',
      category: 'thermal',
      value: waterOutletTempC,
      unit: '°C',
      rawMetricType: 'temp',
      minNormal: 25,
      maxNormal: 38,
      highLimit: 44,
      status: tagStatus(waterOutletTempC, 44),
      trend: waterDeltaTC > 4 ? 'up' : 'stable',
    },
    {
      tagId: 'TT-001',
      name: 'Ambient Room Temperature',
      subsystem: 'Environmental Sensor',
      category: 'thermal',
      value: benchAmbientTempC,
      unit: '°C',
      rawMetricType: 'temp',
      minNormal: 20,
      maxNormal: 35,
      highLimit: 40,
      status: tagStatus(benchAmbientTempC, 40),
      trend: 'stable',
    },
    {
      tagId: 'FT-101',
      name: 'Prototype Water Flow Rate',
      subsystem: 'Prototype Cooling Loop',
      category: 'water',
      value: waterFlowLpm,
      unit: 'L/min',
      rawMetricType: 'flow',
      minNormal: 0.7,
      maxNormal: ratings.maxFlowLpm,
      highLimit: ratings.maxFlowLpm * 1.05,
      lowLimit: MIN_FLOW_LPM,
      status: waterFlowLpm < MIN_FLOW_LPM ? 'critical' : 'normal',
      trend: pumpFaulted ? 'down' : 'stable',
    },
    {
      tagId: 'QT-101',
      name: 'Heat Removed by Water',
      subsystem: 'Prototype Cooling Loop',
      category: 'thermal',
      value: heatRemovedByWaterW,
      unit: 'W',
      rawMetricType: 'power_w',
      minNormal: 40,
      maxNormal: 195,
      highLimit: 220,
      status: tagStatus(heatRemovedByWaterW, 220),
      trend: 'stable',
    },
    {
      tagId: 'FQ-102',
      name: 'Total Water Circulated',
      subsystem: 'Prototype Cooling Loop',
      category: 'water',
      value: proto.totalWaterCirculatedL,
      unit: 'L',
      rawMetricType: 'volume_l',
      minNormal: 0,
      maxNormal: 5000,
      highLimit: 10000,
      status: 'normal',
      trend: 'up',
    },
    {
      tagId: 'WQ-201',
      name: 'Condensed Water Recovered',
      subsystem: 'Water Recovery',
      category: 'water',
      value: proto.waterRecoveredMl,
      unit: 'mL',
      rawMetricType: 'volume_ml',
      minNormal: 0,
      maxNormal: 5000,
      highLimit: 10000,
      status: 'normal',
      trend: 'up',
    },
    {
      tagId: 'RH-201',
      name: 'Tower Inlet Relative Humidity',
      subsystem: 'Water Recovery',
      category: 'water',
      value: inletHumidityPct,
      unit: '% RH',
      rawMetricType: 'pct',
      minNormal: 30,
      maxNormal: 70,
      highLimit: 85,
      status: tagStatus(inletHumidityPct, 85),
      trend: 'stable',
    },
    {
      tagId: 'RH-202',
      name: 'Tower Outlet Relative Humidity',
      subsystem: 'Water Recovery',
      category: 'water',
      value: outletHumidityPct,
      unit: '% RH',
      rawMetricType: 'pct',
      minNormal: 55,
      maxNormal: 92,
      highLimit: 97,
      status: tagStatus(outletHumidityPct, 97),
      trend: 'up',
    },
    {
      tagId: 'VI-401',
      name: 'SMPS DC Bus Voltage',
      subsystem: 'Electrical Bus',
      category: 'power',
      value: smpsVoltageV,
      unit: 'V',
      rawMetricType: 'voltage',
      minNormal: ratings.busV * 0.97,
      maxNormal: ratings.busV * 1.03,
      highLimit: ratings.busV * 1.05,
      lowLimit: ratings.busV * 0.95,
      status: tagStatus(smpsVoltageV, ratings.busV * 1.05, ratings.busV * 0.95),
      trend: 'stable',
    },
    {
      tagId: 'VI-402',
      name: 'SMPS DC Bus Current',
      subsystem: 'Electrical Bus',
      category: 'power',
      value: smpsCurrentA,
      unit: 'A',
      rawMetricType: 'current',
      minNormal: 0,
      maxNormal: ratings.maxBusA,
      highLimit: ratings.maxBusA * 1.05,
      status: tagStatus(smpsCurrentA, ratings.maxBusA * 1.05),
      trend: 'stable',
    },
    {
      tagId: 'KW-401',
      name: 'CPU Heat Load Heater Power',
      subsystem: 'Electrical Bus',
      category: 'power',
      value: heaterPowerW,
      unit: 'W',
      rawMetricType: 'power_w',
      minNormal: 0,
      maxNormal: ratings.heaterW,
      highLimit: ratings.heaterW * 1.05,
      status: tagStatus(heaterPowerW, ratings.heaterW * 1.05),
      trend: 'stable',
    },
    {
      tagId: 'KW-402',
      name: 'CPU / Tower Fan Power',
      subsystem: 'Electrical Bus',
      category: 'power',
      value: cpuFanPowerW,
      unit: 'W',
      rawMetricType: 'power_w',
      minNormal: 0,
      maxNormal: ratings.fanW,
      highLimit: ratings.fanW * 1.05,
      status: tagStatus(cpuFanPowerW, ratings.fanW * 1.05),
      trend: 'stable',
    },
    {
      tagId: 'KW-403',
      name: 'Water Pump Power',
      subsystem: 'Electrical Bus',
      category: 'power',
      value: waterPumpPowerW,
      unit: 'W',
      rawMetricType: 'power_w',
      minNormal: 0,
      maxNormal: ratings.pumpW,
      highLimit: ratings.pumpW * 1.05,
      status: tagStatus(waterPumpPowerW, ratings.pumpW * 1.05),
      trend: 'stable',
    },
    {
      tagId: 'KW-404',
      name: 'Total Cooling Power (Fan+Pump)',
      subsystem: 'Electrical Bus',
      category: 'power',
      value: totalCoolingPowerW,
      unit: 'W',
      rawMetricType: 'power_w',
      minNormal: 0,
      maxNormal: (ratings.pumpW + ratings.fanW),
      highLimit: (ratings.pumpW + ratings.fanW) * 1.05,
      status: tagStatus(totalCoolingPowerW, (ratings.pumpW + ratings.fanW) * 1.05),
      trend: 'stable',
    },
    {
      tagId: 'TT-301',
      name: 'TEG Hot-Side Temperature',
      subsystem: 'TEG Recovery',
      category: 'thermal',
      value: tegHotTempC,
      unit: '°C',
      rawMetricType: 'temp',
      minNormal: 45,
      maxNormal: 82,
      highLimit: 90,
      status: tagStatus(tegHotTempC, 90),
      trend: 'up',
    },
    {
      tagId: 'TT-302',
      name: 'TEG Cold-Side Temperature',
      subsystem: 'TEG Recovery',
      category: 'water',
      value: tegColdTempC,
      unit: '°C',
      rawMetricType: 'temp',
      minNormal: 22,
      maxNormal: 36,
      highLimit: 42,
      status: tagStatus(tegColdTempC, 42),
      trend: 'stable',
    },
    {
      tagId: 'TEG-V',
      name: 'TEG Generated Voltage',
      subsystem: 'TEG Recovery',
      category: 'energy',
      value: tegVoltageV,
      unit: 'V',
      rawMetricType: 'voltage',
      minNormal: 2.0,
      maxNormal: 10.5,
      highLimit: 12.2,
      status: tagStatus(tegVoltageV, 12.2),
      trend: controls.tegEnabled ? 'up' : 'down',
    },
    {
      tagId: 'TEG-I',
      name: 'TEG Output Current',
      subsystem: 'TEG Recovery',
      category: 'energy',
      value: tegCurrentA,
      unit: 'A',
      rawMetricType: 'current',
      minNormal: 0.2,
      maxNormal: 1.5,
      highLimit: 1.8,
      status: tagStatus(tegCurrentA, 1.8),
      trend: 'stable',
    },
    {
      tagId: 'TEG-P',
      name: 'TEG Generated Power',
      subsystem: 'TEG Recovery',
      category: 'energy',
      value: tegPowerW,
      unit: 'W',
      rawMetricType: 'power_w',
      minNormal: 1.5,
      maxNormal: 14.0,
      highLimit: 18.0,
      status: tagStatus(tegPowerW, 18.0),
      trend: controls.tegEnabled ? 'up' : 'down',
    },
    {
      tagId: 'EQ-301',
      name: 'Recovered Electrical Energy',
      subsystem: 'TEG Recovery',
      category: 'energy',
      value: proto.recoveredEnergyWh,
      unit: 'Wh',
      rawMetricType: 'energy_wh',
      minNormal: 0,
      maxNormal: 500,
      highLimit: 1000,
      status: 'normal',
      trend: 'up',
    },
    {
      tagId: 'LT-101', name: 'Prototype reservoir', subsystem: 'Prototype Cooling Loop',
      category: 'water', value: proto.reservoirLevelPct, unit: '%', rawMetricType: 'pct',
      minNormal: thresholds.lowBufferTankPct, maxNormal: 100, highLimit: 101, lowLimit: thresholds.lowBufferTankPct,
      status: proto.reservoirLevelPct <= LOW_LEVEL_PCT ? 'critical'
        : proto.reservoirLevelPct <= thresholds.lowBufferTankPct ? 'warning' : 'normal',
      trend: proto.netLossRateMlMin > 0 ? 'down' : 'stable',
    },
    // Facility-scale projections
    {
      tagId: 'LT-203',
      name: 'Twin buffer tank level',
      subsystem: 'Water Recovery',
      category: 'water',
      value: bufferTankLevelPct,
      unit: '%',
      rawMetricType: 'pct',
      minNormal: 40,
      maxNormal: 92,
      highLimit: 95,
      lowLimit: thresholds.lowBufferTankPct,
      status: tagStatus(bufferTankLevelPct, 95, thresholds.lowBufferTankPct),
      trend: 'stable',
    },
    {
      tagId: 'AT-204',
      name: 'Twin RO permeate conductivity',
      subsystem: 'Water Recovery',
      category: 'water',
      value: roConductivityUs,
      unit: 'µS/cm',
      rawMetricType: 'conductivity',
      minNormal: 6,
      maxNormal: 20,
      highLimit: thresholds.highRoConductivityUs,
      status: tagStatus(roConductivityUs, thresholds.highRoConductivityUs),
      trend: faults.roFoulingFault ? 'up' : 'stable',
    },
    {
      tagId: 'EF-403',
      name: 'Facility Scale PUE',
      subsystem: 'Cluster Power Twin',
      category: 'power',
      value: pue,
      unit: 'PUE',
      rawMetricType: 'ratio',
      minNormal: 1.04,
      maxNormal: 1.22,
      highLimit: thresholds.highPueWarning,
      status: tagStatus(pue, thresholds.highPueWarning),
      trend: 'stable',
    },
  ];


  const timeLabel = formatTimeShort(timestamp);
  const telemetry: PlantTelemetry = { timestamp, timeLabel, proto, ...facility, tags };
  const point: TelemetryPoint = {
    ...proto, ...facility.cooling, ...facility.water, ...facility.power, ...facility.energy,
    timeLabel, timestamp, tagValues: Object.fromEntries(tags.map(t => [t.tagId, t.value])),
  };
  const interlocks: SafetyInterlock[] = [
    {
      id: 'INT-01', code: 'SIS-THM-101', name: 'Heater overtemperature',
      triggerCondition: `Block ≥ ${TRIP_C} °C · clears at ${TRIP_C - 8} °C`,
      status: state.overTemp || heatLoadTempC >= TRIP_C ? 'TRIPPED' : 'ARMED', lastTested: 'N/A',
    },
    {
      id: 'INT-02', code: 'SIS-HYD-204', name: 'Low-flow heater cutoff',
      triggerCondition: `Prototype flow < ${MIN_FLOW_LPM} L/min`,
      status: waterFlowLpm < MIN_FLOW_LPM ? 'TRIPPED' : 'ARMED', lastTested: 'N/A',
    },
    {
      id: 'INT-03', code: 'SIS-WTR-301', name: 'Pump and heater dry-run cutoff',
      triggerCondition: `Prototype reservoir ≤ ${LOW_LEVEL_PCT}%`,
      status: proto.reservoirLevelPct <= LOW_LEVEL_PCT ? 'TRIPPED' : 'ARMED', lastTested: 'N/A',
    },
    {
      id: 'INT-04', code: 'SIS-RO-402', name: 'Twin permeate diversion',
      triggerCondition: `Conductivity > ${thresholds.highRoConductivityUs + 12} µS/cm`,
      status: roConductivityUs > thresholds.highRoConductivityUs + 12
        ? 'TRIPPED' : controls.roSkidMode === 'BYPASS' ? 'BYPASSED' : 'ARMED', lastTested: 'N/A',
    },
    {
      id: 'INT-05', code: 'ESTOP', name: 'Prototype emergency stop',
      triggerCondition: 'Latched until simulation reset',
      status: stopped ? 'TRIPPED' : 'ARMED', lastTested: 'N/A',
    },
  ];
  return { telemetry, point, state, interlocks };
}

export function evaluateAlarms(
  telemetry: PlantTelemetry,
  thresholds: AlarmThresholds,
  existingAlarms: AlarmEvent[]
): AlarmEvent[] {
  const candidates: Array<{
    tagId: string;
    subsystem: string;
    category: AlarmEvent['category'];
    severity: AlarmEvent['severity'];
    message: string;
    valueDisplay: string;
  }> = [];

  if (telemetry.proto.heatLoadTempC >= 80) {
    candidates.push({
      tagId: 'TT-102',
      subsystem: 'Prototype Thermal Loop',
      category: 'thermal',
      severity: telemetry.proto.heatLoadTempC >= 86 ? 'CRITICAL' : 'WARNING',
      message: `CPU heat load surface temperature high (${telemetry.proto.heatLoadTempC.toFixed(1)} °C)`,
      valueDisplay: `${telemetry.proto.heatLoadTempC.toFixed(1)} °C`,
    });
  }

  if (telemetry.proto.waterInletTempC >= thresholds.highCoolantSupplyTempC) {
    candidates.push({
      tagId: 'TT-101',
      subsystem: 'Prototype Cooling Loop',
      category: 'water',
      severity: 'WARNING',
      message: `Water inlet temperature exceeded ${(thresholds.highCoolantSupplyTempC).toFixed(1)} °C`,
      valueDisplay: `${telemetry.proto.waterInletTempC.toFixed(1)} °C`,
    });
  }

  if (telemetry.proto.waterFlowLpm < MIN_FLOW_LPM) {
    candidates.push({
      tagId: 'FT-101',
      subsystem: 'Prototype Cooling Loop',
      category: 'water',
      severity: 'CRITICAL',
      message: 'Water circulation flow below safe cooling rate (0.55 L/min)',
      valueDisplay: `${telemetry.proto.waterFlowLpm.toFixed(2)} L/min`,
    });
  }

  if (telemetry.proto.reservoirLevelPct <= thresholds.lowBufferTankPct) {
    candidates.push({
      tagId: 'LT-101',
      subsystem: 'Prototype Cooling Loop',
      category: 'water',
      severity: telemetry.proto.reservoirLevelPct <= LOW_LEVEL_PCT ? 'CRITICAL' : 'WARNING',
      message: `Water reservoir level dropped below ${thresholds.lowBufferTankPct.toFixed(0)}% threshold`,
      valueDisplay: `${telemetry.proto.reservoirLevelPct.toFixed(1)}%`,
    });
  }

  if (telemetry.water.roConductivityUs >= thresholds.highRoConductivityUs) {
    candidates.push({
      tagId: 'AT-204',
      subsystem: 'Water Recovery',
      category: 'water',
      severity: telemetry.water.roConductivityUs >= thresholds.highRoConductivityUs + 10 ? 'CRITICAL' : 'WARNING',
      message: 'RO permeate conductivity elevated — membrane scaling or flush advised',
      valueDisplay: `${telemetry.water.roConductivityUs.toFixed(1)} µS/cm`,
    });
  }

  if (telemetry.power.pue >= thresholds.highPueWarning) {
    candidates.push({
      tagId: 'EF-403',
      subsystem: 'Power Distribution',
      category: 'power',
      severity: 'WARNING',
      message: `Facility scale PUE exceeded ${thresholds.highPueWarning.toFixed(2)} target`,
      valueDisplay: `${telemetry.power.pue.toFixed(3)} PUE`,
    });
  }

  if (!telemetry.proto.smpsOnline) {
    candidates.push({
      tagId: 'ESTOP', subsystem: 'Prototype', category: 'power', severity: 'CRITICAL',
      message: 'Emergency stop latched. Reset simulation before restarting.', valueDisplay: 'STOP',
    });
  }
  if (telemetry.energy.recoverySharePct < thresholds.lowEnergyRecoveryEffPct) {
    candidates.push({
      tagId: 'HX-301', subsystem: 'Facility estimate', category: 'energy', severity: 'WARNING',
      message: 'Estimated heat capture share below target', valueDisplay: telemetry.energy.recoverySharePct.toFixed(1) + '%',
    });
  }
  if (telemetry.cooling.returnTempC >= thresholds.highGpuReturnTempC) {
    candidates.push({
      tagId: 'TWIN-RETURN', subsystem: 'Facility estimate', category: 'thermal', severity: 'WARNING',
      message: 'Estimated cluster return temperature high', valueDisplay: telemetry.cooling.returnTempC.toFixed(1) + ' °C',
    });
  }

  const activeTagSet = new Set(candidates.map((c) => c.tagId));

  const updated = existingAlarms.map((alarm) => {
    const match = candidates.find((c) => c.tagId === alarm.tagId);
    if (match && alarm.active) {
      return {
        ...alarm,
        severity: match.severity,
        acknowledged: alarm.severity === match.severity && alarm.acknowledged,
        valueDisplay: match.valueDisplay,
        message: match.message,
      };
    }
    if (!activeTagSet.has(alarm.tagId) && alarm.active) {
      return { ...alarm, active: false };
    }
    return alarm;
  });

  for (const cand of candidates) {
    const alreadyActive = updated.some((a) => a.tagId === cand.tagId && a.active);
    if (!alreadyActive) {
      updated.unshift({
        id: `ALM-${cand.tagId}-${telemetry.timestamp}`,
        timestamp: telemetry.timestamp,
        tagId: cand.tagId,
        subsystem: cand.subsystem,
        category: cand.category,
        severity: cand.severity,
        message: cand.message,
        valueDisplay: cand.valueDisplay,
        acknowledged: false,
        active: true,
      });
    }
  }

  return updated.slice(0, 60);
}

// Synthetic scenario report, independent of the live session. Each bucket
// extrapolates a representative warmed-up operating point with makeup water.
export function generateHistoricalDataset(
  range: '24H' | '7D' | '30D', scenario: ScenarioId, ratings = DEFAULT_RATINGS, now = Date.now()
): HistoricalRecord[] {
  const count = { '24H': 24, '7D': 28, '30D': 30 }[range];
  const hours = { '24H': 1, '7D': 6, '30D': 24 }[range];
  const profile = SCENARIO_PROFILES[scenario];
  return Array.from({ length: count }, (_, index) => {
    const timestamp = now - (count - index - 1) * hours * 3600000;
    const input = {
      scenario, timestamp, ratings, tick: index * 60, dtSeconds: 900,
      thresholds: DEFAULT_THRESHOLDS,
      faults: { cduPump2Fault: false, roFoulingFault: false, thermalSpikeFault: false },
      controls: {
        ...DEFAULT_CONTROLS, masterMode: 'MANUAL' as const, recoveryBypassValvePct: profile.recommendedValvePct,
        heaterDutyPct: profile.baseHeaterDutyPct + profile.volatility * 20 * Math.sin(index * 0.6),
      },
    };
    const { proto: p, water, power, energy } = stepPlantSimulation(input).telemetry;
    const date = new Date(timestamp);
    const day = `${date.getMonth() + 1}/${date.getDate()}`;
    const hour = String(date.getHours()).padStart(2, '0') + ':00';
    return {
      label: range === '24H' ? hour : range === '30D' ? day : day + ' ' + hour, timestamp,
      ambientTempC: p.ambientTempC, heatLoadTempC: p.heatLoadTempC, waterFlowLpm: p.waterFlowLpm,
      inletHumidityPct: p.inletHumidityPct, outletHumidityPct: p.outletHumidityPct,
      smpsPowerW: p.smpsPowerW, tegPowerW: p.tegPowerW,
      recoveredEnergyWh: p.tegPowerW * hours, waterRecoveredMl: p.waterRecoveryRateMlMin * 60 * hours,
      itLoadMw: power.itComputeLoadMw, facilityLoadMw: power.totalFacilityLoadMw,
      wasteHeatCapturedMw: energy.wasteHeatCapturedMw, orcOutputKw: energy.orcElectricOutputKw,
      recoveredEnergyMwh: energy.orcElectricOutputKw * hours / 1000,
      waterSavedKl: water.totalRecoveredLpm * 60 * hours / 1000,
      netMakeupKl: water.rawMakeupLpm * 60 * hours / 1000,
      pue: power.pue, wue: water.wueLkWh, co2AvoidedTons: energy.dailyCo2AvoidedTons * hours / 24,
    };
  });
}
