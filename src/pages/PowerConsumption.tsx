import React from 'react';
import { Cpu, Fan, Gauge, Waves, Zap } from 'lucide-react';
import {
  Area,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ElectricalArchDiagram } from '../components/scada/ElectricalArchDiagram';
import { KpiCard } from '../components/scada/KpiCard';
import { ScadaPanel } from '../components/scada/ScadaPanel';
import { ScadaTooltip } from '../components/scada/ScadaTooltip';
import { TimeRangeSelector } from '../components/scada/TimeRangeSelector';
import { useThermoLoop } from '../context/ThermoLoopContext';
import { ratio } from '../simulation/engineering';
import { reading, selectChartData } from '../utils/units';

export const PowerConsumption: React.FC = () => {
  const {
    telemetry,
    history,
    hourlyHistory,
    chartTimeRange,
    setChartTimeRange,
    ratings,
    isRunning,
  } = useThermoLoop();

  const p = telemetry.proto;
  const chartData = selectChartData(history, hourlyHistory, chartTimeRange);

  const breakdownData = [
    {
      name: 'Heater / CPU Heat Load',
      value: p.heaterPowerW,
      color: 'var(--color-thermal)',
    },
    {
      name: 'Water Circulation Pump',
      value: p.waterPumpPowerW,
      color: 'var(--color-water)',
    },
    {
      name: 'CPU / Tower Cooling Fan',
      value: p.cpuFanPowerW,
      color: 'var(--color-ocean)',
    },
  ];

  const totalDcW = p.smpsPowerW;

  return (
    <div className="space-y-5">
      {/* Electrical & Cooling Power KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <KpiCard
          title="SMPS Voltage & Current"
          value={`${p.smpsVoltageV.toFixed(2)}V · ${p.smpsCurrentA.toFixed(2)}A`}
          unit={`${p.smpsPowerW.toFixed(1)}W`}
          tagId="VI-401"
          domain="power"
          icon={Zap}
          progressPct={(p.smpsPowerW / (ratings.busV * ratings.maxBusA)) * 100}
          subtitle={`Simulated ${ratings.busV} V DC rail`}
          delta="DC BUS"
        />
        <KpiCard
          title="Heater Power"
          value={p.heaterPowerW.toFixed(1)}
          unit="W"
          tagId="KW-401"
          domain="thermal"
          icon={Cpu}
          progressPct={(p.heaterPowerW / ratings.heaterW) * 100}
          subtitle={`Duty: ${p.actualHeaterDutyPct.toFixed(0)}%`}
          delta="CPU LOAD"
        />
        <KpiCard
          title="CPU Fan Power"
          value={p.cpuFanPowerW.toFixed(2)}
          unit="W"
          tagId="KW-402"
          domain="water"
          icon={Fan}
          progressPct={(p.cpuFanPowerW / ratings.fanW) * 100}
          subtitle={`PWM: ${p.actualFanPct.toFixed(0)}%`}
          delta="DC FAN"
        />
        <KpiCard
          title="Water Pump Power"
          value={p.waterPumpPowerW.toFixed(2)}
          unit="W"
          tagId="KW-403"
          domain="water"
          icon={Waves}
          progressPct={(p.waterPumpPowerW / ratings.pumpW) * 100}
          subtitle={`Flow: ${p.waterFlowLpm.toFixed(2)} L/min`}
          delta="DC PUMP"
        />
        <KpiCard
          title="Total Cooling Power"
          value={p.totalCoolingPowerW.toFixed(2)}
          unit="W"
          tagId="KW-404"
          domain="power"
          icon={Gauge}
          progressPct={(p.totalCoolingPowerW / (ratings.fanW + ratings.pumpW)) * 100}
          subtitle={`TEG generation: ${p.tegPowerW.toFixed(2)} W`}
          delta={`Twin PUE estimate ${telemetry.power.pue.toFixed(3)}`}
        />
      </div>

      {/* Interactive Electrical Architecture Diagram */}
      <ScadaPanel
        title="Interactive Electrical, Sensor & Telemetry Architecture Diagram"
        tag="ELEC-ARCH"
        subtitle="230V AC → SMPS → Loads · Laptop USB → ESP32 → Sensors → USB Serial → Dashboard"
        domain="power"
        status={isRunning ? 'live' : 'paused'}
      >
        <ElectricalArchDiagram />
      </ScadaPanel>

      {/* Power Distribution Donut & Live Power Consumption Trend */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <ScadaPanel
          title="SMPS DC Load Breakdown"
          tag="DC-MIX"
          subtitle="Heater, pump and fan draw. Actual electricity savings and AC input are N/A."
          domain="power"
          status={isRunning ? 'live' : 'paused'}
          className="lg:col-span-5"
        >
          <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <div className="h-56 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={breakdownData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={78}
                    paddingAngle={3}
                    isAnimationActive={false}
                  >
                    {breakdownData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} stroke="var(--color-surface)" strokeWidth={2} />
                    ))}
                  </Pie>
                  <Tooltip content={<ScadaTooltip unitSuffix=" W" />} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-2.5">
              {breakdownData.map((item) => {
                const share = ratio(item.value * 100, totalDcW);
                return (
                  <div key={item.name} className="rounded-lg border border-rule bg-header p-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 text-ink">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        {item.name}
                      </span>
                    </div>
                    <div className="mt-1 flex items-baseline justify-between tabular-readout">
                      <span className="text-sm font-bold text-brand">{item.value.toFixed(1)} W</span>
                      <span className="text-xs text-muted">{reading(share, 1, '%')}</span>
                    </div>
                  </div>
                );
              })}

              <div className="rounded-lg border border-energy/35 bg-energy-soft p-2.5">
                <div className="text-[11px] font-semibold text-energy-ink">
                  TEG generated · potential offset
                </div>
                <div className="tabular-readout mt-0.5 text-sm font-bold text-energy-ink">
                  {p.recoveredEnergyWh.toFixed(3)} Wh generated · {p.smpsEnergyWh.toFixed(3)} Wh drawn
                </div>
              </div>
            </div>
          </div>
        </ScadaPanel>

        <ScadaPanel
          title="Live Power Consumption Telemetry"
          tag={chartTimeRange}
          subtitle="SMPS Total, Heater, Water Pump, CPU Fan & Total Cooling Power (W)"
          domain="power"
          status={isRunning ? 'live' : 'paused'}
          className="lg:col-span-7"
          headerRight={<TimeRangeSelector value={chartTimeRange} onChange={setChartTimeRange} />}
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradTotalSmps" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-power)" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="var(--color-power)" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-outline)" />
                <XAxis axisLine={false} tickLine={false} tickMargin={6} dataKey="timeLabel" stroke="var(--color-muted)" tick={{ fill: 'var(--color-muted)', fontSize: 11 }} minTickGap={22} />
                <YAxis axisLine={false} tickLine={false} tickMargin={6} yAxisId="main" stroke="var(--color-power)" tick={{ fill: 'var(--color-power)', fontSize: 11 }} unit=" W" />
                <YAxis axisLine={false} tickLine={false} tickMargin={6} yAxisId="aux" orientation="right" stroke="var(--color-water)" tick={{ fill: 'var(--color-water)', fontSize: 11 }} unit=" W" />
                <Tooltip content={<ScadaTooltip />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                <Area yAxisId="main" type="monotone" dataKey="smpsPowerW" name="SMPS Bus" unit="W" stroke="var(--color-power)" strokeWidth={2.2} fill="url(#gradTotalSmps)" isAnimationActive={false} />
                <Line yAxisId="main" type="monotone" dataKey="heaterPowerW" name="Heater Load" unit="W" stroke="var(--color-thermal)" strokeWidth={2} dot={false} isAnimationActive={false} />
                <Line yAxisId="aux" type="monotone" dataKey="totalCoolingPowerW" name="Total Cooling" unit="W" stroke="var(--color-water)" strokeWidth={2.2} dot={false} isAnimationActive={false} />
                <Line yAxisId="aux" type="monotone" dataKey="waterPumpPowerW" name="Water Pump" unit="W" stroke="var(--color-ocean)" strokeDasharray="4 2" strokeWidth={1.7} dot={false} isAnimationActive={false} />
                <Line yAxisId="aux" type="monotone" dataKey="cpuFanPowerW" name="CPU Fan" unit="W" stroke="var(--color-energy)" strokeWidth={1.7} dot={false} isAnimationActive={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </ScadaPanel>
      </div>
    </div>
  );
};
