import React, { useMemo, useState } from 'react';
import { Activity, ArrowDownRight, ArrowUpRight, Cpu, Minus, Radio, Search, Timer } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ScadaPanel } from '../components/scada/ScadaPanel';
import { ScadaTooltip } from '../components/scada/ScadaTooltip';
import { TimeRangeSelector } from '../components/scada/TimeRangeSelector';
import { useThermoLoop } from '../context/ThermoLoopContext';
import { DomainCategory, SensorTag } from '../types/scada';
import {
  formatFlow,
  formatPowerFromKw,
  formatPowerFromMw,
  formatRuntime,
  formatTemp,
  reading, selectChartData,
} from '../utils/units';

const CATEGORY_BADGE: Record<DomainCategory, string> = {
  water: 'border-water/35 bg-water-soft text-water-ink',
  thermal: 'border-thermal/35 bg-thermal-soft text-thermal-ink',
  energy: 'border-energy/35 bg-energy-soft text-energy-ink',
  power: 'border-power/35 bg-power-soft text-power-ink',
};

const CATEGORY_HEX: Record<DomainCategory, string> = {
  water: 'var(--color-ocean)',
  thermal: 'var(--color-thermal)',
  energy: 'var(--color-energy)',
  power: 'var(--color-power)',
};

export const LiveMonitoring: React.FC = () => {
  const {
    telemetry,
    history,
    hourlyHistory,
    chartTimeRange,
    setChartTimeRange,
    isRunning,
    units,
    pollIntervalMs,
  } = useThermoLoop();
  const [filterCat, setFilterCat] = useState<'all' | DomainCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTagId, setSelectedTagId] = useState<string>('TT-102');

  const formatTagDisplay = (tag: SensorTag): { value: string; unit: string } => {
    switch (tag.rawMetricType) {
      case 'temp':
        return formatTemp(tag.value, units, 1);
      case 'flow':
        return formatFlow(tag.value, units, 2);
      case 'power_mw': {
        const f = formatPowerFromMw(tag.value, units, 2);
        return {
          value: f.value,
          unit: tag.unit.includes('th') ? `${f.unit}th` : f.unit,
        };
      }
      case 'power_kw': {
        const f = formatPowerFromKw(tag.value, units);
        return {
          value: f.value,
          unit: tag.unit.includes('e') ? `${f.unit}e` : f.unit,
        };
      }
      case 'power_w':
        return { value: tag.value.toFixed(1), unit: 'W' };
      case 'voltage':
        return { value: tag.value.toFixed(2), unit: 'V' };
      case 'current':
        return { value: tag.value.toFixed(3), unit: 'A' };
      case 'volume_l':
        return { value: tag.value.toFixed(2), unit: 'L' };
      case 'volume_ml':
        return { value: tag.value.toFixed(1), unit: 'mL' };
      case 'energy_wh':
        return { value: tag.value.toFixed(3), unit: 'Wh' };
      case 'ratio':
        return { value: tag.value.toFixed(3), unit: tag.unit };
      case 'pressure':
        return { value: tag.value.toFixed(2), unit: tag.unit };
      default:
        return { value: tag.value.toFixed(1), unit: tag.unit };
    }
  };

  const filteredTags = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return telemetry.tags.filter((t) => {
      if (filterCat !== 'all' && t.category !== filterCat) return false;
      if (!q) return true;
      return (
        t.tagId.toLowerCase().includes(q) ||
        t.name.toLowerCase().includes(q) ||
        t.subsystem.toLowerCase().includes(q)
      );
    });
  }, [telemetry.tags, filterCat, searchQuery]);

  const selectedTag =
    telemetry.tags.find((t) => t.tagId === selectedTagId) ?? telemetry.tags[0];

  const seriesSource = useMemo(
    () => selectChartData(history, hourlyHistory, chartTimeRange),
    [history, hourlyHistory, chartTimeRange]
  );

  const inspectorSeries = useMemo(() => {
    return seriesSource.map((pt) => ({
      timeLabel: pt.timeLabel,
      value: pt.tagValues[selectedTag.tagId] ?? null,
    }));
  }, [seriesSource, selectedTag.tagId]);

  const stats = useMemo(() => {
    const vals = inspectorSeries.map((p) => p.value).filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
    if (vals.length === 0) return { min: null, max: null, avg: null };
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    return { min, max, avg };
  }, [inspectorSeries]);

  const normalCount = telemetry.tags.filter((t) => t.status === 'normal').length;
  const warnCount = telemetry.tags.filter((t) => t.status === 'warning').length;
  const critCount = telemetry.tags.filter((t) => t.status === 'critical').length;
  const p = telemetry.proto;

  return (
    <div className="space-y-5">
      {/* ESP32 USB Serial Stream Banner */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex items-center justify-between rounded-xl border border-water/35 bg-surface px-4 py-3">
          <div>
            <div className="text-xs font-semibold tracking-wide text-water-ink">
              ESP32 USB · N/A
            </div>
            <div className="tabular-readout mt-0.5 text-sm font-bold text-brand">
              Target {p.usbSerialBaud} baud · {isRunning ? 'STREAMING' : 'PAUSED'}
            </div>
          </div>
          <Radio className={`h-5 w-5 ${isRunning ? 'text-energy-ink' : 'text-power-ink'}`} />
        </div>
        <div className="flex items-center justify-between panel px-4 py-3">
          <div>
            <div className="text-xs font-semibold tracking-wide text-muted">
              System Runtime
            </div>
            <div className="tabular-readout mt-0.5 text-sm font-bold text-water-ink">
              {formatRuntime(p.runtimeSeconds)}
            </div>
          </div>
          <Timer className="h-5 w-5 text-water-ink" />
        </div>
        <div className="flex items-center justify-between panel px-4 py-3">
          <div>
            <div className="text-xs font-semibold tracking-wide text-muted">
              Active channels
            </div>
            <div className="tabular-readout mt-0.5 text-sm font-bold text-energy-ink">
              {telemetry.tags.length} Tags @ {1000 / pollIntervalMs} Hz
            </div>
          </div>
          <Activity className="h-5 w-5 text-energy-ink" />
        </div>
        <div className="flex items-center justify-between panel px-4 py-3">
          <div>
            <div className="text-xs font-semibold tracking-wide text-muted">
              Recovered Energy / Water
            </div>
            <div className="tabular-readout mt-0.5 text-sm font-bold text-brand">
              {p.recoveredEnergyWh.toFixed(3)} Wh · {p.waterRecoveredMl.toFixed(1)} mL
            </div>
          </div>
          <Cpu className="h-5 w-5 text-thermal-ink" />
        </div>
      </div>

      {/* Top Filter & Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 panel p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'water', 'thermal', 'energy', 'power'] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setFilterCat(cat)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold uppercase tracking-wider transition ${filterCat === cat
                  ? 'border-water bg-water-soft text-water-ink'
                  : 'border-outline bg-header text-muted hover:border-steel hover:text-brand'
                }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs tabular-readout">
            <span className="rounded border border-energy/35 bg-energy-soft px-2 py-1 text-energy-ink">
              OK: {normalCount}
            </span>
            <span className="rounded border border-power/35 bg-power-soft px-2 py-1 text-power-ink">
              WARN: {warnCount}
            </span>
            <span className="rounded border border-critical/35 bg-critical-soft px-2 py-1 text-critical-ink">
              CRIT: {critCount}
            </span>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Filter by tag ID or sensor"
              placeholder="Filter tag ID or sensor..."
              className="w-56 rounded-lg border border-outline bg-header py-1.5 pl-8 pr-3 text-xs text-brand placeholder-muted focus:border-water "
            />
          </div>
        </div>
      </div>

      {/* Selected Tag Waveform Inspector + AI Pod Matrix */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <ScadaPanel
          title={`Live Tag Waveform Inspector — ${selectedTag.name}`}
          tag={`${selectedTag.tagId} · ${chartTimeRange}`}
          subtitle={`${selectedTag.subsystem} · Native units · Select a sensor row to inspect`}
          domain={selectedTag.category}
          status={isRunning ? (selectedTag.status === 'normal' ? 'live' : selectedTag.status) : 'paused'}
          className="lg:col-span-7"
          headerRight={
            <div className="flex flex-wrap items-center gap-2">
              <TimeRangeSelector value={chartTimeRange} onChange={setChartTimeRange} />
              <span className="tabular-readout rounded border border-outline bg-header px-2.5 py-1 text-sm font-bold text-brand">
                {selectedTag.value.toFixed(selectedTag.rawMetricType === 'ratio' || selectedTag.rawMetricType === 'energy_wh' ? 3 : 2)}{' '}
                {selectedTag.unit}
              </span>
            </div>
          }
        >
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={inspectorSeries} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="inspectorGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={CATEGORY_HEX[selectedTag.category]} stopOpacity={0.18} />
                    <stop offset="95%" stopColor={CATEGORY_HEX[selectedTag.category]} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-outline)" />
                <XAxis axisLine={false} tickLine={false} tickMargin={6} dataKey="timeLabel" stroke="var(--color-muted)" tick={{ fill: 'var(--color-muted)', fontSize: 11 }} minTickGap={22} />
                <YAxis axisLine={false} tickLine={false} tickMargin={6} stroke="var(--color-muted)" tick={{ fill: 'var(--color-muted)', fontSize: 11 }} domain={['auto', 'auto']} />
                <Tooltip content={<ScadaTooltip unitSuffix={` ${selectedTag.unit}`} />} />
                <ReferenceLine
                  y={reading(selectedTag.highLimit, 2)}
                  stroke="var(--color-critical)"
                  strokeDasharray="4 4"
                  label={{ value: `HI ${reading(selectedTag.highLimit, 2)}`, fill: 'var(--color-critical)', fontSize: 11, position: 'insideTopRight' }}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  name={selectedTag.tagId}
                  unit={selectedTag.unit}
                  stroke={CATEGORY_HEX[selectedTag.category]}
                  strokeWidth={2.2}
                  fill="url(#inspectorGrad)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-rule pt-3 text-center text-xs sm:grid-cols-4">
            <div className="rounded-lg bg-header p-2">
              <div className="text-xs text-muted">WINDOW MIN</div>
              <div className="tabular-readout mt-0.5 font-bold text-brand">
                {reading(stats.min, 2)} {selectedTag.unit}
              </div>
            </div>
            <div className="rounded-lg bg-header p-2">
              <div className="text-xs text-muted">WINDOW AVG</div>
              <div className="tabular-readout mt-0.5 font-bold text-water-ink">
                {reading(stats.avg, 2)} {selectedTag.unit}
              </div>
            </div>
            <div className="rounded-lg bg-header p-2">
              <div className="text-xs text-muted">WINDOW MAX</div>
              <div className="tabular-readout mt-0.5 font-bold text-thermal-ink">
                {reading(stats.max, 2)} {selectedTag.unit}
              </div>
            </div>
            <div className="rounded-lg bg-header p-2">
              <div className="text-xs text-muted">HIGH LIMIT</div>
              <div className="tabular-readout mt-0.5 font-bold text-critical-ink">
                {reading(selectedTag.highLimit, 2)} {selectedTag.unit}
              </div>
            </div>
          </div>
        </ScadaPanel>

        {/* Pod-Level Real-Time Telemetry Matrix */}
        <ScadaPanel
          title="Scaled Data Center Pod Matrix"
          tag="A1–A4"
          subtitle="Independent 12 MW theoretical facility projection"
          domain="thermal"
          status={isRunning ? 'live' : 'paused'}
          className="lg:col-span-5"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1 2xl:grid-cols-2">
            {telemetry.pods.map((pod) => (
              <div
                key={pod.id}
                className="rounded-xl border border-outline bg-header p-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Cpu className="h-3.5 w-3.5 text-thermal-ink" />
                    <span className="tabular-readout text-xs font-bold text-brand">
                      {pod.id}
                    </span>
                  </div>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[11px] font-bold uppercase ${pod.status === 'warning'
                        ? 'bg-critical-soft text-critical-ink'
                        : pod.status === 'elevated'
                          ? 'bg-power-soft text-power-ink'
                          : 'bg-energy-soft text-energy-ink'
                      }`}
                  >
                    {pod.status}
                  </span>
                </div>
                <div className="mt-1 truncate text-xs text-muted">{pod.workloadType}</div>

                <div className="mt-2.5 grid grid-cols-2 gap-y-1.5 text-[11px]">
                  <span className="text-muted">IT Load</span>
                  <span className="tabular-readout text-right font-bold text-power-ink">
                    {formatPowerFromMw(pod.itLoadMw, units).value} {units.power}
                  </span>
                  <span className="text-muted">Sup / Ret</span>
                  <span className="tabular-readout text-right font-semibold text-thermal-ink">
                    {formatTemp(pod.supplyTempC, units).value}° / {formatTemp(pod.returnTempC, units).value}{units.temperature}
                  </span>
                  <span className="text-muted">DLC Flow</span>
                  <span className="tabular-readout text-right font-semibold text-water-ink">
                    {formatFlow(pod.flowLpm, units, 0).value} {units.flow}
                  </span>
                  <span className="text-muted">Pressure</span>
                  <span className="tabular-readout text-right font-semibold text-brand">
                    {pod.pressureBar.toFixed(2)} bar
                  </span>
                </div>
              </div>
            ))}
          </div>
        </ScadaPanel>
      </div>

      {/* High-Density SCADA Sensor Tag Table */}
      <ScadaPanel
        title="ESP32 & SCADA Telemetry Tag Register"
        tag={`${filteredTags.length} TAGS`}
        subtitle="Simulated ESP32 Serial + Plant Twin Channels — Select any row to inspect waveform"
        domain="neutral"
        status={isRunning ? 'live' : 'paused'}
        noPadding
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-rule bg-inset text-[11px] uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-3">Tag ID</th>
                <th className="px-4 py-3">Instrument Description</th>
                <th className="px-4 py-3">Subsystem</th>
                <th className="px-4 py-3">Domain</th>
                <th className="px-4 py-3 text-right">Live Value</th>
                <th className="px-4 py-3 text-right">Normal Range (native units)</th>
                <th className="px-4 py-3 text-right">High Limit</th>
                <th className="px-4 py-3 text-center">Trend</th>
                <th className="px-4 py-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {filteredTags.map((tag) => {
                const disp = formatTagDisplay(tag);
                const isSelected = tag.tagId === selectedTag.tagId;
                return (
                  <tr
                    key={tag.tagId}
                    tabIndex={0}
                    aria-selected={isSelected}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        setSelectedTagId(tag.tagId);
                      }
                    }}
                    onClick={() => setSelectedTagId(tag.tagId)}
                    className={`cursor-pointer transition ${isSelected ? 'bg-water-soft' : 'hover:bg-inset'
                      }`}
                  >
                    <td className="px-4 py-2.5">
                      <span className="tabular-readout flex items-center gap-1.5 font-bold text-brand">
                        <Activity className="h-3 w-3 text-water-ink" />
                        {tag.tagId}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-medium text-brand">{tag.name}</td>
                    <td className="px-4 py-2.5 text-muted">{tag.subsystem}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[11px] font-bold uppercase ${CATEGORY_BADGE[tag.category]}`}
                      >
                        {tag.category}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <span className="tabular-readout font-bold text-brand">{disp.value}</span>{' '}
                      <span className="text-xs text-muted">{disp.unit}</span>
                    </td>
                    <td className="tabular-readout px-4 py-2.5 text-right text-muted">
                      {reading(tag.minNormal, 2)}–{reading(tag.maxNormal, 2)} {tag.unit}
                    </td>
                    <td className="tabular-readout px-4 py-2.5 text-right text-muted">
                      {reading(tag.highLimit, 2)} {tag.unit}
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      {tag.trend === 'up' ? (
                        <ArrowUpRight className="mx-auto h-3.5 w-3.5 text-thermal-ink" />
                      ) : tag.trend === 'down' ? (
                        <ArrowDownRight className="mx-auto h-3.5 w-3.5 text-water-ink" />
                      ) : (
                        <Minus className="mx-auto h-3.5 w-3.5 text-muted" />
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      <span
                        className={`rounded px-2 py-0.5 text-[11px] font-bold uppercase ${tag.status === 'critical'
                            ? 'bg-critical-soft text-critical-ink'
                            : tag.status === 'warning'
                              ? 'bg-power-soft text-power-ink'
                              : 'bg-energy-soft text-energy-ink'
                          }`}
                      >
                        {tag.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </ScadaPanel>
    </div>
  );
};
