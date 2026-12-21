import React from 'react';
import { Lock, RotateCcw, Sliders, Unlock } from 'lucide-react';
import { ControlFaceplate } from '../components/scada/ControlFaceplate';
import { ScadaPanel } from '../components/scada/ScadaPanel';
import { SimulatedBanner } from '../components/scada/SimulatedBanner';
import { useThermoLoop } from '../context/ThermoLoopContext';
import { formatTemp, formatTimestamp } from '../utils/units';

export const EquipmentControl: React.FC = () => {
  const {
    telemetry,
    controls,
    updateControl,
    resetControls,
    stopped, resetSimulation,
    auditLog,
    faults,
    scenario,
    units,
    isRunning,
  } = useThermoLoop();

  const p = telemetry.proto;
  const isManual = controls.masterMode === 'MANUAL';
  const pump2Faulted = scenario === 'pump-fault' || faults.cduPump2Fault;

  const toggleMasterMode = () => {
    const next = isManual ? 'AUTO' : 'MANUAL';
    updateControl(
      'masterMode',
      next,
      'SYS-MODE',
      `Switched simulated plant supervisory mode to ${next}`
    );
  };

  return (
    <div className="space-y-5">
      <fieldset className="min-w-0 space-y-5" disabled={stopped}>
      <SimulatedBanner
        description="Commands affect simulated outputs only. Auto restores scenario drive presets. Reset simulation clears the run and refills the tank."
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={toggleMasterMode}
              className={`flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-bold transition ${
                isManual
                  ? 'border-thermal bg-thermal-soft text-thermal-ink hover:bg-thermal/20'
                  : 'border-water bg-water-soft text-water-ink hover:bg-water/20'
              }`}
            >
              {isManual ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
              {isManual ? 'Manual · Switch to auto' : 'Auto · Switch to manual'}
            </button>

            <button
              onClick={resetControls}
              className="flex items-center gap-1.5 rounded-lg border border-steel bg-header px-3 py-2 text-xs font-semibold text-brand hover:border-steel"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Defaults
            </button>
            <button className="toolbar-control" onClick={resetSimulation}>Reset simulation</button>
          </div>
        }
      />

      {!isManual && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-water/30 bg-water-soft px-4 py-2.5 text-xs text-water-ink">
          <span>
            <strong>Automatic mode</strong> controls the heat load. Switch to{' '}
            <strong>manual mode</strong> to directly adjust ESP32 actuator sliders.
          </span>
          <button
            onClick={toggleMasterMode}
            className="rounded border border-water/50 bg-water-soft px-2.5 py-1 text-[11px] font-bold text-water-ink hover:bg-water/20"
          >
            Unlock Manual Drives
          </button>
        </div>
      )}

      {p.heaterInhibit && (
        <p role="alert" className="rounded-lg bg-critical-soft p-3 text-sm text-critical-ink">
          Heater output blocked · {p.heaterInhibit}. {stopped ? 'Reset to release the stop.' : 'If enabled, heat resumes when the interlock clears.'}
        </p>
      )}
      {/* Benchtop Prototype Primary Actuators */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        <ControlFaceplate
          tagId="HTR-101"
          title="CPU Heat Load Heater"
          subtitle="DC heat block · enable request"
          domain="thermal"
          active={controls.heaterEnabled}
          faulted={Boolean(p.heaterInhibit)}
          disabled={!isManual}
          onToggleActive={() =>
            updateControl(
              'heaterEnabled',
              !controls.heaterEnabled,
              'HTR-101',
              `Toggled CPU Heat Load Heater ${!controls.heaterEnabled ? 'ON' : 'OFF'}`
            )
          }
          readoutPrimary={
            p.heaterInhibit ? 'INHIBITED · 0 W' : controls.heaterEnabled ? `${p.heaterPowerW.toFixed(1)} W` : 'HEATER OFF'
          }
          readoutSecondary={`Temp: ${formatTemp(p.heatLoadTempC, units).value}${units.temperature}`}
          sliderLabel="Heater SSR Duty Cycle"
          sliderValue={controls.heaterDutyPct}
          sliderMin={15}
          sliderMax={100}
          onSliderChange={(val) =>
            updateControl('heaterDutyPct', val, 'HTR-101', `Adjusted Heater Duty to ${val}%`)
          }
        />

        <ControlFaceplate
          tagId="PMP-101"
          title="Water Circulation Pump"
          subtitle="DC brushless pump · speed request"
          domain="water"
          active={controls.cduPump1Active}
          disabled={!isManual}
          faulted={pump2Faulted}
          onToggleActive={() =>
            updateControl(
              'cduPump1Active',
              !controls.cduPump1Active,
              'PMP-101',
              `Toggled Water Pump ${!controls.cduPump1Active ? 'RUN' : 'STOP'}`
            )
          }
          readoutPrimary={
            p.actualPumpPct > 0 ? `${p.waterFlowLpm.toFixed(2)} L/min` : 'STOPPED'
          }
          readoutSecondary={`${p.waterPumpPowerW.toFixed(1)} W`}
          sliderLabel="Pump PWM Speed"
          sliderValue={controls.cduPump1VfdPct}
          sliderMin={20}
          sliderMax={100}
          onSliderChange={(val) =>
            updateControl('cduPump1VfdPct', val, 'PMP-101', `Adjusted Water Pump PWM to ${val}%`)
          }
        />

        <ControlFaceplate
          tagId="FAN-101"
          title="CPU / Cooling Tower Fan"
          subtitle="25 kHz PWM Forced Airflow"
          domain="water"
          active={controls.coolingFan1Active}
          disabled={!isManual}
          onToggleActive={() =>
            updateControl(
              'coolingFan1Active',
              !controls.coolingFan1Active,
              'FAN-101',
              `Toggled Cooling Tower Fan ${!controls.coolingFan1Active ? 'RUN' : 'STOP'}`
            )
          }
          readoutPrimary={
            controls.coolingFan1Active ? `${controls.coolingFan1SpeedPct}% PWM` : 'STOPPED'
          }
          readoutSecondary={`${p.cpuFanPowerW.toFixed(1)} W · RH ${p.outletHumidityPct.toFixed(0)}%`}
          sliderLabel="Fan PWM Duty"
          sliderValue={controls.coolingFan1SpeedPct}
          sliderMin={15}
          sliderMax={100}
          onSliderChange={(val) =>
            updateControl('coolingFan1SpeedPct', val, 'FAN-101', `Adjusted Tower Fan PWM to ${val}%`)
          }
        />

        <ControlFaceplate
          tagId="TEG-4X"
          title="TEG harvester"
          subtitle="Benchtop · resistive load"
          domain="energy"
          active={controls.tegEnabled}
          onToggleActive={() =>
            updateControl(
              'tegEnabled',
              !controls.tegEnabled,
              'TEG-4X',
              `${!controls.tegEnabled ? 'Connected' : 'Disconnected'} TEG load`
            )
          }
          readoutPrimary={`${p.tegPowerW.toFixed(2)} W (${p.tegVoltageV.toFixed(2)}V)`}
          readoutSecondary={`${p.recoveredEnergyWh.toFixed(3)} Wh`}
          sliderLabel="Load matching"
          sliderValue={controls.tegLoadPct}
          sliderMin={20}
          sliderMax={100}
          onSliderChange={(val) =>
            updateControl('tegLoadPct', val, 'TEG-4X', `Adjusted TEG loading to ${val}%`)
          }
        />
      </div>

      <h2 className="panel-title">12 MW digital twin · theoretical estimates</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        <ControlFaceplate
          tagId="VLV-301"
          title="3-Way Heat Recovery Valve"
          subtitle="Waste Heat Routing vs. Tower Rejection"
          domain="thermal"
          readoutPrimary={`${controls.recoveryBypassValvePct}% TO RECOVERY`}
          readoutSecondary={`${telemetry.energy.wasteHeatCapturedMw.toFixed(2)} MWth`}
          sliderLabel="Recovery Valve Position"
          sliderValue={controls.recoveryBypassValvePct}
          sliderMin={0}
          sliderMax={100}
          onSliderChange={(val) =>
            updateControl(
              'recoveryBypassValvePct',
              val,
              'VLV-301',
              `Modulated 3-way recovery valve to ${val}%`
            )
          }
        />

        <ControlFaceplate
          tagId="PMP-102"
          title="Cluster CDU Pump Twin"
          subtitle="Redundant Secondary Loop Drive"
          domain="water"
          active={controls.cduPump2Active}
          disabled={!isManual}
          faulted={pump2Faulted}
          onToggleActive={() =>
            updateControl(
              'cduPump2Active',
              !controls.cduPump2Active,
              'PMP-102',
              `Toggled Secondary CDU Pump ${!controls.cduPump2Active ? 'RUN' : 'STOP'}`
            )
          }
          readoutPrimary={
            pump2Faulted
              ? 'DERATED (FAULT)'
              : controls.cduPump2Active
                ? `${controls.cduPump2VfdPct}% VFD`
                : 'STOPPED'
          }
          readoutSecondary={`${telemetry.cooling.cduPressureBar.toFixed(2)} bar`}
          sliderLabel="Secondary VFD Speed"
          sliderValue={controls.cduPump2VfdPct}
          sliderMin={20}
          sliderMax={100}
          onSliderChange={(val) =>
            updateControl('cduPump2VfdPct', val, 'PMP-102', `Adjusted Pump-102 VFD to ${val}%`)
          }
        />

        <ControlFaceplate
          tagId="RO-501"
          title="Twin water treatment"
          subtitle="Condensate & Blowdown Polishing"
          domain="water"
          readoutPrimary={`MODE: ${controls.roSkidMode}`}
          readoutSecondary={`${telemetry.water.totalRecoveredLpm.toFixed(1)} L/min`}
        >
          <div className="grid grid-cols-3 gap-1.5">
            {(['AUTO', 'FLUSH', 'BYPASS'] as const).map((m) => (
              <button
                key={m}
                onClick={() =>
                  updateControl('roSkidMode', m, 'RO-501', `Changed RO Skid mode to ${m}`)
                }
                className={`rounded-lg border py-1.5 text-[11px] font-bold transition ${
                  controls.roSkidMode === m
                    ? 'border-water bg-water-soft text-water-ink'
                    : 'border-outline bg-header text-muted hover:text-brand'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="mt-3 flex items-center justify-between rounded-lg border border-rule bg-header px-3 py-2 text-xs">
            <span className="text-muted">Heat Pump Export</span>
            <button
              onClick={() =>
                updateControl(
                  'heatPumpEnabled',
                  !controls.heatPumpEnabled,
                  'HP-302',
                  `${!controls.heatPumpEnabled ? 'Enabled' : 'Disabled'} Industrial Heat Pump`
                )
              }
              className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                controls.heatPumpEnabled
                  ? 'bg-energy-soft text-energy-ink'
                  : 'bg-inset text-muted'
              }`}
            >
              {controls.heatPumpEnabled ? 'ENABLED' : 'OFFLINE'}
            </button>
          </div>
        </ControlFaceplate>

        <ControlFaceplate
          tagId="ORC-301"
          title="ORC generator"
          subtitle="Facility heat recovery"
          domain="energy"
          active={controls.orcGeneratorEnabled}
          onToggleActive={() => updateControl('orcGeneratorEnabled', !controls.orcGeneratorEnabled, 'ORC-301', 'Toggled ORC')}
          readoutPrimary={`${telemetry.energy.orcElectricOutputKw.toFixed(1)} kWe`}
          sliderLabel="ORC dispatch"
          sliderValue={controls.orcTargetLoadPct}
          sliderMin={0}
          onSliderChange={val => updateControl('orcTargetLoadPct', val, 'ORC-301', 'Changed ORC dispatch')}
        />

        <ControlFaceplate
          tagId="PID-SP"
          title="Supply temperature target"
          subtitle="Target Cold Supply Temperature"
          domain="power"
          readoutPrimary={`Target: ${formatTemp(controls.targetSupplyTempC, units).value}${units.temperature}`}
          readoutSecondary={`Supply: ${formatTemp(telemetry.cooling.supplyTempC, units).value}${units.temperature}`}
          sliderLabel="Supply Temp Setpoint (°C)"
          sliderValue={controls.targetSupplyTempC}
          sliderMin={20}
          sliderMax={34}
          sliderUnit="°C"
          onSliderChange={(val) =>
            updateControl(
              'targetSupplyTempC',
              val,
              'PID-SP',
              `Changed coolant supply setpoint to ${val} °C`
            )
          }
        >
          <div className="flex items-center justify-between text-xs text-muted">
            <span className="flex items-center gap-1">
              <Sliders className="h-3.5 w-3.5 text-power-ink" />
              Chiller power
            </span>
            <span className="tabular-readout font-semibold text-power-ink">
              {telemetry.cooling.chillerBackupLoadKw.toFixed(1)} kW
            </span>
          </div>
        </ControlFaceplate>
      </div>

      </fieldset>

      {/* Simulated Operator Audit Log */}
      <ScadaPanel
        title="Simulated ESP32 & SCADA Command Audit Log"
        tag={`${auditLog.length} EVENTS`}
        subtitle="Session log of simulated PWM, heater, valve, and setpoint actions"
        domain="neutral"
        status={isRunning ? 'live' : 'paused'}
        noPadding
      >
        <div className="max-h-72 overflow-y-auto overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 border-b border-rule bg-inset text-[11px] uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-2.5">Timestamp</th>
                <th className="px-4 py-2.5">Tag</th>
                <th className="px-4 py-2.5">Simulated Command Action</th>
                <th className="px-4 py-2.5">Transition</th>
                <th className="px-4 py-2.5">Mode</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {auditLog.map((entry) => (
                <tr key={entry.id} className="hover:bg-inset">
                  <td className="tabular-readout px-4 py-2 text-muted">
                    {formatTimestamp(entry.timestamp)}
                  </td>
                  <td className="tabular-readout px-4 py-2 font-bold text-water-ink">
                    {entry.tag}
                  </td>
                  <td className="px-4 py-2 text-brand">{entry.action}</td>
                  <td className="tabular-readout px-4 py-2 text-ink">
                    <span className="text-muted">{entry.previousValue}</span> →{' '}
                    <span className="font-semibold text-energy-ink">{entry.newValue}</span>
                  </td>
                  <td className="px-4 py-2">
                    <span
                      className={`rounded px-1.5 py-0.5 text-[11px] font-bold ${
                        entry.mode === 'MANUAL'
                          ? 'bg-thermal-soft text-thermal-ink'
                          : 'bg-water-soft text-water-ink'
                      }`}
                    >
                      {entry.mode}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ScadaPanel>
    </div>
  );
};
