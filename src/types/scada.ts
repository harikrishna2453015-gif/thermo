export type DomainCategory = 'water' | 'thermal' | 'energy' | 'power';

export type ScenarioId =
  | 'nominal-training'
  | 'peak-inference'
  | 'hot-summer'
  | 'max-recovery'
  | 'pump-fault';

export type ControlMode = 'AUTO' | 'MANUAL';

export type PollIntervalMs = 1000 | 2000 | 5000;

export type ChartTimeRange = '1M' | '5M' | '15M' | '1H';

export interface UnitPreferences {
  temperature: 'C' | 'F';
  flow: 'LPM' | 'GPM';
  power: 'MW' | 'kW';
}

export interface AlarmThresholds {
  highCoolantSupplyTempC: number;
  highGpuReturnTempC: number;
  lowBufferTankPct: number;
  highPueWarning: number;
  highRoConductivityUs: number;
  lowEnergyRecoveryEffPct: number;
}

export interface PodTelemetry {
  id: string;
  name: string;
  workloadType: string;
  gpuCount: number;
  itLoadMw: number;
  gpuUtilizationPct: number;
  supplyTempC: number;
  returnTempC: number;
  deltaTC: number;
  flowLpm: number;
  pressureBar: number;
  thermalCapturedMw: number;
  status: 'optimal' | 'elevated' | 'warning';
}

export interface SensorTag {
  tagId: string;
  name: string;
  subsystem: string;
  category: DomainCategory;
  value: number;
  unit: string;
  rawMetricType:
    | 'temp'
    | 'flow'
    | 'power_mw'
    | 'power_kw'
    | 'power_w'
    | 'pct'
    | 'pressure'
    | 'conductivity'
    | 'ph'
    | 'ratio'
    | 'mass'
    | 'voltage'
    | 'current'
    | 'volume_l'
    | 'volume_ml'
    | 'energy_wh';
  minNormal: number;
  maxNormal: number;
  highLimit: number;
  lowLimit?: number;
  status: 'normal' | 'warning' | 'critical';
  trend: 'up' | 'down' | 'stable';
}

export interface EquipmentControls {
  masterMode: ControlMode;
  cduPump1Active: boolean;
  cduPump1VfdPct: number;
  cduPump2Active: boolean;
  cduPump2VfdPct: number;
  coolingFan1Active: boolean;
  coolingFan1SpeedPct: number;
  heaterEnabled: boolean;
  heaterDutyPct: number;
  recoveryBypassValvePct: number;
  tegEnabled: boolean;
  tegLoadPct: number;
  orcGeneratorEnabled: boolean;
  orcTargetLoadPct: number;
  heatPumpEnabled: boolean;
  roSkidMode: 'AUTO' | 'FLUSH' | 'BYPASS';
  targetSupplyTempC: number;
}

export interface PrototypeTelemetry {
  runtimeSeconds: number;
  esp32Connected: boolean;
  usbSerialBaud: number;
  smpsOnline: boolean;
  ambientTempC: number;
  heatLoadTempC: number;
  waterInletTempC: number;
  waterOutletTempC: number;
  waterDeltaTC: number;
  waterFlowLpm: number;
  totalWaterCirculatedL: number;
  waterRecoveredMl: number;
  waterRecoveryRateMlMin: number;
  inletHumidityPct: number;
  outletHumidityPct: number;
  smpsVoltageV: number;
  smpsCurrentA: number;
  smpsPowerW: number;
  heaterPowerW: number;
  cpuFanPowerW: number;
  waterPumpPowerW: number;
  totalCoolingPowerW: number;
  tegHotTempC: number;
  tegColdTempC: number;
  tegDeltaTC: number;
  tegVoltageV: number;
  tegCurrentA: number;
  tegPowerW: number;
  tegEfficiencyPct: number | null;
  tegThermalInputW: number;
  tegThermalEnergyWh: number;
  heaterEnergyWh: number;
  smpsEnergyWh: number;
  coolingPerformanceRatio: number | null;
  actualHeaterDutyPct: number;
  actualPumpPct: number;
  actualFanPct: number;
  heaterInhibit: string | null;
  waterMassFlowKgS: number;
  evaporationRateMlMin: number;
  evaporatedMl: number;
  netLossMl: number;
  netLossRateMlMin: number;
  waterRecoveryPct: number | null;
  reservoirVolumeL: number;
  reservoirCapacityL: number;
  heatToAirW: number;
  towerRejectionW: number;
  recoveredEnergyWh: number;
  heatRemovedByWaterW: number;
  reservoirLevelPct: number;
}

export interface CoolingMetrics {
  supplyTempC: number;
  returnTempC: number;
  deltaTC: number;
  primaryFlowLpm: number;
  secondaryFlowLpm: number;
  pump2FlowLpm: number;
  pump2Pct: number;
  cduPressureBar: number;
  heatRejectedMw: number;
  heatExchangerEffPct: number;
  towerApproachC: number;
  chillerBackupLoadKw: number;
}

export interface WaterMetrics {
  wueLkWh: number;
  recoveryEfficiencyPct: number;
  condensateCaptureLpm: number;
  blowdownReclaimedLpm: number;
  blowdownLpm: number;
  totalRecoveredLpm: number;
  rawMakeupLpm: number;
  evaporationLossLpm: number;
  dailyWaterSavedKl: number;
  bufferTankLevelPct: number;
  condensateTankLevelPct: number;
  roPermeateTankPct: number;
  roConductivityUs: number;
  roPh: number;
  turbidityNtu: number;
}

export interface EnergyMetrics {
  wasteHeatCapturedMw: number;
  orcElectricOutputKw: number;
  heatPumpExportMw: number;
  compressorKw: number;
  systemCop: number | null;
  orcThermalEffPct: number;
  recoverySharePct: number;
  dailyCo2AvoidedTons: number;
  annualCo2AvoidedTons: number;
  netElectricSavingKw: number;
  dailyElectricMwh: number;
  dailyHeatMwh: number;
}

export interface PowerMetrics {
  totalFacilityLoadMw: number;
  itComputeLoadMw: number;
  coolingAuxKw: number;
  waterTreatmentKw: number;
  orcOffsetKw: number;
  netGridDrawMw: number;
  pue: number;
  ere: number;
  gridVoltageKv: number;
  powerFactor: number;
  thdPct: number;
}

export interface PlantTelemetry {
  timestamp: number;
  timeLabel: string;
  ambientDryBulbC: number;
  ambientWetBulbC: number;
  proto: PrototypeTelemetry;
  cooling: CoolingMetrics;
  water: WaterMetrics;
  energy: EnergyMetrics;
  power: PowerMetrics;
  pods: PodTelemetry[];
  tags: SensorTag[];
}

export interface TelemetryPoint {
  timeLabel: string;
  timestamp: number;
  // Benchtop prototype series
  heatLoadTempC: number;
  waterInletTempC: number;
  waterOutletTempC: number;
  ambientTempC: number;
  waterFlowLpm: number;
  totalWaterCirculatedL: number;
  waterRecoveredMl: number;
  inletHumidityPct: number;
  outletHumidityPct: number;
  smpsVoltageV: number;
  smpsCurrentA: number;
  smpsPowerW: number;
  heaterPowerW: number;
  cpuFanPowerW: number;
  waterPumpPowerW: number;
  totalCoolingPowerW: number;
  tegHotTempC: number;
  tegColdTempC: number;
  tegVoltageV: number;
  tegCurrentA: number;
  tegPowerW: number;
  recoveredEnergyWh: number;
  heatRemovedByWaterW: number;
  // Facility scale series
  supplyTempC: number;
  returnTempC: number;
  deltaTC: number;
  primaryFlowLpm: number;
  totalRecoveredLpm: number;
  rawMakeupLpm: number;
  evaporationLossLpm: number;
  wueLkWh: number;
  recoveryEfficiencyPct: number;
  wasteHeatCapturedMw: number;
  orcElectricOutputKw: number;
  heatPumpExportMw: number;
  systemCop: number | null;
  totalFacilityLoadMw: number;
  itComputeLoadMw: number;
  coolingAuxKw: number;
  waterTreatmentKw: number;
  pue: number;
  ere: number;
  tagValues: Record<string, number>;
}

export interface HistoricalRecord {
  label: string;
  timestamp: number;
  ambientTempC: number;
  heatLoadTempC: number;
  waterFlowLpm: number;
  inletHumidityPct: number;
  outletHumidityPct: number;
  smpsPowerW: number;
  tegPowerW: number;
  recoveredEnergyWh: number;
  waterRecoveredMl: number;
  itLoadMw: number;
  facilityLoadMw: number;
  wasteHeatCapturedMw: number;
  recoveredEnergyMwh: number;
  orcOutputKw: number;
  waterSavedKl: number;
  netMakeupKl: number;
  pue: number;
  wue: number;
  co2AvoidedTons: number;
}

export interface AlarmEvent {
  id: string;
  timestamp: number;
  tagId: string;
  subsystem: string;
  category: DomainCategory;
  severity: 'CRITICAL' | 'WARNING' | 'INFO';
  message: string;
  valueDisplay: string;
  acknowledged: boolean;
  active: boolean;
}

export interface SafetyInterlock {
  id: string;
  code: string;
  name: string;
  triggerCondition: string;
  status: 'ARMED' | 'TRIPPED' | 'BYPASSED';
  lastTested: string;
}

export interface ControlAuditEntry {
  id: string;
  timestamp: number;
  tag: string;
  action: string;
  previousValue: string;
  newValue: string;
  mode: ControlMode;
}

export interface FaultInjectionState {
  cduPump2Fault: boolean;
  roFoulingFault: boolean;
  thermalSpikeFault: boolean;
}
