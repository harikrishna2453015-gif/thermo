import React from 'react';
import { ChartTimeRange } from '../../types/scada';

interface TimeRangeSelectorProps {
  value: ChartTimeRange;
  onChange: (range: ChartTimeRange) => void;
}

const RANGES: Array<{ id: ChartTimeRange; label: string }> = [
  { id: '1M', label: '1M' },
  { id: '5M', label: '5M' },
  { id: '15M', label: '15M' },
  { id: '1H', label: '1H' },
];

export const TimeRangeSelector: React.FC<TimeRangeSelectorProps> = ({ value, onChange }) => {
  return (
    <div role="group" aria-label="Chart time range" className="inline-flex items-center rounded-lg bg-inset p-1">
      {RANGES.map((r) => (
        <button
          key={r.id}
          type="button"
          aria-pressed={r.id === value}
          onClick={() => onChange(r.id)}
          className={`tabular-readout rounded-md px-2 py-1 text-xs font-semibold transition ${
            value === r.id
              ? 'bg-surface text-water-ink shadow-panel'
              : 'text-muted hover:text-brand'
          }`}
        >
          {r.label}
        </button>
      ))}
    </div>
  );
};
