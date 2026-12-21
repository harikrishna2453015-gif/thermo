import React, { useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Bell,
  CheckCheck,
  Flame,
  ShieldCheck,
  Trash2,
  Wrench,
} from 'lucide-react';
import { KpiCard } from '../components/scada/KpiCard';
import { ScadaPanel } from '../components/scada/ScadaPanel';
import { useThermoLoop } from '../context/ThermoLoopContext';
import { formatTimestamp } from '../utils/units';

export const AlertsSafety: React.FC = () => {
  const {
    alarms,
    acknowledgeAlarm,
    acknowledgeAllAlarms,
    clearResolvedAlarms,
    interlocks,
    faults,
    toggleFault,
    clearAllFaults,
    stopped,
    isRunning,
  } = useThermoLoop();

  const [severityFilter, setSeverityFilter] = useState<'ALL' | 'CRITICAL' | 'WARNING' | 'INFO'>('ALL');

  const activeCritical = alarms.filter((a) => a.active && a.severity === 'CRITICAL').length;
  const activeWarning = alarms.filter((a) => a.active && a.severity === 'WARNING').length;
  const unackTotal = alarms.filter((a) => a.active && !a.acknowledged).length;
  const armedCount = interlocks.filter((i) => i.status === 'ARMED').length;

  const filteredAlarms = alarms.filter(
    (a) => severityFilter === 'ALL' || a.severity === severityFilter
  );

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Critical Active Alarms"
          value={String(activeCritical)}
          unit="CRIT"
          tagId="ALM-CRIT"
          domain={activeCritical > 0 ? 'critical' : 'energy'}
          icon={AlertOctagon}
          subtitle={activeCritical > 0 ? 'Immediate operator attention' : 'No critical faults active'}
          delta={activeCritical > 0 ? 'ACTION REQ' : 'CLEAR'}
        />
        <KpiCard
          title="Active Warnings"
          value={String(activeWarning)}
          unit="WARN"
          tagId="ALM-WARN"
          domain="power"
          icon={AlertTriangle}
          subtitle="Process band deviations"
          delta={activeWarning > 0 ? 'MONITORING' : 'NOMINAL'}
        />
        <KpiCard
          title="Unacknowledged Alerts"
          value={String(unackTotal)}
          unit="UNACK"
          tagId="ALM-ACK"
          domain="thermal"
          icon={Bell}
          subtitle={`Total logged events: ${alarms.length}`}
          delta={unackTotal > 0 ? 'PENDING ACK' : 'ALL ACK'}
        />
        <KpiCard
          title="Safety Interlocks (SIS)"
          value={`${armedCount}/${interlocks.length}`}
          unit="ARMED"
          tagId="SIS-PLC"
          domain={armedCount === interlocks.length ? 'energy' : 'critical'}
          icon={ShieldCheck}
          subtitle="Hardware trip simulation matrix"
          delta={armedCount === interlocks.length ? 'PROTECTED' : 'TRIP / BYPASS'}
        />
      </div>

      {/* Safety Interlocks & Fault Injection Testing */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <ScadaPanel
          title="Safety Instrumented System (SIS) Interlock Matrix"
          tag="SIS-MATRIX"
          subtitle="Virtual interlocks only · physical protection unverified"
          domain={armedCount === interlocks.length ? 'energy' : 'critical'}
          status={armedCount === interlocks.length ? (isRunning ? 'live' : 'paused') : 'critical'}
          className="lg:col-span-7"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {interlocks.map((item) => (
              <div
                key={item.id}
                className={`rounded-xl border p-3.5 ${
                  item.status === 'TRIPPED'
                    ? 'border-critical/55 bg-critical-soft'
                    : item.status === 'BYPASSED'
                      ? 'border-power/45 bg-power-soft'
                      : 'border-outline bg-header'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="tabular-readout rounded border border-outline bg-header px-1.5 py-0.5 text-[11px] font-bold text-ink">
                    {item.code}
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                      item.status === 'TRIPPED'
                        ? 'bg-critical text-surface'
                        : item.status === 'BYPASSED'
                          ? 'bg-power/20 text-power-ink'
                          : 'bg-energy-soft text-energy-ink'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
                <div className="mt-2 text-xs font-semibold text-brand">{item.name}</div>
                <div className="mt-1 text-xs text-muted">
                  Trip: <span className="tabular-readout text-ink">{item.triggerCondition}</span>
                </div>
                <div className="mt-1.5 text-xs text-muted tabular-readout">
                  Hardware proof test: {item.lastTested}
                </div>
              </div>
            ))}
          </div>
        </ScadaPanel>

        <ScadaPanel
          title="POC Simulated Fault Injection Bench"
          tag="FAULT-SIM"
          subtitle="Inject temporary faults to test SCADA alarm propagation & SIS interlocks"
          domain="thermal"
          status={
            faults.cduPump2Fault || faults.roFoulingFault || faults.thermalSpikeFault
              ? 'warning'
              : 'live'
          }
          className="lg:col-span-5"
          headerRight={
            <button
              disabled={stopped} onClick={clearAllFaults}
              className="rounded border border-steel bg-header px-2 py-1 text-[11px] font-semibold text-brand hover:border-steel"
            >
              Clear All
            </button>
          }
        >
          <div className="space-y-3">
            {[
              {
                key: 'cduPump2Fault' as const,
                title: 'Pump degradation · bench and twin',
                desc: 'Reduces bench flow, cuts heater power and derates the twin’s secondary pump.',
                active: faults.cduPump2Fault,
              },
              {
                key: 'roFoulingFault' as const,
                title: 'RO Membrane Scaling / High Conductivity',
                desc: 'Raises RO permeate conductivity above 30 µS/cm and cuts water recovery yield.',
                active: faults.roFoulingFault,
              },
              {
                key: 'thermalSpikeFault' as const,
                title: 'Prototype thermal fault',
                desc: 'Reduces heat transfer at the prototype block. Temperature rises under load until the cutoff trips.',
                active: faults.thermalSpikeFault,
              },
            ].map((item) => (
              <div
                key={item.key}
                className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${
                  item.active
                    ? 'border-critical/50 bg-critical-soft'
                    : 'border-outline bg-header'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-brand">
                    {item.key === 'thermalSpikeFault' ? (
                      <Flame className="h-3.5 w-3.5 text-thermal-ink" />
                    ) : (
                      <Wrench className="h-3.5 w-3.5 text-water-ink" />
                    )}
                    {item.title}
                  </div>
                  <p className="mt-0.5 text-xs text-muted">{item.desc}</p>
                </div>
                <button
                  disabled={stopped} onClick={() => toggleFault(item.key)}
                  className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                    item.active
                      ? 'border-critical bg-critical/20 text-critical-ink hover:bg-critical/20'
                      : 'border-steel bg-header text-ink hover:border-thermal hover:text-thermal-ink'
                  }`}
                >
                  {item.active ? 'CLEAR FAULT' : 'INJECT'}
                </button>
              </div>
            ))}
          </div>
        </ScadaPanel>
      </div>

      {/* Alarm Console */}
      <ScadaPanel
        title="SCADA Alarm & Event Console"
        tag={`${filteredAlarms.length} SHOWN`}
        subtitle="Real-time simulated limit violations with operator acknowledgment workflow"
        domain={activeCritical > 0 ? 'critical' : 'neutral'}
        status={activeCritical > 0 ? 'critical' : activeWarning > 0 ? 'warning' : 'live'}
        headerRight={
          <div className="flex flex-wrap items-center gap-2">
            {(['ALL', 'CRITICAL', 'WARNING', 'INFO'] as const).map((sev) => (
              <button
                key={sev}
                onClick={() => setSeverityFilter(sev)}
                className={`rounded border px-2 py-1 text-[11px] font-bold transition ${
                  severityFilter === sev
                    ? 'border-water bg-water-soft text-water-ink'
                    : 'border-outline bg-header text-muted'
                }`}
              >
                {sev}
              </button>
            ))}
            <button
              onClick={acknowledgeAllAlarms}
              className="flex items-center gap-1 rounded border border-energy/40 bg-energy-soft px-2.5 py-1 text-[11px] font-semibold text-energy-ink hover:bg-energy/20"
            >
              <CheckCheck className="h-3.5 w-3.5" /> Ack All
            </button>
            <button
              onClick={clearResolvedAlarms}
              className="flex items-center gap-1 rounded border border-steel bg-header px-2.5 py-1 text-[11px] font-semibold text-ink hover:border-steel"
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear Resolved
            </button>
          </div>
        }
        noPadding
      >
        <div className="max-h-80 overflow-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 border-b border-rule bg-inset text-[11px] uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-2.5">Time</th>
                <th className="px-4 py-2.5">Severity</th>
                <th className="px-4 py-2.5">Tag</th>
                <th className="px-4 py-2.5">Subsystem</th>
                <th className="px-4 py-2.5">Condition Message</th>
                <th className="px-4 py-2.5 text-right">Reading</th>
                <th className="px-4 py-2.5 text-center">State</th>
                <th className="px-4 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {filteredAlarms.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-muted">
                    No alarm records match the selected severity filter.
                  </td>
                </tr>
              ) : (
                filteredAlarms.map((alm) => (
                  <tr key={alm.id} className="hover:bg-inset">
                    <td className="tabular-readout px-4 py-2.5 text-muted">
                      {formatTimestamp(alm.timestamp)}
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                          alm.severity === 'CRITICAL'
                            ? 'bg-critical-soft text-critical-ink'
                            : alm.severity === 'WARNING'
                              ? 'bg-power-soft text-power-ink'
                              : 'bg-water-soft text-water-ink'
                        }`}
                      >
                        {alm.severity}
                      </span>
                    </td>
                    <td className="tabular-readout px-4 py-2.5 font-bold text-brand">
                      {alm.tagId}
                    </td>
                    <td className="px-4 py-2.5 text-ink">{alm.subsystem}</td>
                    <td className="px-4 py-2.5 text-brand">{alm.message}</td>
                    <td className="tabular-readout px-4 py-2.5 text-right font-bold text-brand">
                      {alm.valueDisplay}
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                          alm.active
                            ? 'bg-thermal-soft text-thermal-ink'
                            : 'bg-inset text-muted'
                        }`}
                      >
                        {alm.active ? 'ACTIVE' : 'CLEARED'}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {alm.acknowledged ? (
                        <span className="text-[11px] font-semibold text-energy-ink">ACKED</span>
                      ) : (
                        <button
                          onClick={() => acknowledgeAlarm(alm.id)}
                          className="rounded border border-water/45 bg-water-soft px-2 py-1 text-[11px] font-bold text-water-ink hover:bg-water/20"
                        >
                          ACK
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </ScadaPanel>
    </div>
  );
};
