import type {
  AlarmEvent, AlarmThresholds, ControlAuditEntry, EquipmentControls, FaultInjectionState, ScenarioId, TelemetryPoint,
} from '../types/scada';
import { DEFAULT_RATINGS, zeroCounters, type Ratings } from './engineering';
import { DEFAULT_CONTROLS, DEFAULT_THRESHOLDS, evaluateAlarms, SCENARIO_PROFILES, stepPlantSimulation } from './plantEngine';
import { formatTimeMinute } from '../utils/units';

type ControlChange = {
  [K in keyof EquipmentControls]: { key: K; value: EquipmentControls[K] }
}[keyof EquipmentControls];

export type Action = { now: number } & (
  | { type: 'tick'; seconds: number }
  | { type: 'pause' | 'stop' | 'reset' | 'zero' | 'defaults' | 'clearFaults' | 'clearResolved' }
  | { type: 'control'; change: ControlChange; tag: string; description: string }
  | { type: 'scenario'; scenario: ScenarioId }
  | { type: 'fault'; key: keyof FaultInjectionState }
  | { type: 'limits'; thresholds: AlarmThresholds }
  | { type: 'ratings'; ratings: Ratings }
  | { type: 'ack'; id?: string }
);

const noFaults: FaultInjectionState = { cduPump2Fault: false, roFoulingFault: false, thermalSpikeFault: false };

function autoControls(scenario: ScenarioId): EquipmentControls {
  const profile = SCENARIO_PROFILES[scenario];
  return { ...DEFAULT_CONTROLS, heaterDutyPct: profile.baseHeaterDutyPct, recoveryBypassValvePct: profile.recommendedValvePct };
}

export function createSession(now: number, thresholds = DEFAULT_THRESHOLDS, ratings = DEFAULT_RATINGS, standby = false) {
  const controls: EquipmentControls = standby
    ? { ...DEFAULT_CONTROLS, masterMode: 'MANUAL', heaterEnabled: false, coolingFan1Active: false, cduPump1Active: false, tegEnabled: false }
    : autoControls('nominal-training');
  const scenario: ScenarioId = 'nominal-training';
  const step = stepPlantSimulation({ timestamp: now, tick: 0, dtSeconds: 0, scenario, controls, ratings, thresholds, faults: noFaults });
  return {
    ...step, controls, ratings, thresholds, scenario: scenario as ScenarioId,
    faults: noFaults, isRunning: !standby, stopped: false, start: now, lastMinute: 0,
    history: [step.point], hourlyHistory: [] as TelemetryPoint[],
    alarms: evaluateAlarms(step.telemetry, thresholds, [] as AlarmEvent[]),
    auditLog: [] as ControlAuditEntry[], sequence: 0,
  };
}

type Session = ReturnType<typeof createSession>;
const manualOnly = new Set<keyof EquipmentControls>([
  'heaterEnabled', 'heaterDutyPct', 'cduPump1Active', 'cduPump1VfdPct',
  'coolingFan1Active', 'coolingFan1SpeedPct', 'cduPump2Active', 'cduPump2VfdPct',
]);

export function reduceSession(s: Session, a: Action): Session {
  if (a.type === 'ack') {
    return { ...s, alarms: s.alarms.map(alarm => !a.id || alarm.id === a.id ? { ...alarm, acknowledged: true } : alarm) };
  }
  if (a.type === 'clearResolved') return { ...s, alarms: s.alarms.filter(alarm => alarm.active) };
  if (s.stopped && a.type !== 'reset') return s;
  if (a.type === 'tick' && !s.isRunning) return s;

  const next = { ...s };
  function log(tag: string, action: string, before = '', after = '') {
    next.sequence++;
    next.auditLog = [{
      id: 'AUD-' + next.sequence, timestamp: a.now, tag, action,
      previousValue: before, newValue: after, mode: next.controls.masterMode,
    }, ...s.auditLog.slice(0, 49)];
  }

  const seconds = a.type === 'tick' ? a.seconds : 0;
  switch (a.type) {
    case 'pause':
      return { ...s, isRunning: !s.isRunning };
    case 'stop':
      next.stopped = true;
      next.isRunning = false;
      next.controls = { ...s.controls, heaterEnabled: false, coolingFan1Active: false, cduPump1Active: false, tegEnabled: false };
      log('ESTOP', 'Prototype emergency stop latched', 'Armed', 'Stopped');
      break;
    case 'ratings':
    case 'reset': {
      const fresh = createSession(a.now, s.thresholds, a.type === 'ratings' ? a.ratings : s.ratings, s.stopped);
      log('SIM', a.type === 'ratings' ? 'Changed component ratings and reset' : 'Reset simulation',
        s.scenario, fresh.controls.masterMode);
      return { ...fresh, auditLog: next.auditLog, sequence: next.sequence };
    }
    case 'zero':
      next.state = { ...s.state, ...zeroCounters() };
      next.history = [];
      next.hourlyHistory = [];
      next.lastMinute = 0;
      next.start = a.now;
      log('SYS-TIMER', 'Zeroed counters without refilling the reservoir');
      break;
    case 'control': {
      const { key, value } = a.change;
      if (s.controls.masterMode === 'AUTO' && manualOnly.has(key)) return s;
      if (s.controls[key] === value || (typeof value === 'number' && !Number.isFinite(value))) return s;
      next.controls = key === 'masterMode' && value === 'AUTO'
        ? { ...s.controls, ...pickAutoDrives(s.scenario) }
        : { ...s.controls, [key]: value };
      log(a.tag, a.description, String(s.controls[key]), String(value));
      break;
    }
    case 'scenario': {
      next.scenario = a.scenario;
      if (s.controls.masterMode === 'AUTO') next.controls = { ...s.controls, ...pickAutoDrives(a.scenario) };
      log('SIM', 'Selected workload scenario', s.scenario, a.scenario);
      break;
    }
    case 'defaults':
      next.controls = autoControls(s.scenario);
      log('SYS-CTRL', 'Restored scenario defaults', s.controls.masterMode, 'AUTO');
      break;
    case 'fault':
      next.faults = { ...s.faults, [a.key]: !s.faults[a.key] };
      log('FAULT', a.key, String(s.faults[a.key]), String(next.faults[a.key]));
      break;
    case 'clearFaults':
      next.faults = noFaults;
      log('FAULT', 'Cleared injected faults');
      break;
    case 'limits':
      next.thresholds = a.thresholds;
      break;
  }

  const elapsed = next.state.runtimeSeconds + seconds;
  const step = stepPlantSimulation({
    tick: elapsed, timestamp: next.start + elapsed * 1000, dtSeconds: seconds, previous: next.state,
    controls: next.controls, scenario: next.scenario, faults: next.faults, stopped: next.stopped,
    ratings: next.ratings, thresholds: next.thresholds,
  });
  next.alarms = evaluateAlarms({ ...step.telemetry, timestamp: a.now }, next.thresholds, s.alarms);
  // Re-sampling while paused or changing a command replaces the current point.
  next.history = [...(seconds ? next.history.slice(-299) : next.history.slice(0, -1)), step.point];
  if (elapsed >= next.lastMinute + 60 || (elapsed > 0 && elapsed === next.lastMinute)) {
    next.hourlyHistory = [
      ...(elapsed === next.lastMinute ? next.hourlyHistory.slice(0, -1) : next.hourlyHistory.slice(-59)),
      { ...step.point, timeLabel: formatTimeMinute(step.point.timestamp) },
    ];
    next.lastMinute = elapsed;
  }
  return { ...next, ...step };
}

function pickAutoDrives(scenario: ScenarioId) {
  const { masterMode, heaterEnabled, heaterDutyPct, coolingFan1Active, coolingFan1SpeedPct, cduPump1Active,
    cduPump1VfdPct, cduPump2Active, cduPump2VfdPct, recoveryBypassValvePct } = autoControls(scenario);
  return { masterMode, heaterEnabled, heaterDutyPct, coolingFan1Active, coolingFan1SpeedPct, cduPump1Active,
    cduPump1VfdPct, cduPump2Active, cduPump2VfdPct, recoveryBypassValvePct };
}
