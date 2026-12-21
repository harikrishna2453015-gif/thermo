import React, { useMemo, useState } from 'react';
import { BatteryCharging, CalendarRange, Download, Droplets, Flame, Zap } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { KpiCard } from '../components/scada/KpiCard';
import { ScadaPanel } from '../components/scada/ScadaPanel';
import { ScadaTooltip } from '../components/scada/ScadaTooltip';
import { useThermoLoop } from '../context/ThermoLoopContext';
import { SCENARIO_PROFILES, generateHistoricalDataset } from '../simulation/plantEngine';

export const HistoricalAnalytics: React.FC = () => {
  const { scenario, isRunning, ratings } = useThermoLoop();
  const [range, setRange] = useState<'24H' | '7D' | '30D'>('7D');

  const records = useMemo(() => generateHistoricalDataset(range, scenario, ratings), [range, scenario, ratings]);

  const summary = useMemo(() => {
    const count = Math.max(records.length, 1);
    const totalWaterMl = records.reduce((s, r) => s + r.waterRecoveredMl, 0);
    const totalTegWh = records.reduce((s, r) => s + r.recoveredEnergyWh, 0);
    const avgHeatLoadC = records.reduce((s, r) => s + r.heatLoadTempC, 0) / count;
    const avgSmpsW = records.reduce((s, r) => s + r.smpsPowerW, 0) / count;
    const avgFlowLpm = records.reduce((s, r) => s + r.waterFlowLpm, 0) / count;
    const totalWaterSavedKl = records.reduce((s, r) => s + r.waterSavedKl, 0);
    return { totalWaterMl, totalTegWh, avgHeatLoadC, avgSmpsW, avgFlowLpm, totalWaterSavedKl };
  }, [records]);

  const handleExportCsv = () => {
    const headers = [
      'Period',
      'AmbientTemp_C',
      'HeatLoadTemp_C',
      'WaterFlow_LPM',
      'InletHumidity_Pct',
      'OutletHumidity_Pct',
      'SMPSPower_W',
      'TEGPower_W',
      'RecoveredEnergy_Wh',
      'WaterRecovered_mL',
      'ClusterITLoad_MW',
      'ClusterWaterSaved_kL',
      'ClusterPUE',
    ];
    const rows = records.map((r) => [
      r.label,
      r.ambientTempC,
      r.heatLoadTempC,
      r.waterFlowLpm,
      r.inletHumidityPct,
      r.outletHumidityPct,
      r.smpsPowerW,
      r.tegPowerW,
      r.recoveredEnergyWh,
      r.waterRecoveredMl,
      r.itLoadMw,
      r.waterSavedKl,
      r.pue,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `thermoloop_${range.toLowerCase()}_${scenario}_simulated.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 panel p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
            <CalendarRange className="h-4 w-4 text-water-ink" />
            Simulated Horizon:
          </span>
          {(['24H', '7D', '30D'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`tabular-readout rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                range === r
                  ? 'border-water bg-water-soft text-water-ink'
                  : 'border-outline bg-header text-muted hover:text-brand'
              }`}
            >
              {r === '24H' ? 'Last 24 Hours' : r === '7D' ? 'Last 7 Days' : 'Last 30 Days'}
            </button>
          ))}
          <span className="ml-2 text-xs text-muted">
            Profile: <strong className="text-brand">{SCENARIO_PROFILES[scenario].name}</strong>
          </span>
        </div>

        <button
          onClick={handleExportCsv}
          className="flex items-center gap-1.5 rounded-lg border border-brand bg-brand px-3 py-2 text-sm font-semibold text-surface transition hover:bg-water-ink"
        >
          <Download className="h-3.5 w-3.5" />
          Export Simulated CSV
        </button>
      </div>

      {/* Period Aggregates */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title={`Water Recovered (${range})`}
          value={(summary.totalWaterMl / 1000).toFixed(2)}
          unit="L"
          tagId="HIS-ML"
          domain="water"
          icon={Droplets}
          subtitle={`${summary.totalWaterMl.toFixed(0)} mL condensed · Twin ${summary.totalWaterSavedKl.toFixed(0)} kL`}
          delta="WATER RECLAIM"
        />
        <KpiCard
          title={`TEG Energy Recovered (${range})`}
          value={summary.totalTegWh.toFixed(1)}
          unit="Wh"
          tagId="HIS-WH"
          domain="energy"
          icon={BatteryCharging}
          subtitle="Estimated benchtop Seebeck recovery"
          delta="TEG LOG"
        />
        <KpiCard
          title={`Mean Heat Load Temp (${range})`}
          value={summary.avgHeatLoadC.toFixed(1)}
          unit="°C"
          tagId="HIS-TMP"
          domain="thermal"
          icon={Flame}
          subtitle={`Mean Flow: ${summary.avgFlowLpm.toFixed(2)} L/min`}
          delta="THERMAL AVG"
        />
        <KpiCard
          title={`Mean SMPS Power (${range})`}
          value={summary.avgSmpsW.toFixed(1)}
          unit="W"
          tagId="HIS-PWR"
          domain="power"
          icon={Zap}
          subtitle="Simulated DC bus average draw"
          delta="ELECTRICAL"
        />
      </div>

      {/* Top Correlation Chart */}
      <ScadaPanel
        title="Heat Load Temp, SMPS Power & Ambient Temperature Correlation"
        tag={`CORR-${range}`}
        subtitle="Scenario estimates after 15 min warm-up per interval with makeup water. Separate from session history."
        domain="thermal"
        status={isRunning ? 'live' : 'paused'}
      >
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={records} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-outline)" />
              <XAxis axisLine={false} tickLine={false} tickMargin={6} dataKey="label" stroke="var(--color-muted)" tick={{ fill: 'var(--color-muted)', fontSize: 11 }} minTickGap={16} />
              <YAxis axisLine={false} tickLine={false} tickMargin={6} yAxisId="watts" stroke="var(--color-power)" tick={{ fill: 'var(--color-power)', fontSize: 11 }} unit=" W" />
              <YAxis axisLine={false} tickLine={false} tickMargin={6} yAxisId="temp" orientation="right" stroke="var(--color-thermal)" tick={{ fill: 'var(--color-thermal)', fontSize: 11 }} unit=" °C" />
              <Tooltip content={<ScadaTooltip />} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
              <Bar yAxisId="watts" dataKey="smpsPowerW" name="SMPS Power" unit="W" fill="var(--color-power)" opacity={0.75} radius={[3, 3, 0, 0]} isAnimationActive={false} />
              <Line yAxisId="temp" type="monotone" dataKey="heatLoadTempC" name="Heat Load Temp" unit="°C" stroke="var(--color-thermal)" strokeWidth={2.2} dot={false} isAnimationActive={false} />
              <Line yAxisId="temp" type="monotone" dataKey="ambientTempC" name="Ambient Temp" unit="°C" stroke="var(--color-water)" strokeWidth={2} dot={false} isAnimationActive={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </ScadaPanel>

      {/* Water Recovery vs TEG Energy Subcharts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <ScadaPanel
          title="Water Recovered (mL) & Humidity Differential"
          tag="HIS-WTR"
          subtitle="Condensed water recovered per interval vs. outlet humidity"
          domain="water"
          status={isRunning ? 'live' : 'paused'}
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={records} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-outline)" />
                <XAxis axisLine={false} tickLine={false} tickMargin={6} dataKey="label" stroke="var(--color-muted)" tick={{ fill: 'var(--color-muted)', fontSize: 11 }} minTickGap={16} />
                <YAxis axisLine={false} tickLine={false} tickMargin={6} yAxisId="ml" stroke="var(--color-ocean)" tick={{ fill: 'var(--color-ocean)', fontSize: 11 }} unit=" mL" />
                <YAxis axisLine={false} tickLine={false} tickMargin={6} yAxisId="rh" orientation="right" stroke="var(--color-muted)" tick={{ fill: 'var(--color-muted)', fontSize: 11 }} unit="%" domain={[20, 100]} />
                <Tooltip content={<ScadaTooltip />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                <Bar yAxisId="ml" dataKey="waterRecoveredMl" name="Water Recovered" unit="mL" fill="var(--color-ocean)" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                <Line yAxisId="rh" type="monotone" dataKey="outletHumidityPct" name="Outlet RH" unit="%" stroke="var(--color-water)" strokeWidth={2} dot={false} isAnimationActive={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </ScadaPanel>

        <ScadaPanel
          title="TEG Energy Recovered (Wh) & Power (W)"
          tag="HIS-TEG"
          subtitle="Thermoelectric energy output across selected time horizon"
          domain="energy"
          status={isRunning ? 'live' : 'paused'}
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={records} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-outline)" />
                <XAxis axisLine={false} tickLine={false} tickMargin={6} dataKey="label" stroke="var(--color-muted)" tick={{ fill: 'var(--color-muted)', fontSize: 11 }} minTickGap={16} />
                <YAxis axisLine={false} tickLine={false} tickMargin={6} stroke="var(--color-energy)" tick={{ fill: 'var(--color-energy)', fontSize: 11 }} unit=" Wh" />
                <Tooltip content={<ScadaTooltip />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="recoveredEnergyWh" name="TEG Recovered Energy" unit="Wh" fill="var(--color-energy)" radius={[3, 3, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ScadaPanel>
      </div>

      {/* Historical Data Log Table */}
      <ScadaPanel
        title="Simulated Historical Performance Ledger"
        tag={`${records.length} INTERVALS`}
        subtitle="Simulated scenario estimates per interval · CSV includes theoretical facility results"
        domain="neutral"
        noPadding
      >
        <div className="max-h-72 overflow-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 border-b border-rule bg-inset text-[11px] uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-2.5">Period</th>
                <th className="px-4 py-2.5 text-right">Ambient</th>
                <th className="px-4 py-2.5 text-right">Heat Load</th>
                <th className="px-4 py-2.5 text-right">Flow</th>
                <th className="px-4 py-2.5 text-right">In/Out RH</th>
                <th className="px-4 py-2.5 text-right">SMPS</th>
                <th className="px-4 py-2.5 text-right">TEG</th>
                <th className="px-4 py-2.5 text-right">Recovered</th>
                <th className="px-4 py-2.5 text-right">Water Rec.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule tabular-readout">
              {records.map((rec) => (
                <tr key={rec.label} className="hover:bg-inset">
                  <td className="px-4 py-2 font-semibold text-brand">{rec.label}</td>
                  <td className="px-4 py-2 text-right text-ink">{rec.ambientTempC.toFixed(2)} °C</td>
                  <td className="px-4 py-2 text-right text-thermal-ink">{rec.heatLoadTempC.toFixed(2)} °C</td>
                  <td className="px-4 py-2 text-right text-water-ink">{rec.waterFlowLpm.toFixed(2)} L/min</td>
                  <td className="px-4 py-2 text-right text-water-ink">
                    {rec.inletHumidityPct.toFixed(2)}% / {rec.outletHumidityPct.toFixed(2)}%
                  </td>
                  <td className="px-4 py-2 text-right text-power-ink">{rec.smpsPowerW.toFixed(2)} W</td>
                  <td className="px-4 py-2 text-right text-energy-ink">{rec.tegPowerW.toFixed(3)} W</td>
                  <td className="px-4 py-2 text-right text-energy-ink">{rec.recoveredEnergyWh.toFixed(3)} Wh</td>
                  <td className="px-4 py-2 text-right text-water-ink">{rec.waterRecoveredMl.toFixed(2)} mL</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ScadaPanel>
    </div>
  );
};
