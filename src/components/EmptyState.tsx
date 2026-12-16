import React from 'react';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  badgeText?: string;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  badgeText,
  className = '',
}) => {
  return (
    <section
      className={`flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white/80 px-6 py-12 text-center dark:border-stone-700 dark:bg-stone-900/60 ${className}`}
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-agro-50 text-agro-700 dark:bg-agro-900/40 dark:text-agro-400">
        {icon}
      </div>
      {badgeText && (
        <span className="mt-4 rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-stone-600 dark:bg-stone-800 dark:text-stone-300">
          {badgeText}
        </span>
      )}
      <h3 className="mt-4 text-lg font-semibold text-stone-900 dark:text-stone-100">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-stone-600 dark:text-stone-400">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-agro-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-agro-700 active:bg-agro-800"
        >
          {actionLabel}
        </button>
      )}
    </section>
  );
};
