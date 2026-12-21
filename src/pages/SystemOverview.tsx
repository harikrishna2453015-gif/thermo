import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  BatteryCharging,
  ArrowUpRight,
  CircuitBoard,
  Cpu,
  Droplets,
  Fan,
  Flame,
  Gauge,
  Thermometer,
  PlugZap,
  Waves,
  Wind,
  Zap,
} from 'lucide-react';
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
import { CoolingLoop } from '../components/scada/CoolingLoop';
import { ScadaFlowDiagram } from '../components/scada/ScadaFlowDiagram';
import { CoolingProcessDiagram } from '../components/scada/CoolingProcessDiagram';
import { ElectricalArchDiagram } from '../components/scada/ElectricalArchDiagram';
import { KpiCard } from '../components/scada/KpiCard';
import { ScadaPanel } from '../components/scada/ScadaPanel';
import { ScadaTooltip } from '../components/scada/ScadaTooltip';
import { TegRecoveryVisual } from '../components/scada/TegRecoveryVisual';
import { TimeRangeSelector } from '../components/scada/TimeRangeSelector';
import { useThermoLoop } from '../context/ThermoLoopContext';
import { reading, formatFlow, formatTemp, selectChartData } from '../utils/units';

export const SystemOverview: React.FC = () => {
  const {
    telemetry,
    history,
    hourlyHistory,
    chartTimeRange,
    setChartTimeRange,
    ratings,
    faults,
    scenario,
    isRunning,
    units,
    alarms,
  } = useThermoLoop();
  const navigate = useNavigate();

  const p = telemetry.proto;
  const chartData = selectChartData(history, hourlyHistory, chartTimeRange);
  const activeAlarms = alarms.filter((a) => a.active);
  const pumpFault = scenario === 'pump-fault' || faults.cduPump2Fault;

  const heatLoadFmt = formatTemp(p.heatLoadTempC, units);
  const waterInFmt = formatTemp(p.waterInletTempC, units);
  const waterOutFmt = formatTemp(p.waterOutletTempC, units);
  const ambientFmt = formatTemp(p.ambientTempC, units);
  const tegHotFmt = formatTemp(p.tegHotTempC, units);
  const tegColdFmt = formatTemp(p.tegColdTempC, units);
  const flowFmt = formatFlow(p.waterFlowLpm, units, 2);

  const recent = history.slice(-48);
  const equipment = [
    { label: 'Water pump', icon: Waves, active: p.actualPumpPct > 0, detail: `${p.actualPumpPct.toFixed(0)}%`, fault: pumpFault },
    { label: 'Cooling fan', icon: Fan, active: p.actualFanPct > 0, detail: `${p.actualFanPct.toFixed(0)}%` },
    { label: 'Heat load', icon: Cpu, active: p.heaterPowerW > 0, detail: `${p.heaterPowerW.toFixed(1)} W` },
    { label: 'TEG array', icon: BatteryCharging, active: p.tegPowerW > 0, detail: `${p.tegPowerW.toFixed(2)} W` },
    { label: 'DC supply', icon: PlugZap, active: p.smpsOnline, detail: `${p.smpsVoltageV.toFixed(1)} V` },
    { label: 'Virtual ESP32', icon: CircuitBoard, active: isRunning, detail: `USB N/A` },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Water recovered"
          value={p.waterRecoveredMl.toFixed(1)}
          unit="mL"
          tagId="WQ-201"
          domain="water"
          icon={Droplets}
          trend={recent.map((point) => point.waterRecoveredMl)}
          subtitle={`${p.waterRecoveryRateMlMin.toFixed(2)} mL/min recovered`}
          onClick={() => navigate('/water-recovery')}
        />
        <KpiCard
          title="Heat load temperature"
          value={heatLoadFmt.value}
          unit={heatLoadFmt.unit}
          tagId="TT-102"
          domain="thermal"
          icon={Flame}
          trend={recent.map((point) => point.heatLoadTempC)}
          subtitle={`${p.heatRemovedByWaterW.toFixed(1)} W removed by water`}
          onClick={() => navigate('/cooling-system')}
        />
        <KpiCard
          title="TEG power"
          value={p.tegPowerW.toFixed(2)}
          unit="W"
          tagId="TEG-P"
          domain="energy"
          icon={BatteryCharging}
          trend={recent.map((point) => point.tegPowerW)}
          subtitle={`${p.recoveredEnergyWh.toFixed(3)} Wh generated`}
          onClick={() => navigate('/energy-recovery')}
        />
        <KpiCard
          title="Cooling power"
          value={p.totalCoolingPowerW.toFixed(1)}
          unit="W"
          tagId="KW-404"
          domain="power"
          icon={Gauge}
          trend={recent.map((point) => point.totalCoolingPowerW)}
          subtitle={`Fan and pump combined`}
          onClick={() => navigate('/power-consumption')}
        />
      </div>

      {activeAlarms.length > 0 && (
        <button onClick={() => navigate('/alerts-safety')}
          className="flex w-full items-center justify-between rounded-lg border border-critical/30 bg-critical-soft px-4 py-3 text-sm font-semibold text-critical-ink">
          {activeAlarms.length} active simulation alert{activeAlarms.length === 1 ? '' : 's'} · Review alarms
          <ArrowUpRight size={17} />
        </button>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(292px,29%)]">
        <CoolingLoop />
        <section className="panel flex flex-col">
          <div className="flex items-center justify-between border-b border-rule px-5 py-4">
            <h2 className="panel-title">Equipment status</h2>
            <button className="flex items-center gap-1 text-[13px] font-semibold text-water-ink hover:underline"
              onClick={() => navigate('/equipment-control')}>Controls <ArrowUpRight size={15} /></button>
          </div>
          <ul className="grid flex-1 divide-y divide-rule px-5 py-1">
            {equipment.map(({ label, icon: Icon, active, detail, fault }) => (
              <li key={label} className="flex min-h-11 items-center justify-between gap-2 py-2 text-[13px]">
                <span className="flex items-center gap-2.5 font-medium text-ink">
                  <Icon className="text-muted" size={17} />{label}
                </span>
                <span className={`flex items-center gap-2 font-semibold ${fault ? 'text-critical' : active ? 'text-ink' : 'text-muted'}`}>
                  {fault ? 'Degraded' : active ? detail : isRunning ? 'Off' : 'Paused'}
                  <span className={`size-2 rounded-full ${fault ? 'bg-critical' : active ? 'bg-energy' : 'bg-axis'}`} />
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <ScadaPanel
          title="Temperature trends"
          domain="thermal"
          status={isRunning ? 'live' : 'paused'}
          headerRight={<TimeRangeSelector value={chartTimeRange} onChange={setChartTimeRange} />}
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-outline)" />
                <XAxis axisLine={false} tickLine={false} tickMargin={6} dataKey="timeLabel" stroke="var(--color-muted)" tick={{ fill: 'var(--color-muted)', fontSize: 11 }} minTickGap={22} />
                <YAxis axisLine={false} tickLine={false} tickMargin={6} stroke="var(--color-muted)" tick={{ fill: 'var(--color-muted)', fontSize: 11 }} unit=" °C" domain={[15, 95]} />
                <Tooltip content={<ScadaTooltip />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="heatLoadTempC" name="Heat Load" unit="°C" stroke="var(--color-thermal)" strokeWidth={2.2} dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="tegHotTempC" name="TEG Hot" unit="°C" stroke="var(--color-rust)" strokeDasharray="4 2" strokeWidth={1.8} dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="waterOutletTempC" name="Water Outlet" unit="°C" stroke="var(--color-power)" strokeWidth={2} dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="waterInletTempC" name="Water Inlet" unit="°C" stroke="var(--color-water)" strokeWidth={2} dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="ambientTempC" name="Ambient" unit="°C" stroke="var(--color-muted)" strokeWidth={1.6} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ScadaPanel>

        <ScadaPanel
          title="Consumption and TEG output"
          domain="energy"
          status={isRunning ? 'live' : 'paused'}
          headerRight={<TimeRangeSelector value={chartTimeRange} onChange={setChartTimeRange} />}
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradSmps" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-power)" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="var(--color-power)" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-outline)" />
                <XAxis axisLine={false} tickLine={false} tickMargin={6} dataKey="timeLabel" stroke="var(--color-muted)" tick={{ fill: 'var(--color-muted)', fontSize: 11 }} minTickGap={22} />
                <YAxis axisLine={false} tickLine={false} tickMargin={6} yAxisId="load" stroke="var(--color-power)" tick={{ fill: 'var(--color-power)', fontSize: 11 }} unit=" W" />
                <YAxis axisLine={false} tickLine={false} tickMargin={6} yAxisId="teg" orientation="right" stroke="var(--color-energy)" tick={{ fill: 'var(--color-energy)', fontSize: 11 }} unit=" W" />
                <Tooltip content={<ScadaTooltip />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                <Area yAxisId="load" type="monotone" dataKey="smpsPowerW" name="SMPS Total" unit="W" stroke="var(--color-power)" strokeWidth={2} fill="url(#gradSmps)" isAnimationActive={false} />
                <Line yAxisId="load" type="monotone" dataKey="heaterPowerW" name="Heater" unit="W" stroke="var(--color-thermal)" strokeWidth={2} dot={false} isAnimationActive={false} />
                <Line yAxisId="load" type="monotone" dataKey="totalCoolingPowerW" name="Total Cooling" unit="W" stroke="var(--color-water)" strokeWidth={2} dot={false} isAnimationActive={false} />
                <Line yAxisId="teg" type="monotone" dataKey="tegPowerW" name="TEG Generated" unit="W" stroke="var(--color-energy)" strokeWidth={2.4} dot={false} isAnimationActive={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </ScadaPanel>
      </div>

      <ScadaPanel title="Industrial digital twin" domain="energy" tag="12 MW simulation"
        subtitle="Facility-scale projection of AI workloads, cooling, water reclamation and heat reuse."
        status={isRunning ? 'live' : 'paused'}>
        <ScadaFlowDiagram />
      </ScadaPanel>

      <h2 className="text-xl font-semibold tracking-tight">Prototype measurements</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Water Inlet / Outlet Temp"
          value={`${waterInFmt.value}° / ${waterOutFmt.value}°`}
          unit={units.temperature}
          tagId="TT-101/103"
          domain="water"
          icon={Thermometer}
          progressPct={(p.waterOutletTempC / 50) * 100}
          subtitle={`Water ΔT: +${p.waterDeltaTC.toFixed(2)} °C across block`}
          delta="CALORIMETRY"
          onClick={() => navigate('/cooling-system')}
        />
        <KpiCard
          title="Ambient Temperature"
          value={ambientFmt.value}
          unit={ambientFmt.unit}
          tagId="TT-001"
          domain="thermal"
          icon={Gauge}
          progressPct={(p.ambientTempC / 45) * 100}
          subtitle={`Tower inlet air`}
          delta="ROOM SENSOR"
        />
        <KpiCard
          title="Heat Removed by Water"
          value={p.heatRemovedByWaterW.toFixed(1)}
          unit="W"
          tagId="QT-101"
          domain="thermal"
          icon={Activity}
          progressPct={(p.heatRemovedByWaterW / ratings.heaterW) * 100}
          subtitle={`Q = ṁ·cp·ΔT (${p.waterFlowLpm.toFixed(2)} L/min)`}
          delta={`Cooling ratio ${reading(p.coolingPerformanceRatio, 2, '×')}`}
          onClick={() => navigate('/cooling-system')}
        />
        <KpiCard
          title="Water Flow Rate"
          value={flowFmt.value}
          unit={flowFmt.unit}
          tagId="FT-101"
          domain="water"
          icon={Waves}
          progressPct={(p.waterFlowLpm / ratings.maxFlowLpm) * 100}
          subtitle={`Pump PWM: ${p.actualPumpPct.toFixed(0)}%`}
          delta={p.waterFlowLpm < 0.55 ? 'LOW FLOW' : 'STEADY'}
          onClick={() => navigate('/cooling-system')}
        />
        <KpiCard
          title="Total Water Circulated"
          value={p.totalWaterCirculatedL.toFixed(2)}
          unit="L"
          tagId="FQ-102"
          domain="water"
          icon={Droplets}
          subtitle={`Calculated from simulated flow`}
          delta="CUMULATIVE"
          onClick={() => navigate('/water-recovery')}
        />
        <KpiCard
          title="Inlet / Outlet Humidity"
          value={`${p.inletHumidityPct.toFixed(1)}% / ${p.outletHumidityPct.toFixed(1)}%`}
          unit="RH"
          tagId="RH-201/202"
          domain="water"
          icon={Wind}
          progressPct={p.outletHumidityPct}
          subtitle={`ΔRH Pickup: +${(p.outletHumidityPct - p.inletHumidityPct).toFixed(1)}%`}
          delta="DHT22 PAIR"
          onClick={() => navigate('/water-recovery')}
        />
        <KpiCard
          title="SMPS Voltage & Current"
          value={`${p.smpsVoltageV.toFixed(2)}V · ${p.smpsCurrentA.toFixed(2)}A`}
          unit={`${p.smpsPowerW.toFixed(1)}W`}
          tagId="VI-401"
          domain="power"
          icon={Zap}
          progressPct={(p.smpsPowerW / (ratings.busV * ratings.maxBusA)) * 100}
          subtitle={`Simulated ${ratings.busV} V DC rail`}
          delta={p.smpsOnline ? 'SIMULATED' : 'OFF'}
          onClick={() => navigate('/power-consumption')}
        />
        <KpiCard
          title="Heater Power (CPU Load)"
          value={p.heaterPowerW.toFixed(1)}
          unit="W"
          tagId="KW-401"
          domain="power"
          icon={Cpu}
          progressPct={(p.heaterPowerW / ratings.heaterW) * 100}
          subtitle={`SSR Duty: ${p.actualHeaterDutyPct.toFixed(0)}%`}
          delta={p.heaterPowerW > 0 ? 'ACTIVE' : 'OFF'}
          onClick={() => navigate('/equipment-control')}
        />
        <KpiCard
          title="CPU Fan / Water Pump Power"
          value={`${p.cpuFanPowerW.toFixed(1)}W / ${p.waterPumpPowerW.toFixed(1)}W`}
          unit="W"
          tagId="KW-402/403"
          domain="power"
          icon={Fan}
          progressPct={(p.totalCoolingPowerW / (ratings.fanW + ratings.pumpW)) * 100}
          subtitle={`Fan (${p.actualFanPct.toFixed(0)}%) + Pump (${p.actualPumpPct.toFixed(0)}%)`}
          delta="AUX DRIVES"
          onClick={() => navigate('/power-consumption')}
        />
        <KpiCard
          title="TEG Hot / Cold Side Temp"
          value={`${tegHotFmt.value}° / ${tegColdFmt.value}°`}
          unit={units.temperature}
          tagId="TT-301/302"
          domain="thermal"
          icon={Thermometer}
          progressPct={(p.tegDeltaTC / 60) * 100}
          subtitle={`Seebeck Gradient ΔT: ${p.tegDeltaTC.toFixed(1)} °C`}
          delta="TEG THERMAL"
          onClick={() => navigate('/energy-recovery')}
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
          delta={p.tegPowerW > 0 ? 'HARVESTING' : 'STANDBY'}
          onClick={() => navigate('/energy-recovery')}
        />
        <KpiCard
          title="Recovered Electrical Energy"
          value={p.recoveredEnergyWh.toFixed(3)}
          unit="Wh"
          tagId="EQ-301"
          domain="energy"
          icon={BatteryCharging}
          progressPct={Math.min(100, (p.recoveredEnergyWh / 12) * 100)}
          subtitle={`Theoretical twin PUE: ${telemetry.power.pue.toFixed(3)}`}
          delta="WH ACCUMULATED"
          onClick={() => navigate('/energy-recovery')}
        />
      </div>

      <ScadaPanel
        title="Cooling process schematic"
        tag="COOLING-PID"
        subtitle="Blue flow lines indicate cold supply & return water; orange flow lines indicate hot thermal loop"
        domain="water"
        status={isRunning ? 'live' : 'paused'}
      >
        <CoolingProcessDiagram />
      </ScadaPanel>

      <ScadaPanel
        title="Thermoelectric waste heat recovery"
        tag="TEG-SEEBECK"
        subtitle="Direct thermoelectric energy harvesting across hot-side heat block and cold-side return"
        domain="energy"
        status={isRunning ? 'live' : 'paused'}
      >
        <TegRecoveryVisual />
      </ScadaPanel>

      <ScadaPanel
        title="Electrical and sensor architecture"
        tag="ELEC-ARCH"
        subtitle="Separated Power Rails (230V AC → SMPS → Loads), Sensor Data Buses & ESP32 USB Serial Stream"
        domain="power"
        status={isRunning ? 'live' : 'paused'}
      >
        <ElectricalArchDiagram />
      </ScadaPanel>
    </div>
  );
};
