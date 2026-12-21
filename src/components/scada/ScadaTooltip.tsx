import React from 'react';

interface TooltipPayloadItem {
  name?: string;
  value?: number | string;
  color?: string;
  unit?: string;
}

interface ScadaTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
  unitSuffix?: string;
}

export const ScadaTooltip: React.FC<ScadaTooltipProps> = ({
  active,
  payload,
  label,
  unitSuffix = '',
}) => {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-lg border border-outline bg-surface px-3 py-2 text-xs shadow-popover">
      {label && <div className="tabular-readout mb-1.5 border-b border-rule pb-1 text-[11px] font-semibold text-ink">
        {label}
      </div>}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={`${entry.name}-${idx}`} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-ink">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color ?? 'var(--color-ocean)' }}
              />
              {entry.name}
            </span>
            <span className="tabular-readout font-semibold text-brand">
              {typeof entry.value === 'number' ? entry.value.toLocaleString(undefined, { maximumFractionDigits: 3 }) : entry.value}
              {entry.unit ? ` ${entry.unit}` : unitSuffix}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
