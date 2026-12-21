import React from 'react';
import { Droplets, FlaskConical, Gauge, Recycle, Wind } from 'lucide-react';
import {
  Area,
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
import { TankGauge } from '../components/scada/TankGauge';
import { TimeRangeSelector } from '../components/scada/TimeRangeSelector';
import { useThermoLoop } from '../context/ThermoLoopContext';
import { reading, formatFlow, selectChartData } from '../utils/units';

export const WaterRecovery: React.FC = () => {
  const {
    telemetry,
    history,
    hourlyHistory,
    chartTimeRange,
    setChartTimeRange,
    controls,
    thresholds,
    isRunning,
    units,
  } = useThermoLoop();

  const p = telemetry.proto;
  const chartData = selectChartData(history, hourlyHistory, chartTimeRange);
  const flowFmt = formatFlow(p.waterFlowLpm, units, 2);

  return (
    <div className="space-y-5">
      {/* Water Recovery & Humidity KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Water Recovered"
          value={p.waterRecoveredMl.toFixed(1)}
          unit="mL"
          tagId="WQ-201"
          domain="water"
          icon={Droplets}
          progressPct={p.waterRecoveryPct ?? undefined}
          subtitle={`Recovery Rate: +${p.waterRecoveryRateMlMin.toFixed(2)} mL/min`}
          delta={reading(p.waterRecoveryPct, 1, '% of evaporation')}
        />
        <KpiCard
          title="Total Water Circulated"
          value={p.totalWaterCirculatedL.toFixed(2)}
          unit="L"
          tagId="FQ-102"
          domain="water"
          icon={Recycle}
          subtitle={`Flow Rate: ${flowFmt.value} ${flowFmt.unit}`}
          delta="CLOSED LOOP"
        />
        <KpiCard
          title="Inlet / Outlet Humidity"
          value={`${p.inletHumidityPct.toFixed(1)}% / ${p.outletHumidityPct.toFixed(1)}%`}
          unit="RH"
          tagId="RH-201/202"
          domain="water"
          icon={Wind}
          progressPct={p.outletHumidityPct}
          subtitle={`Moisture Pickup: +${(p.outletHumidityPct - p.inletHumidityPct).toFixed(1)}% RH`}
          delta="DHT22 PAIR"
        />
        <KpiCard
          title="Twin WUE estimate"
          value={telemetry.water.wueLkWh.toFixed(3)}
          unit="L/kWh"
          tagId="AT-205"
          domain="energy"
          icon={Gauge}
          progressPct={Math.max(8, 100 - telemetry.water.wueLkWh * 120)}
          subtitle={`Estimated saving: ${telemetry.water.dailyWaterSavedKl.toFixed(1)} kL/d`}
          delta={`RO: ${controls.roSkidMode}`}
        />
      </div>

      <ScadaPanel title="Prototype water balance" tag="LT-101" domain="water"
        status={p.reservoirLevelPct <= thresholds.lowBufferTankPct ? 'warning' : isRunning ? 'live' : 'paused'}
        subtitle="Circulated water returns to the reservoir. Net consumption equals evaporation less returned condensate.">
        <div className="grid grid-cols-2 gap-4 text-sm text-muted xl:grid-cols-4">
          <div>Gross evaporation<p className="panel-title">{p.evaporatedMl.toFixed(2)} mL</p>{p.evaporationRateMlMin.toFixed(3)} mL/min</div>
          <div>Recovered / water saved<p className="panel-title">{p.waterRecoveredMl.toFixed(2)} mL</p>{p.waterRecoveryRateMlMin.toFixed(3)} mL/min</div>
          <div>Consumed / net loss<p className="panel-title">{p.netLossMl.toFixed(2)} mL</p>{p.netLossRateMlMin.toFixed(3)} mL/min</div>
          <div>Reservoir<p className="panel-title">{p.reservoirVolumeL.toFixed(4)} / {p.reservoirCapacityL} L</p>{p.reservoirLevelPct.toFixed(2)}% remaining</div>
        </div>
      </ScadaPanel>

      {/* Tank Inventory & Humidity/Recovery Chart */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <ScadaPanel
          title="Theoretical facility tank inventory"
          tag="TANKS LT-203..205"
          subtitle="Assumed steady levels with continuous makeup."
          domain="water"
          status={
            telemetry.water.bufferTankLevelPct <= thresholds.lowBufferTankPct
              ? 'warning'
              : isRunning
                ? 'live'
                : 'paused'
          }
          className="lg:col-span-5"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <TankGauge
              label="Main Reservoir"
              tag="LT-203"
              levelPct={telemetry.water.bufferTankLevelPct}
              capacityKl={120}
              lowThresholdPct={thresholds.lowBufferTankPct}
              sublabel="Primary Supply"
              colorClass="cyan"
            />
            <TankGauge
              label="Condensate Sump"
              tag="LT-204"
              levelPct={telemetry.water.condensateTankLevelPct}
              capacityKl={45}
              lowThresholdPct={20}
              sublabel="Tower Recovery"
              colorClass="cyan"
            />
            <TankGauge
              label="RO Permeate"
              tag="LT-205"
              levelPct={telemetry.water.roPermeateTankPct}
              capacityKl={80}
              lowThresholdPct={22}
              sublabel="Polished Return"
              colorClass="emerald"
            />
          </div>
        </ScadaPanel>

        <ScadaPanel
          title="Live Relative Humidity & Cumulative Water Recovery"
          tag={chartTimeRange}
          subtitle="Simulated tower humidity and cumulative condensate"
          domain="water"
          status={isRunning ? 'live' : 'paused'}
          className="lg:col-span-7"
          headerRight={<TimeRangeSelector value={chartTimeRange} onChange={setChartTimeRange} />}
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradOutRh" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-ocean)" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="var(--color-ocean)" stopOpacity={0.03} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-outline)" />
                <XAxis axisLine={false} tickLine={false} tickMargin={6} dataKey="timeLabel" stroke="var(--color-muted)" tick={{ fill: 'var(--color-muted)', fontSize: 11 }} minTickGap={22} />
                <YAxis axisLine={false} tickLine={false} tickMargin={6} yAxisId="rh" stroke="var(--color-water)" tick={{ fill: 'var(--color-water)', fontSize: 11 }} unit="%" domain={[20, 100]} />
                <YAxis axisLine={false} tickLine={false} tickMargin={6} yAxisId="ml" orientation="right" stroke="var(--color-energy)" tick={{ fill: 'var(--color-energy)', fontSize: 11 }} unit=" mL" domain={['auto', 'auto']} />
                <Tooltip content={<ScadaTooltip />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                <Area yAxisId="rh" type="monotone" dataKey="outletHumidityPct" name="Outlet Humidity" unit="% RH" stroke="var(--color-ocean)" strokeWidth={2.2} fill="url(#gradOutRh)" isAnimationActive={false} />
                <Line yAxisId="rh" type="monotone" dataKey="inletHumidityPct" name="Inlet Humidity" unit="% RH" stroke="var(--color-muted)" strokeWidth={2} dot={false} isAnimationActive={false} />
                <Line yAxisId="ml" type="monotone" dataKey="waterRecoveredMl" name="Water Recovered" unit="mL" stroke="var(--color-energy)" strokeWidth={2.2} dot={false} isAnimationActive={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </ScadaPanel>
      </div>

      {/* Water Quality & Recovery Chemistry */}
      <ScadaPanel
        title="12 MW twin · projected water treatment"
        tag="AT-204 / RO-501"
        subtitle="Estimated flows and assumed water quality for the theoretical facility."
        domain="water"
        status={
          telemetry.water.roConductivityUs >= thresholds.highRoConductivityUs
            ? 'warning'
            : isRunning
              ? 'live'
              : 'paused'
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-xl border border-outline bg-header p-3.5">
            <div className="flex items-center gap-2 text-xs text-muted">
              <FlaskConical className="h-3.5 w-3.5 text-water-ink" />
              RO Conductivity
            </div>
            <div className="tabular-readout mt-1.5 text-xl font-bold text-water-ink">
              {telemetry.water.roConductivityUs.toFixed(1)}{' '}
              <span className="text-xs font-normal text-muted">µS/cm</span>
            </div>
            <div className="mt-1 text-xs text-muted">
              Limit: &lt; {thresholds.highRoConductivityUs.toFixed(0)} µS/cm
            </div>
          </div>

          <div className="rounded-xl border border-outline bg-header p-3.5">
            <div className="text-xs text-muted">Coolant pH</div>
            <div className="tabular-readout mt-1.5 text-xl font-bold text-energy-ink">
              {telemetry.water.roPh.toFixed(2)} <span className="text-xs font-normal text-muted">pH</span>
            </div>
            <div className="mt-1 text-xs text-muted">Target Band: 6.8 – 7.6 pH</div>
          </div>

          <div className="rounded-xl border border-outline bg-header p-3.5">
            <div className="text-xs text-muted">Permeate Turbidity</div>
            <div className="tabular-readout mt-1.5 text-xl font-bold text-brand">
              {telemetry.water.turbidityNtu.toFixed(2)} <span className="text-xs font-normal text-muted">NTU</span>
            </div>
            <div className="mt-1 text-xs text-muted">UF Filter &lt; 1.0 NTU</div>
          </div>

          <div className="rounded-xl border border-outline bg-header p-3.5">
            <div className="text-xs text-muted">Twin condensate</div>
            <div className="tabular-readout mt-1.5 text-xl font-bold text-water-ink">
              {telemetry.water.condensateCaptureLpm.toFixed(2)}{' '}
              <span className="text-xs font-normal text-muted">L/min</span>
            </div>
            <div className="mt-1 text-xs text-muted">Plume &amp; Tower Mist Recovery</div>
          </div>

          <div className="rounded-xl border border-outline bg-header p-3.5">
            <div className="text-xs text-muted">Makeup water</div>
            <div className="tabular-readout mt-1.5 text-xl font-bold text-water-ink">
              {p.totalWaterCirculatedL.toFixed(2)}{' '}
              <span className="text-xs font-normal text-muted">L</span>
            </div>
            <div className="mt-1 text-xs text-muted">RO Skid Mode: {controls.roSkidMode}</div>
          </div>
        </div>
      </ScadaPanel>
    </div>
  );
};
