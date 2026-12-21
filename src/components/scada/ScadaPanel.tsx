import React from 'react';
import { DomainCategory } from '../../types/scada';

interface ScadaPanelProps {
  title: string;
  tag?: string;
  subtitle?: string;
  domain?: DomainCategory | 'neutral' | 'critical';
  status?: 'live' | 'warning' | 'critical' | 'paused';
  headerRight?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  noPadding?: boolean;
}

const STATUS = {
  live: 'bg-energy',
  warning: 'bg-thermal',
  critical: 'bg-critical',
  paused: 'bg-axis',
};

export const ScadaPanel: React.FC<ScadaPanelProps> = ({
  title, tag, subtitle, domain = 'neutral', status, headerRight, children, className = '', noPadding,
}) => (
  <section data-domain={domain} className={`panel flex flex-col ${className}`}>
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-rule px-4 py-4 sm:px-5">
      <div className="min-w-0 flex-1 basis-52">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="panel-title">{title}</h2>
          {status && <span title={status === 'live' ? 'Simulated data' : status} className={`size-2 rounded-full ${STATUS[status]}`}>
            <span className="sr-only">{status}</span>
          </span>}
          {tag && !headerRight && (
            <span className="rounded-md bg-(--tint) px-2 py-1 text-[11px] font-semibold text-(--deep)">{tag}</span>
          )}
        </div>
        {subtitle && <p className="mt-1 text-xs leading-5 text-muted">{subtitle}</p>}
      </div>
      {headerRight && <div className="max-w-full">{headerRight}</div>}
    </header>
    <div className={noPadding ? 'min-w-0 flex-1 overflow-hidden rounded-b-[inherit]' : 'min-w-0 flex-1 p-4 sm:p-5'}>{children}</div>
  </section>
);
