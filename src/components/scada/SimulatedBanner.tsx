import React from 'react';
import { FlaskConical } from 'lucide-react';

interface SimulatedBannerProps {
  title?: string;
  description: string;
  rightSlot?: React.ReactNode;
}

export const SimulatedBanner: React.FC<SimulatedBannerProps> = ({
  title = 'Simulation controls',
  description,
  rightSlot,
}) => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-water/25 bg-water-soft px-5 py-4 text-brand">
      <div className="flex flex-1 basis-80 items-start gap-3">
        <div className="mt-0.5 rounded-lg bg-surface p-2 text-water-ink">
          <FlaskConical className="h-4 w-4" />
        </div>
        <div>
          <div className="text-base font-semibold text-brand">{title}</div>
          <p className="mt-0.5 text-sm text-ink">{description}</p>
        </div>
      </div>
      {rightSlot && <div className="flex items-center gap-2">{rightSlot}</div>}
    </div>
  );
};
