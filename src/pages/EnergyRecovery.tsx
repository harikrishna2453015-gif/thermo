import React from 'react';
import { BatteryCharging, Flame, Gauge, Leaf, Thermometer, Zap } from 'lucide-react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { KpiCard } from '../components/scada/KpiCard';
import { ScadaPanel } from '../components/scada/ScadaPanel';
import { ScadaTooltip } from '../components/scada/ScadaTooltip';
import { TegRecoveryVisual } from '../components/scada/TegRecoveryVisual';
import { TimeRangeSelector } from '../components/scada/TimeRangeSelector';
import { useThermoLoop } from '../context/ThermoLoopContext';
import { reading, formatTemp, selectChartData } from '../utils/units';

export const EnergyRecovery: React.FC = () => {
  const {
    telemetry,
    history,
    hourlyHistory,
    chartTimeRange,
    setChartTimeRange,
    isRunning,
    units,
  } = useThermoLoop();

  const p = telemetry.proto;
  const chartData = selectChartData(history, hourlyHistory, chartTimeRange);
  const hotFmt = formatTemp(p.tegHotTempC, units);
  const coldFmt = formatTemp(p.tegColdTempC, units);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="TEG Hot / Cold Side Temp"
          value={`${hotFmt.value}° / ${coldFmt.value}°`}
          unit={units.temperature}
          tagId="TT-301/302"
          domain="thermal"
          icon={Thermometer}
          progressPct={(p.tegDeltaTC / 60) * 100}
          subtitle={`Thermal Differential ΔT: ${p.tegDeltaTC.toFixed(1)} °C`}
          delta="SEEBECK ΔT"
        />
        <KpiCard
          title="TEG Voltage & Current"
          value={`${p.tegVoltageV.toFixed(2)}V · ${p.tegCurrentA.toFixed(2)}A`}
          unit="DC"
          tagId="TEG-V/I"
          domain="energy"
          icon={Zap}
          progressPct={(p.tegVoltageV / 11) * 100}
          subtitle={`4x Bi₂Te₃ Thermoelectric Array`}
          delta={p.tegPowerW > 0 ? 'ACTIVE' : 'STANDBY'}
        />
        <KpiCard
          title="TEG Generated Power"
          value={p.tegPowerW.toFixed(2)}
          unit="W"
          tagId="TEG-P"
          domain="energy"
          icon={Flame}
          progressPct={(p.tegPowerW / 14) * 100}
          subtitle={`Seebeck Efficiency: ${reading(p.tegEfficiencyPct, 2, '%')}`}
          delta={p.tegPowerW > 0 ? 'HARVESTING' : 'STANDBY'}
        />
        <KpiCard
          title="Recovered Electrical Energy"
          value={p.recoveredEnergyWh.toFixed(3)}
          unit="Wh"
          tagId="EQ-301"
          domain="energy"
          icon={BatteryCharging}
          progressPct={Math.min(100, (p.recoveredEnergyWh / 12) * 100)}
          subtitle={`TEG thermal input: ${p.tegThermalInputW.toFixed(1)} W`}
          delta="SIMULATED DC"
        />
      </div>

      {/* Separate Dedicated TEG Waste Heat Recovery Visualization */}
      <ScadaPanel
        title="TEG Waste Heat Recovery Visualization (Seebeck Cross-Section)"
        tag="TEG-SEEBECK"
        subtitle="Hot-side thermal source, P-N semiconductor couples, cold-side sink & DC harvester"
        domain="energy"
        status={isRunning ? 'live' : 'paused'}
      >
        <TegRecoveryVisual />
      </ScadaPanel>

      {/* Energy Recovery Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <ScadaPanel
          title="TEG Power, Voltage & Cumulative Recovered Energy (Wh)"
          tag={chartTimeRange}
          subtitle="Live Seebeck electrical power (W), bus voltage (V) and cumulative Wh"
          domain="energy"
          status={isRunning ? 'live' : 'paused'}
          className="lg:col-span-7"
          headerRight={<TimeRangeSelector value={chartTimeRange} onChange={setChartTimeRange} />}
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradTegPower" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-energy)" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="var(--color-energy)" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-outline)" />
                <XAxis axisLine={false} tickLine={false} tickMargin={6} dataKey="timeLabel" stroke="var(--color-muted)" tick={{ fill: 'var(--color-muted)', fontSize: 11 }} minTickGap={22} />
                <YAxis axisLine={false} tickLine={false} tickMargin={6} yAxisId="pw" stroke="var(--color-energy)" tick={{ fill: 'var(--color-energy)', fontSize: 11 }} unit=" W/V" />
                <YAxis axisLine={false} tickLine={false} tickMargin={6} yAxisId="wh" orientation="right" stroke="var(--color-ocean)" tick={{ fill: 'var(--color-ocean)', fontSize: 11 }} unit=" Wh" domain={['auto', 'auto']} />
                <Tooltip content={<ScadaTooltip />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                <Area yAxisId="pw" type="monotone" dataKey="tegPowerW" name="TEG Power" unit="W" stroke="var(--color-energy)" strokeWidth={2.2} fill="url(#gradTegPower)" isAnimationActive={false} />
                <Line yAxisId="pw" type="monotone" dataKey="tegVoltageV" name="TEG Voltage" unit="V" stroke="var(--color-power)" strokeWidth={2} dot={false} isAnimationActive={false} />
                <Line yAxisId="wh" type="monotone" dataKey="recoveredEnergyWh" name="Recovered Energy" unit="Wh" stroke="var(--color-ocean)" strokeWidth={2} dot={false} isAnimationActive={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </ScadaPanel>

        <ScadaPanel
          title="TEG Hot-Side vs. Cold-Side Temperature Profile"
          tag={chartTimeRange}
          subtitle="Thermal gradient driving thermoelectric generation"
          domain="thermal"
          status={isRunning ? 'live' : 'paused'}
          className="lg:col-span-5"
          headerRight={<TimeRangeSelector value={chartTimeRange} onChange={setChartTimeRange} />}
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-outline)" />
                <XAxis axisLine={false} tickLine={false} tickMargin={6} dataKey="timeLabel" stroke="var(--color-muted)" tick={{ fill: 'var(--color-muted)', fontSize: 11 }} minTickGap={22} />
                <YAxis axisLine={false} tickLine={false} tickMargin={6} stroke="var(--color-muted)" tick={{ fill: 'var(--color-muted)', fontSize: 11 }} unit=" °C" domain={[20, 95]} />
                <Tooltip content={<ScadaTooltip />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="tegHotTempC" name="TEG Hot-Side" unit="°C" stroke="var(--color-thermal)" strokeWidth={2.2} dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="tegColdTempC" name="TEG Cold-Side" unit="°C" stroke="var(--color-water)" strokeWidth={2.2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ScadaPanel>
      </div>

      {/* Facility Scale Projection Strip */}
      <ScadaPanel
        title="Data Center Scale Waste-Heat Extrapolation (12 MW Twin)"
        tag="SCALE-ROI"
        subtitle="Theoretical facility estimates at current duty. Heat export and electrical recovery use separate balances."
        domain="energy"
        status={isRunning ? 'live' : 'paused'}
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-thermal/30 bg-header p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-thermal-ink">
              <Flame className="h-3.5 w-3.5" /> Cluster Heat Captured
            </div>
            <div className="tabular-readout mt-1 text-xl font-bold text-brand">
              {telemetry.energy.wasteHeatCapturedMw.toFixed(2)} MWth
            </div>
          </div>
          <div className="rounded-xl border border-energy/30 bg-header p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-energy-ink">
              <Zap className="h-3.5 w-3.5" /> ORC Electric Offset
            </div>
            <div className="tabular-readout mt-1 text-xl font-bold text-brand">
              {telemetry.energy.orcElectricOutputKw.toFixed(0)} kWe
            </div>
          </div>
          <div className="rounded-xl border border-energy/30 bg-header p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-energy-ink">
              <Gauge className="h-3.5 w-3.5" /> Heat Pump District Export
            </div>
            <div className="tabular-readout mt-1 text-xl font-bold text-brand">
              {telemetry.energy.heatPumpExportMw.toFixed(2)} MWth (COP {reading(telemetry.energy.systemCop, 2)})
            </div>
          </div>
          <div className="rounded-xl border border-water/30 bg-header p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-water-ink">
              <Leaf className="h-3.5 w-3.5" /> Estimated CO₂ avoided
            </div>
            <div className="tabular-readout mt-1 text-xl font-bold text-brand">
              {telemetry.energy.annualCo2AvoidedTons.toFixed(0)} tCO₂/yr
            </div>
          </div>
        </div>
        <p className="mt-3 text-sm text-muted">
          ORC output less compressor demand ({telemetry.energy.compressorKw.toFixed(1)} kW) = {telemetry.energy.netElectricSavingKw.toFixed(1)} kW.
          A negative value means additional electricity is needed to export heat.
          Projected daily output is {telemetry.energy.dailyElectricMwh.toFixed(2)} MWh electric and {telemetry.energy.dailyHeatMwh.toFixed(2)} MWh thermal.
        </p>
      </ScadaPanel>
    </div>
  );
};
