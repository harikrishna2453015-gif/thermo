import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Fan, Flame, Gauge, Thermometer, ThermometerSnowflake, Waves } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CoolingProcessDiagram } from '../components/scada/CoolingProcessDiagram';
import { KpiCard } from '../components/scada/KpiCard';
import { ScadaPanel } from '../components/scada/ScadaPanel';
import { ScadaTooltip } from '../components/scada/ScadaTooltip';
import { TimeRangeSelector } from '../components/scada/TimeRangeSelector';
import { useThermoLoop } from '../context/ThermoLoopContext';
import { reading, formatFlow, formatTemp, selectChartData } from '../utils/units';

export const CoolingSystem: React.FC = () => {
  const {
    telemetry,
    history,
    hourlyHistory,
    chartTimeRange,
    setChartTimeRange,
    ratings,
    isRunning,
    units,
  } = useThermoLoop();
  const navigate = useNavigate();

  const p = telemetry.proto;
  const chartData = selectChartData(history, hourlyHistory, chartTimeRange);

  const heatLoadFmt = formatTemp(p.heatLoadTempC, units);
  const inFmt = formatTemp(p.waterInletTempC, units);
  const outFmt = formatTemp(p.waterOutletTempC, units);
  const ambFmt = formatTemp(p.ambientTempC, units);
  const flowFmt = formatFlow(p.waterFlowLpm, units, 2);

  const equipmentRows = [
    {
      tag: 'PMP-101',
      name: 'Water Circulation Pump (DC)',
      active: p.actualPumpPct > 0,
      speed: p.actualPumpPct,
      detail: `${p.waterFlowLpm.toFixed(2)} L/min · ${p.waterPumpPowerW.toFixed(1)} W`,
    },
    {
      tag: 'FAN-101',
      name: 'Cooling Tower / CPU Radiator Fan',
      active: p.actualFanPct > 0,
      speed: p.actualFanPct,
      detail: `${p.cpuFanPowerW.toFixed(1)} W · Outlet RH ${p.outletHumidityPct.toFixed(1)}%`,
    },
    {
      tag: 'HTR-101',
      name: 'CPU Heat Load Block (SSR PWM)',
      active: p.heaterPowerW > 0,
      speed: p.actualHeaterDutyPct,
      detail: `${p.heaterPowerW.toFixed(1)} W · Surface ${p.heatLoadTempC.toFixed(1)} °C`,
    },
    {
      tag: 'PMP-102',
      name: 'Secondary Cluster CDU Pump Twin',
      active: telemetry.cooling.pump2Pct > 0,
      speed: telemetry.cooling.pump2Pct,
      detail: `${telemetry.cooling.pump2FlowLpm.toFixed(0)} L/min (Scaled Twin)`,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Heat Load Temperature"
          value={heatLoadFmt.value}
          unit={heatLoadFmt.unit}
          tagId="TT-102"
          domain="thermal"
          icon={Flame}
          progressPct={(p.heatLoadTempC / 95) * 100}
          subtitle={`Heater Power: ${p.heaterPowerW.toFixed(1)} W · Ambient ${ambFmt.value}${ambFmt.unit}`}
          delta="CPU BLOCK"
        />
        <KpiCard
          title="Water Inlet / Outlet Temp"
          value={`${inFmt.value}° / ${outFmt.value}°`}
          unit={units.temperature}
          tagId="TT-101/103"
          domain="water"
          icon={ThermometerSnowflake}
          progressPct={(p.waterOutletTempC / 50) * 100}
          subtitle={`Water ΔT: +${p.waterDeltaTC.toFixed(2)} °C`}
          delta="CLOSED LOOP"
        />
        <KpiCard
          title="Water Flow Rate"
          value={flowFmt.value}
          unit={flowFmt.unit}
          tagId="FT-101"
          domain="water"
          icon={Waves}
          progressPct={(p.waterFlowLpm / ratings.maxFlowLpm) * 100}
          subtitle={`Mass flow: ${p.waterMassFlowKgS.toFixed(5)} kg/s`}
          delta="HALL SENSOR"
        />
        <KpiCard
          title="Heat Removed by Water"
          value={p.heatRemovedByWaterW.toFixed(1)}
          unit="W"
          tagId="QT-101"
          domain="thermal"
          icon={Gauge}
          progressPct={(p.heatRemovedByWaterW / ratings.heaterW) * 100}
          subtitle={`Cooling Power: ${p.totalCoolingPowerW.toFixed(1)} W (Fan+Pump)`}
          delta={`Cooling ratio ${reading(p.coolingPerformanceRatio, 2, '×')}`}
        />
      </div>

      {/* Animated Cooling Process SVG Diagram */}
      <ScadaPanel
        title="Animated Water Cooling Loop Diagram"
        tag="COOLING-PID"
        subtitle="Water Reservoir → Pump → Flow Sensor → CPU Heat Load → Cooling Tower → Return Path"
        domain="water"
        status={isRunning ? 'live' : 'paused'}
        headerRight={
          <button
            onClick={() => navigate('/equipment-control')}
            className="flex items-center gap-1 rounded border border-water/40 bg-water-soft px-2.5 py-1 text-xs font-semibold text-water-ink hover:bg-water-soft"
          >
            Adjust Pump / Fan <ArrowRight className="h-3.5 w-3.5" />
          </button>
        }
      >
        <CoolingProcessDiagram />
      </ScadaPanel>

      {/* Live Temperature & Flow Charts */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <ScadaPanel
          title="Live Cooling Temperatures (Heat Load, Inlet, Outlet & Ambient)"
          tag={chartTimeRange}
          subtitle="Real-time thermal response across prototype coolant loop (°C)"
          domain="thermal"
          status={isRunning ? 'live' : 'paused'}
          className="xl:col-span-7"
          headerRight={<TimeRangeSelector value={chartTimeRange} onChange={setChartTimeRange} />}
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="coolHeatLoad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-rust)" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="var(--color-rust)" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="coolInlet" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-water)" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="var(--color-water)" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-outline)" />
                <XAxis axisLine={false} tickLine={false} tickMargin={6} dataKey="timeLabel" stroke="var(--color-muted)" tick={{ fill: 'var(--color-muted)', fontSize: 11 }} minTickGap={22} />
                <YAxis axisLine={false} tickLine={false} tickMargin={6} stroke="var(--color-muted)" tick={{ fill: 'var(--color-muted)', fontSize: 11 }} unit=" °C" domain={[15, 95]} />
                <Tooltip content={<ScadaTooltip />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                <Area type="monotone" dataKey="heatLoadTempC" name="Heat Load" unit="°C" stroke="var(--color-thermal)" strokeWidth={2.2} fill="url(#coolHeatLoad)" isAnimationActive={false} />
                <Line type="monotone" dataKey="waterOutletTempC" name="Water Outlet" unit="°C" stroke="var(--color-power)" strokeWidth={2} dot={false} isAnimationActive={false} />
                <Area type="monotone" dataKey="waterInletTempC" name="Water Inlet" unit="°C" stroke="var(--color-water)" strokeWidth={2} fill="url(#coolInlet)" isAnimationActive={false} />
                <Line type="monotone" dataKey="ambientTempC" name="Ambient" unit="°C" stroke="var(--color-muted)" strokeWidth={1.6} dot={false} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ScadaPanel>

        <ScadaPanel
          title="Water Flow Rate & Heat Removed by Water"
          tag={chartTimeRange}
          subtitle="Instantaneous coolant flow (L/min) vs thermal power extracted (W)"
          domain="water"
          status={isRunning ? 'live' : 'paused'}
          className="xl:col-span-5"
          headerRight={<TimeRangeSelector value={chartTimeRange} onChange={setChartTimeRange} />}
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-outline)" />
                <XAxis axisLine={false} tickLine={false} tickMargin={6} dataKey="timeLabel" stroke="var(--color-muted)" tick={{ fill: 'var(--color-muted)', fontSize: 11 }} minTickGap={22} />
                <YAxis axisLine={false} tickLine={false} tickMargin={6} yAxisId="flow" stroke="var(--color-water)" tick={{ fill: 'var(--color-water)', fontSize: 11 }} unit=" L/min" domain={[0, 2.2]} />
                <YAxis axisLine={false} tickLine={false} tickMargin={6} yAxisId="watts" orientation="right" stroke="var(--color-thermal)" tick={{ fill: 'var(--color-thermal)', fontSize: 11 }} unit=" W" />
                <Tooltip content={<ScadaTooltip />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                <Line yAxisId="flow" type="monotone" dataKey="waterFlowLpm" name="Water Flow" unit="L/min" stroke="var(--color-water)" strokeWidth={2.2} dot={false} isAnimationActive={false} />
                <Line yAxisId="watts" type="monotone" dataKey="heatRemovedByWaterW" name="Heat Removed" unit="W" stroke="var(--color-thermal)" strokeWidth={2} dot={false} isAnimationActive={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </ScadaPanel>
      </div>

      {/* Equipment Drive Status */}
      <ScadaPanel
        title="Active Cooling Actuators & Drive Telemetry"
        tag="PUMP / FAN / HEATER"
        domain="water"
        status={isRunning ? 'live' : 'paused'}
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {equipmentRows.map((eq) => (
            <div key={eq.tag} className="rounded-xl border border-outline bg-header p-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {eq.tag.startsWith('HTR') ? (
                    <Thermometer className="h-4 w-4 text-thermal-ink" />
                  ) : (
                    <Fan className={`h-4 w-4 ${eq.active ? 'text-water-ink' : 'text-muted'}`} />
                  )}
                  <span className="tabular-readout rounded border border-outline bg-header px-1.5 py-0.5 text-[11px] font-bold text-water-ink">
                    {eq.tag}
                  </span>
                  <span className="text-xs font-semibold text-brand">{eq.name}</span>
                </div>
                <span
                  className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                    eq.active ? 'bg-energy-soft text-energy-ink' : 'bg-inset text-muted'
                  }`}
                >
                  {eq.active ? 'ACTIVE' : 'OFF'}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between text-xs">
                <span className="text-muted">Duty / Drive Output</span>
                <span className="tabular-readout font-bold text-brand">
                  {eq.active ? `${eq.speed.toFixed(0)}%` : '0%'} · <span className="text-water-ink">{eq.detail}</span>
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-inset">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    eq.tag.startsWith('HTR')
                      ? 'bg-thermal'
                      : 'bg-water'
                  }`}
                  style={{ width: `${eq.active ? eq.speed : 0}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </ScadaPanel>
    </div>
  );
};
