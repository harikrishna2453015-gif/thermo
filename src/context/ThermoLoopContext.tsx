import React, { createContext, useContext, useEffect, useMemo, useReducer, useState } from 'react';
import {
  AlarmEvent,
  AlarmThresholds,
  ChartTimeRange,
  ControlAuditEntry,
  EquipmentControls,
  FaultInjectionState,
  PlantTelemetry,
  PollIntervalMs,
  SafetyInterlock,
  ScenarioId,
  TelemetryPoint,
  UnitPreferences,
} from '../types/scada';
import { DEFAULT_THRESHOLDS } from '../simulation/plantEngine';
import { createSession, reduceSession, type Action } from '../simulation/session';
import { checkRatings, DEFAULT_RATINGS, type Ratings } from '../simulation/engineering';

interface ThermoLoopContextValue {
  telemetry: PlantTelemetry;
  history: TelemetryPoint[];
  hourlyHistory: TelemetryPoint[];
  chartTimeRange: ChartTimeRange;
  setChartTimeRange: (range: ChartTimeRange) => void;
  scenario: ScenarioId;
  setScenario: (scenario: ScenarioId) => void;
  isRunning: boolean;
  toggleRunning: () => void;
  pollIntervalMs: PollIntervalMs;
  setPollIntervalMs: (ms: PollIntervalMs) => void;
  controls: EquipmentControls;
  updateControl: <K extends keyof EquipmentControls>(
    key: K,
    value: EquipmentControls[K],
    tagLabel: string,
    actionDescription: string
  ) => void;
  resetControls: () => void;
  stopped: boolean;
  emergencyStop: () => void;
  resetSimulation: () => void;
  ratings: Ratings;
  applyRatings: (ratings: Ratings) => void;
  resetSessionAccumulators: () => void;
  units: UnitPreferences;
  setUnits: React.Dispatch<React.SetStateAction<UnitPreferences>>;
  thresholds: AlarmThresholds;
  setThresholds: React.Dispatch<React.SetStateAction<AlarmThresholds>>;
  resetThresholds: () => void;
  alarms: AlarmEvent[];
  acknowledgeAlarm: (id: string) => void;
  acknowledgeAllAlarms: () => void;
  clearResolvedAlarms: () => void;
  interlocks: SafetyInterlock[];
  auditLog: ControlAuditEntry[];
  faults: FaultInjectionState;
  toggleFault: (faultKey: keyof FaultInjectionState) => void;
  clearAllFaults: () => void;
  nowClock: number;
}

const ThermoLoopContext = createContext<ThermoLoopContextValue | null>(null);

const STORAGE_KEY_PREFS = 'thermoloop_poc_prefs_v1';

interface StoredPrefs {
  ratings?: Ratings;
  units?: UnitPreferences;
  thresholds?: AlarmThresholds;
  pollIntervalMs?: PollIntervalMs;
}

function loadStoredPrefs(): StoredPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PREFS);
    if (!raw) return {};
    const prefs = JSON.parse(raw) as StoredPrefs;
    if (prefs.ratings) checkRatings(prefs.ratings);
    if (![1000, 2000, 5000].includes(prefs.pollIntervalMs ?? 1000)) return {};
    const limits = { ...DEFAULT_THRESHOLDS, ...prefs.thresholds };
    if (!Object.values(limits).every(value => Number.isFinite(value) && value > 0 && value < 100)) return {};
    return { ...prefs, thresholds: limits };
  } catch {
    return {};
  }
}

export const ThermoLoopProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialPrefs = useMemo(() => loadStoredPrefs(), []);

  const [session, dispatch] = useReducer(reduceSession, initialPrefs, prefs =>
    createSession(Date.now(), prefs.thresholds ?? DEFAULT_THRESHOLDS, prefs.ratings ?? DEFAULT_RATINGS));
  const { isRunning, thresholds, ratings } = session;
  const [chartTimeRange, setChartTimeRange] = useState<ChartTimeRange>('1M');
  const [pollIntervalMs, setPollIntervalMs] = useState<PollIntervalMs>(initialPrefs.pollIntervalMs ?? 1000);
  const [units, setUnits] = useState<UnitPreferences>(initialPrefs.units ?? { temperature: 'C', flow: 'LPM', power: 'MW' });
  const [nowClock, setNowClock] = useState(Date.now);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_PREFS, JSON.stringify({ units, thresholds, pollIntervalMs, ratings }));
    } catch {
      // Preferences remain valid in memory if browser storage is unavailable.
    }
  }, [units, thresholds, pollIntervalMs, ratings]);

  useEffect(() => {
    const timer = window.setInterval(() => setNowClock(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => {
      dispatch({ type: 'tick', seconds: pollIntervalMs / 1000, now: Date.now() });
    }, pollIntervalMs);
    return () => window.clearInterval(timer);
  }, [isRunning, pollIntervalMs]);

  const value: ThermoLoopContextValue = {
    ...session, chartTimeRange, setChartTimeRange, units, setUnits,
    pollIntervalMs, setPollIntervalMs, nowClock,
    setScenario: scenario => dispatch({ type: 'scenario', scenario, now: Date.now() }),
    toggleRunning: () => dispatch({ type: 'pause', now: Date.now() }),
    emergencyStop: () => dispatch({ type: 'stop', now: Date.now() }),
    resetSimulation: () => dispatch({ type: 'reset', now: Date.now() }),
    resetControls: () => dispatch({ type: 'defaults', now: Date.now() }),
    resetSessionAccumulators: () => dispatch({ type: 'zero', now: Date.now() }),
    applyRatings: next => dispatch({ type: 'ratings', ratings: next, now: Date.now() }),
    updateControl: (key, controlValue, tag, description) => dispatch({
      type: 'control', change: { key, value: controlValue } as Extract<Action, { type: 'control' }>['change'],
      tag, description, now: Date.now(),
    }),
    setThresholds: next => dispatch({ type: 'limits', thresholds: typeof next === 'function' ? next(thresholds) : next, now: Date.now() }),
    resetThresholds: () => dispatch({ type: 'limits', thresholds: DEFAULT_THRESHOLDS, now: Date.now() }),
    acknowledgeAlarm: id => dispatch({ type: 'ack', id, now: Date.now() }),
    acknowledgeAllAlarms: () => dispatch({ type: 'ack', now: Date.now() }),
    clearResolvedAlarms: () => dispatch({ type: 'clearResolved', now: Date.now() }),
    toggleFault: key => dispatch({ type: 'fault', key, now: Date.now() }),
    clearAllFaults: () => dispatch({ type: 'clearFaults', now: Date.now() }),
  };

  return <ThermoLoopContext.Provider value={value}>{children}</ThermoLoopContext.Provider>;
};

export function useThermoLoop(): ThermoLoopContextValue {
  const ctx = useContext(ThermoLoopContext);
  if (!ctx) {
    throw new Error('useThermoLoop must be used within ThermoLoopProvider');
  }
  return ctx;
}
