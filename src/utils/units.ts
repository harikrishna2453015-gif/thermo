import { ChartTimeRange, TelemetryPoint, UnitPreferences } from '../types/scada';

export function reading(value: number | null | undefined, decimals = 1, suffix = ''): string {
  return typeof value === 'number' && Number.isFinite(value) ? value.toFixed(decimals) + suffix : 'N/A';
}

export function formatTemp(tempC: number, units: UnitPreferences, decimals = 1): { value: string; unit: string } {
  if (!Number.isFinite(tempC)) return { value: 'N/A', unit: '' };
  if (units.temperature === 'F') {
    const f = tempC * (9 / 5) + 32;
    return { value: f.toFixed(decimals), unit: '°F' };
  }
  return { value: tempC.toFixed(decimals), unit: '°C' };
}

export function formatFlow(lpm: number, units: UnitPreferences, decimals = 2): { value: string; unit: string } {
  if (!Number.isFinite(lpm)) return { value: 'N/A', unit: '' };
  if (units.flow === 'GPM') {
    const gpm = lpm / 3.785411784;
    return { value: gpm.toFixed(decimals), unit: 'GPM' };
  }
  return { value: lpm.toFixed(decimals), unit: 'L/min' };
}

export function formatPowerFromMw(mw: number, units: UnitPreferences, decimals = 2): { value: string; unit: string } {
  if (units.power === 'kW') {
    return { value: (mw * 1000).toFixed(0), unit: 'kW' };
  }
  return { value: mw.toFixed(decimals), unit: 'MW' };
}

export function formatPowerFromKw(kw: number, units: UnitPreferences): { value: string; unit: string } {
  if (units.power === 'MW') {
    return { value: (kw / 1000).toFixed(2), unit: 'MW' };
  }
  return { value: kw.toFixed(0), unit: 'kW' };
}

export function formatTimestamp(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function formatTimeShort(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function formatTimeMinute(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatRuntime(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = Math.floor(totalSeconds % 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
}

export function selectChartData(
  liveHistory: TelemetryPoint[],
  hourlyHistory: TelemetryPoint[],
  range: ChartTimeRange
): TelemetryPoint[] {
  const durationMs = { '1M': 60000, '5M': 300000, '15M': 900000, '1H': 3600000 }[range];
  const latest = liveHistory.at(-1);
  if (!latest) return [];
  const source = durationMs > 300000 ? hourlyHistory : liveHistory;
  const points = source.filter((pt) => pt.timestamp > latest.timestamp - durationMs && pt.timestamp < latest.timestamp);
  const stride = Math.max(1, Math.ceil(points.length / 60));
  return [...points.filter((_, i) => i % stride === 0), latest];
}
