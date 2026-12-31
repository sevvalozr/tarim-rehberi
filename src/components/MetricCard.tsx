import React from 'react';
import { RiskBadge, type RiskLevel } from './RiskBadge';

interface MetricCardProps {
  title: string;
  value: string | number;
  unit?: string;
  subtitle?: string;
  icon: React.ReactNode;
  riskLevel?: RiskLevel;
  riskLabel?: string;
  loading?: boolean;
  className?: string;
  action?: { label: string; onClick: () => void };
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  unit,
  subtitle,
  icon,
  riskLevel,
  riskLabel,
  loading = false,
  className = '',
  action,
}) => {
  if (loading) {
    return (
      <div
        aria-busy="true"
        className={`animate-pulse rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900 ${className}`}
      >
        <div className="flex items-center justify-between">
          <div className="h-4 w-28 rounded bg-stone-200 dark:bg-stone-800" />
          <div className="h-10 w-10 rounded-xl bg-stone-200 dark:bg-stone-800" />
        </div>
        <div className="mt-4 h-8 w-24 rounded bg-stone-200 dark:bg-stone-800" />
        <div className="mt-3 h-4 w-36 rounded bg-stone-200 dark:bg-stone-800" />
      </div>
    );
  }

  return (
    <article
      className={`rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md dark:border-stone-800 dark:bg-stone-900 ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-stone-600 dark:text-stone-400">{title}</p>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold leading-tight tracking-tight text-stone-900 dark:text-stone-50">
              {value}
            </span>
            {unit && (
              <span className="text-sm font-medium text-stone-500 dark:text-stone-400">
                {unit}
              </span>
            )}
          </div>
        </div>
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-agro-700 text-white dark:bg-agro-800 dark:text-agro-100">
          {icon}
        </div>
      </div>

      {(subtitle || riskLevel) && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          {subtitle && (
            <p className="text-xs text-stone-500 dark:text-stone-400">{subtitle}</p>
          )}
          {riskLevel && <RiskBadge level={riskLevel} label={riskLabel} size="sm" />}
        </div>
      )}
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="mt-3 min-h-[44px] w-full rounded-xl bg-agro-700 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-agro-800"
        >
          {action.label}
        </button>
      )}
    </article>
  );
};
