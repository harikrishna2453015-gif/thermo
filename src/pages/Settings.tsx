import React from 'react';
import { Cpu, Pause, Play, RotateCcw, Sliders, Timer, Wrench } from 'lucide-react';
import { ScadaPanel } from '../components/scada/ScadaPanel';
import { SimulatedBanner } from '../components/scada/SimulatedBanner';
import { useThermoLoop } from '../context/ThermoLoopContext';
import { SCENARIO_PROFILES } from '../simulation/plantEngine';
import { PollIntervalMs, ScenarioId } from '../types/scada';
import { checkRatings, RATING_FIELDS, DEFAULT_RATINGS, type Ratings } from '../simulation/engineering';
import { formatRuntime } from '../utils/units';

export const Settings: React.FC = () => {
  const {
    scenario,
    setScenario,
    isRunning,
    toggleRunning,
    pollIntervalMs,
    setPollIntervalMs,
    units,
    setUnits,
    thresholds,
    setThresholds,
    resetThresholds,
    resetControls,
    resetSessionAccumulators,
    ratings, applyRatings, stopped, resetSimulation,
    telemetry,
  } = useThermoLoop();

  const [error, setError] = React.useState('');
  const saveRatings = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const next = { ...ratings };
    for (const key of Object.keys(RATING_FIELDS) as (keyof Ratings)[]) next[key] = Number(fields.get(key));
    try {
      checkRatings(next);
      applyRatings(next);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid ratings');
    }
  };
  return (
    <div className="space-y-5">
      <SimulatedBanner
        title="Simulation preferences"
        description="This browser saves display units, alarm thresholds and polling interval. All telemetry comes from the simulator."
      />

      <fieldset disabled={stopped} className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Simulation Engine & Units */}
        <ScadaPanel
          title="Simulation Engine & Engineering Units"
          tag="SIM-CFG"
          subtitle="Polling frequency, session counters, scenario presets & display units"
          domain="water"
          status={isRunning ? 'live' : 'paused'}
          className="lg:col-span-6"
        >
          <div className="space-y-5">
            {/* Poll Interval & Run State */}
            <div className="rounded-xl border border-rule bg-header p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-brand">
                    Virtual ESP32 Serial Poll Interval
                  </div>
                  <div className="text-xs text-muted">
                    Simulated 115200 baud telemetry cadence
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {([1000, 2000, 5000] as PollIntervalMs[]).map((ms) => (
                    <button
                      key={ms}
                      onClick={() => setPollIntervalMs(ms)}
                      className={`tabular-readout rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                        pollIntervalMs === ms
                          ? 'border-water bg-water-soft text-water-ink'
                          : 'border-outline bg-header text-muted hover:text-brand'
                      }`}
                    >
                      {ms / 1000}s
                    </button>
                  ))}
                  <button
                    onClick={toggleRunning}
                    className={`flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-bold ${
                      isRunning
                        ? 'border-energy/45 bg-energy-soft text-energy-ink'
                        : 'border-power/45 bg-power-soft text-power-ink'
                    }`}
                  >
                    {isRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    {isRunning ? 'RUNNING' : 'PAUSED'}
                  </button>
                </div>
              </div>
            </div>

            {/* Session Runtime & Integrators */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rule bg-header p-3.5">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-brand">
                  <Timer className="h-3.5 w-3.5 text-water-ink" />
                  Session Runtime &amp; Cumulative Counters
                </div>
                <div className="tabular-readout mt-1 text-xs text-muted">
                  Uptime {formatRuntime(telemetry.proto.runtimeSeconds)} ·{' '}
                  {telemetry.proto.totalWaterCirculatedL.toFixed(2)} L ·{' '}
                  {telemetry.proto.waterRecoveredMl.toFixed(1)} mL ·{' '}
                  {telemetry.proto.recoveredEnergyWh.toFixed(3)} Wh
                </div>
              </div>
              <button
                onClick={resetSessionAccumulators}
                className="flex items-center gap-1.5 rounded-lg border border-water/45 bg-water-soft px-3 py-1.5 text-xs font-semibold text-water-ink hover:bg-water-soft"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Zero Session Counters
              </button>
              <button onClick={resetSimulation} className="toolbar-control">Reset simulation</button>
            </div>

            {/* Engineering Unit Toggles */}
            <div className="space-y-3 rounded-xl border border-rule bg-header p-3.5">
              <div className="text-xs font-semibold text-brand">
                Engineering Display Units
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs text-muted">Temperature Scale</span>
                <div className="flex gap-1.5">
                  {(['C', 'F'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setUnits((prev) => ({ ...prev, temperature: t }))}
                      className={`rounded border px-3 py-1 text-xs font-bold ${
                        units.temperature === t
                          ? 'border-thermal bg-thermal-soft text-thermal-ink'
                          : 'border-outline bg-header text-muted'
                      }`}
                    >
                      °{t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs text-muted">Hydraulic Flow Rate</span>
                <div className="flex gap-1.5">
                  {(['LPM', 'GPM'] as const).map((f) => (
                    <button
                      key={f}
                      onClick={() => setUnits((prev) => ({ ...prev, flow: f }))}
                      className={`rounded border px-3 py-1 text-xs font-bold ${
                        units.flow === f
                          ? 'border-water bg-water-soft text-water-ink'
                          : 'border-outline bg-header text-muted'
                      }`}
                    >
                      {f === 'LPM' ? 'L/min' : 'GPM'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs text-muted">Cluster Twin Power</span>
                <div className="flex gap-1.5">
                  {(['MW', 'kW'] as const).map((p) => (
                    <button
                      key={p}
                      onClick={() => setUnits((prev) => ({ ...prev, power: p }))}
                      className={`rounded border px-3 py-1 text-xs font-bold ${
                        units.power === p
                          ? 'border-power bg-power-soft text-power-ink'
                          : 'border-outline bg-header text-muted'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Scenario Preset Selector */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-brand">
                Plant Simulation Scenario Profile
              </div>
              <div className="grid grid-cols-1 gap-2">
                {Object.values(SCENARIO_PROFILES).map((prof) => (
                  <button
                    key={prof.id}
                    onClick={() => setScenario(prof.id as ScenarioId)}
                    className={`flex items-start justify-between gap-3 rounded-xl border p-3 text-left transition ${
                      scenario === prof.id
                        ? 'border-water bg-water-soft'
                        : 'border-rule bg-header hover:border-steel'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold text-brand">{prof.name}</div>
                      <div className="mt-0.5 text-xs text-muted">{prof.description}</div>
                    </div>
                    <span className="tabular-readout shrink-0 rounded bg-header px-2 py-0.5 text-[11px] font-bold text-power-ink">
                      {prof.baseHeaterDutyPct}% Load
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </ScadaPanel>

        {/* Alarm Thresholds & POC System Architecture */}
        <div className="flex flex-col gap-5 lg:col-span-6">
          <ScadaPanel
            title="Live Alarm & Interlock Thresholds"
            tag="ALM-LIM"
            subtitle="The simulator checks limits as they change."
            domain="thermal"
            headerRight={
              <button
                onClick={() => {
                  resetThresholds();
                  resetControls();
                }}
                className="flex items-center gap-1 rounded border border-steel bg-header px-2.5 py-1 text-[11px] font-semibold text-brand hover:border-steel"
              >
                <RotateCcw className="h-3 w-3" /> Reset thresholds & drives
              </button>
            }
          >
            <div className="space-y-3.5">
              {[
                {
                  key: 'highCoolantSupplyTempC' as const,
                  label: 'High Water Inlet Temp Ceiling (TT-101)',
                  unit: '°C',
                  min: 25,
                  max: 38,
                  step: 0.5,
                },
                {
                  key: 'highGpuReturnTempC' as const,
                  label: 'High twin return temperature',
                  unit: '°C',
                  min: 44,
                  max: 64,
                  step: 0.5,
                },
                {
                  key: 'lowBufferTankPct' as const,
                  label: 'Low prototype reservoir (LT-101)',
                  unit: '%',
                  min: 15,
                  max: 50,
                  step: 1,
                },
                {
                  key: 'highRoConductivityUs' as const,
                  label: 'High RO Permeate Conductivity (AT-204)',
                  unit: 'µS/cm',
                  min: 15,
                  max: 45,
                  step: 1,
                },
                {
                  key: 'highPueWarning' as const,
                  label: 'Facility PUE Warning Ceiling (EF-403)',
                  unit: 'PUE',
                  min: 1.1,
                  max: 1.45,
                  step: 0.02,
                },
                {
                  key: 'lowEnergyRecoveryEffPct' as const,
                  label: 'Minimum Waste Heat Capture Share',
                  unit: '%',
                  min: 20,
                  max: 75,
                  step: 2,
                },
              ].map((cfg) => (
                <div key={cfg.key} className="rounded-lg border border-rule bg-header p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 text-ink">
                      <Sliders className="h-3.5 w-3.5 text-thermal-ink" />
                      {cfg.label}
                    </span>
                    <span className="tabular-readout font-bold text-thermal-ink">
                      {thresholds[cfg.key]} {cfg.unit}
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label={cfg.label}
                    min={cfg.min}
                    max={cfg.max}
                    step={cfg.step}
                    value={thresholds[cfg.key]}
                    onChange={(e) =>
                      setThresholds((prev) => ({
                        ...prev,
                        [cfg.key]: Number(e.target.value),
                      }))
                    }
                    className="mt-2 w-full cursor-pointer accent-thermal"
                  />
                </div>
              ))}
            </div>
          </ScadaPanel>

          <ScadaPanel
            title="Prototype and digital twin"
            tag="Simulation"
            domain="energy"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
              <div className="rounded-lg border border-rule bg-header p-3">
                <div className="flex items-center gap-1.5 font-semibold text-water-ink">
                  <Cpu className="h-3.5 w-3.5" />
                  Benchtop Hardware Prototype
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-muted">
                  Virtual DC supply, PWM heater, pump, fan and TEG. Physical ESP32 readings are N/A.
                </p>
              </div>
              <div className="rounded-lg border border-rule bg-header p-3">
                <div className="flex items-center gap-1.5 font-semibold text-energy-ink">
                  <Wrench className="h-3.5 w-3.5" />
                  Simulated Tag Register
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-muted">
                  {telemetry.tags.length} active ESP32 &amp; SCADA tags updated client-side every {pollIntervalMs / 1000}s across 1M, 5M, 15M &amp; 1H buffers.
                </p>
              </div>
            </div>
          </ScadaPanel>
        </div>
      </fieldset>
      <ScadaPanel title="Prototype component ratings" tag="Assumptions" domain="power"
        subtitle="Simulation inputs only. Applying new ratings starts a fresh run with an 80% full reservoir.">
        <form key={JSON.stringify(ratings)} onSubmit={saveRatings}>
          <fieldset disabled={stopped} className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Object.entries(RATING_FIELDS).map(([key, [name, min, max, step]]) => (
              <label key={key} className="text-sm text-ink">
                {name}
                <input className="mt-1 block w-full rounded-lg border border-outline bg-header px-3 py-2"
                  type="number" name={key} required min={min} max={max} step={step} defaultValue={ratings[key as keyof Ratings]} />
              </label>
            ))}
            <div className="flex flex-wrap gap-2 sm:col-span-2">
              <button type="submit" className="toolbar-control">Apply ratings and reset</button>
              <button type="button" className="toolbar-control" onClick={event => {
                event.currentTarget.form?.reset();
                applyRatings(DEFAULT_RATINGS);
                setError('');
              }}>Restore ratings and reset</button>
              {error && <p role="alert" className="text-sm text-critical">{error}</p>}
            </div>
          </fieldset>
        </form>
      </ScadaPanel>
    </div>
  );
};
