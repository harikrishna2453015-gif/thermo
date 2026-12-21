import React from 'react';
import { LucideIcon } from 'lucide-react';
import { DomainCategory } from '../../types/scada';

interface KpiCardProps {
  title: string;
  value: string;
  unit: string;
  subtitle?: string;
  tagId: string;
  domain: DomainCategory | 'critical';
  icon: LucideIcon;
  delta?: string;
  trend?: number[];
  progressPct?: number;
  statusText?: string;
  onClick?: () => void;
}

function Sparkline({ values }: { values: number[] }) {
  const id = React.useId();
  const min = Math.min(...values);
  const span = Math.max(...values) - min;
  const points = values.map((v, i) => ({
    x: i * 96 / (values.length - 1),
    y: span ? 36 - 30 * (v - min) / span : 21,
  }));
  const last = points[points.length - 1];
  const line = points.map(({ x, y }, i) => `${i ? 'L' : 'M'}${x},${y}`).join(' ');
  return (
    <svg className="metric-trend text-(--tone)" viewBox="0 0 100 44" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".2" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L96 44 H0 Z`} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <circle cx={last.x} cy={last.y} r="3" fill="currentColor" />
    </svg>
  );
}

export const KpiCard: React.FC<KpiCardProps> = ({
  title, value, unit, subtitle, tagId, domain, icon: Icon, delta, progressPct, statusText, onClick, trend,
}) => {
  const Card = onClick ? 'button' : 'article';
  return (
    <Card onClick={onClick} title={tagId} className="metric panel" data-domain={domain}>
      <span className="flex w-full items-center gap-2.5 text-sm font-semibold text-ink">
        <span className="metric-symbol"><Icon size={19} strokeWidth={1.9} /></span>
        <span>{title}</span>
      </span>
      <span className="flex w-full flex-1 items-center justify-between gap-1">
        <span className="flex flex-wrap items-baseline gap-x-1.5">
          <span className={`metric-value text-brand ${value.length > 8 ? 'compound' : ''}`}>{value}</span>
          <span className="text-sm font-medium text-muted">{unit}</span>
        </span>
        {trend && trend.length > 1 && <Sparkline values={trend} />}
      </span>
      {!trend && progressPct !== undefined && (
        <span className="h-1 w-full overflow-hidden rounded-full bg-inset">
          <span className="block h-full rounded-full bg-(--tone) transition-[width] duration-500"
            style={{ width: `${Math.max(0, Math.min(100, progressPct))}%` }} />
        </span>
      )}
      <span className="flex w-full flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs text-muted">
        {subtitle}
        {!trend && (
          <span className="flex w-full flex-wrap items-center justify-between gap-1 pt-1 text-[11px]">
            <span>{tagId}</span>
            {(delta || statusText) && <span className="font-semibold text-(--deep)">{delta ?? statusText}</span>}
          </span>
        )}
      </span>
    </Card>
  );
};
