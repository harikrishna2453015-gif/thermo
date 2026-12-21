import React from 'react';

interface TankGaugeProps {
  label: string;
  tag: string;
  levelPct: number;
  capacityKl: number;
  lowThresholdPct?: number;
  sublabel?: string;
  colorClass?: 'cyan' | 'emerald' | 'orange';
}

export const TankGauge: React.FC<TankGaugeProps> = ({
  label,
  tag,
  levelPct,
  capacityKl,
  lowThresholdPct = 25,
  sublabel,
  colorClass = 'cyan',
}) => {
  const clamped = Math.max(0, Math.min(100, levelPct));
  const isLow = clamped <= lowThresholdPct;
  const volumeKl = ((clamped / 100) * capacityKl).toFixed(1);

  const liquidStyle = isLow
    ? 'bg-critical/20 border-t-critical'
    : colorClass === 'emerald'
      ? 'bg-energy/25 border-t-energy'
      : colorClass === 'orange'
        ? 'bg-thermal/25 border-t-thermal'
        : 'bg-water/25 border-t-water';

  return (
    <div className="flex flex-col items-center rounded-xl border border-outline bg-header p-2.5">
      <div className="mb-2 flex w-full flex-wrap items-center justify-between gap-2">
        <span className="tabular-readout rounded border border-outline bg-header px-1.5 py-0.5 text-[11px] font-semibold text-water-ink">
          {tag}
        </span>
        <span
          className={`tabular-readout text-[11px] font-bold ${
            isLow ? 'text-critical-ink' : 'text-ink'
          }`}
        >
          {volumeKl} / {capacityKl} kL
        </span>
      </div>

      {/* Industrial Cylindrical Vessel */}
      <div className="relative my-1 h-40 w-full max-w-32 overflow-hidden rounded-xl border-2 border-steel bg-header shadow-inner">
        {/* Scale tick marks */}
        <div className="pointer-events-none absolute inset-y-2 left-1.5 z-20 flex flex-col justify-between">
          {[100, 75, 50, 25, 0].map((mark) => (
            <div key={mark} className="flex items-center gap-1">
              <span className="h-px w-2 bg-axis" />
              <span className="tabular-readout text-xs text-muted">{mark}</span>
            </div>
          ))}
        </div>

        {/* Low alarm marker */}
        <div
          className="pointer-events-none absolute inset-x-0 z-20 border-t border-dashed border-critical/70"
          style={{ bottom: `${lowThresholdPct}%` }}
        />

        {/* Animated Liquid Fill */}
        <div
          className={`absolute inset-x-0 bottom-0 border-t-2 transition-all duration-700 ${liquidStyle}`}
          style={{ height: `${clamped}%` }}
        />

        {/* Center readout */}
        <div className="relative z-30 flex h-full w-full flex-col items-center justify-center">
          <span className="tabular-readout rounded bg-surface ml-4 px-1.5 py-0.5 text-sm font-bold text-brand backdrop-blur-xs">
            {clamped.toFixed(1)}%
          </span>
        </div>
      </div>

      <div className="mt-2 text-center">
        <div className="text-xs font-semibold text-brand">{label}</div>
        {sublabel && <div className="text-xs text-muted">{sublabel}</div>}
      </div>
    </div>
  );
};
