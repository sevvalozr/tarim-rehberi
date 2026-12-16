import React from 'react';
import { CheckCircle2, AlertTriangle, AlertOctagon, Info } from 'lucide-react';

export type RiskLevel = 'low' | 'medium' | 'high' | 'info';

interface RiskBadgeProps {
  level: RiskLevel;
  label?: string;
  size?: 'sm' | 'md';
  className?: string;
}

const RISK_STYLES: Record<
  RiskLevel,
  { defaultLabel: string; classes: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  low: {
    defaultLabel: 'Düşük Risk',
    classes:
      'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
    Icon: CheckCircle2,
  },
  medium: {
    defaultLabel: 'Orta Risk',
    classes:
      'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    Icon: AlertTriangle,
  },
  high: {
    defaultLabel: 'Yüksek Risk',
    classes:
      'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
    Icon: AlertOctagon,
  },
  info: {
    defaultLabel: 'Bilgi',
    classes:
      'bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
    Icon: Info,
  },
};

export const RiskBadge: React.FC<RiskBadgeProps> = ({
  level,
  label,
  size = 'md',
  className = '',
}) => {
  const config = RISK_STYLES[level];
  const Icon = config.Icon;
  const sizeClass = size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${sizeClass} ${config.classes} ${className}`}
    >
      <Icon className={size === 'sm' ? 'h-3.5 w-3.5 shrink-0' : 'h-4 w-4 shrink-0'} />
      <span>{label ?? config.defaultLabel}</span>
    </span>
  );
};
