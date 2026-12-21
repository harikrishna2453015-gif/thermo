import React from 'react';
import { Power } from 'lucide-react';
import { DomainCategory } from '../../types/scada';

interface ControlFaceplateProps {
  tagId: string;
  title: string;
  subtitle: string;
  domain: DomainCategory;
  active?: boolean;
  onToggleActive?: () => void;
  sliderLabel?: string;
  sliderValue?: number;
  sliderMin?: number;
  sliderMax?: number;
  sliderUnit?: string;
  onSliderChange?: (val: number) => void;
  readoutPrimary: string;
  readoutSecondary?: string;
  disabled?: boolean;
  faulted?: boolean;
  children?: React.ReactNode;
}

const DOMAIN_COLORS: Record<DomainCategory, { border: string; accent: string; pill: string; range: string }> = {
  water: {
    border: 'border-water/35',
    accent: 'text-water-ink',
    pill: 'bg-water-soft text-water-ink border-water/35',
    range: 'accent-water',
  },
  thermal: {
    border: 'border-thermal/35',
    accent: 'text-thermal-ink',
    pill: 'bg-thermal-soft text-thermal-ink border-thermal/35',
    range: 'accent-thermal',
  },
  energy: {
    border: 'border-energy/35',
    accent: 'text-energy-ink',
    pill: 'bg-energy-soft text-energy-ink border-energy/35',
    range: 'accent-energy',
  },
  power: {
    border: 'border-power/35',
    accent: 'text-power-ink',
    pill: 'bg-power-soft text-power-ink border-power/35',
    range: 'accent-power',
  },
};

export const ControlFaceplate: React.FC<ControlFaceplateProps> = ({
  tagId,
  title,
  subtitle,
  domain,
  active,
  onToggleActive,
  sliderLabel,
  sliderValue,
  sliderMin = 0,
  sliderMax = 100,
  sliderUnit = '%',
  onSliderChange,
  readoutPrimary,
  readoutSecondary,
  disabled = false,
  faulted = false,
  children,
}) => {
  const c = DOMAIN_COLORS[domain];

  return (
    <div
      className={`flex flex-col justify-between rounded-xl border p-4 shadow-panel transition ${
        faulted ? 'border-critical/60 bg-critical-soft' : `${c.border} bg-surface`
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`tabular-readout rounded border px-1.5 py-0.5 text-[11px] font-bold ${c.pill}`}>
                {tagId}
              </span>
              {faulted && (
                <span className="rounded border border-critical/40 bg-critical-soft px-1.5 py-0.5 text-[11px] font-bold text-critical-ink">
                  FAULT
                </span>
              )}
            </div>
            <h3 className="mt-1.5 text-sm font-semibold text-brand">{title}</h3>
            <p className="text-xs text-muted">{subtitle}</p>
          </div>

          {onToggleActive && active !== undefined && (
            <button
              aria-label={title}
              aria-pressed={active}
              onClick={onToggleActive}
              disabled={disabled}
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                disabled
                  ? 'cursor-not-allowed border-outline bg-header text-muted'
                  : active
                    ? 'border-energy/50 bg-energy-soft text-energy-ink hover:bg-energy/20'
                    : 'border-steel bg-inset text-ink hover:border-steel'
              }`}
            >
              <Power className="h-3.5 w-3.5" />
              {active ? 'ON' : 'OFF'}
            </button>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-baseline justify-between gap-1 rounded-lg border border-rule bg-header px-3 py-2">
          <span className={`tabular-readout text-base font-bold ${faulted ? 'text-critical-ink' : c.accent}`}>
            {readoutPrimary}
          </span>
          {readoutSecondary && (
            <span className="tabular-readout text-xs text-muted">{readoutSecondary}</span>
          )}
        </div>
      </div>

      {sliderLabel && sliderValue !== undefined && onSliderChange && (
        <div className="mt-3 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted">{sliderLabel}</span>
            <span className="tabular-readout font-bold text-brand">
              {sliderValue} {sliderUnit}
            </span>
          </div>
          <input
            type="range"
            aria-label={sliderLabel}
            min={sliderMin}
            max={sliderMax}
            value={sliderValue}
            disabled={disabled || active === false}
            onChange={(e) => onSliderChange(Number(e.target.value))}
            className={`w-full cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 ${c.range}`}
          />
          <div className="flex justify-between text-xs text-muted tabular-readout">
            <span>{sliderMin}{sliderUnit}</span>
            <span>{Math.round((sliderMin + sliderMax) / 2)}{sliderUnit}</span>
            <span>{sliderMax}{sliderUnit}</span>
          </div>
        </div>
      )}

      {children && <div className="mt-3">{children}</div>}
    </div>
  );
};
