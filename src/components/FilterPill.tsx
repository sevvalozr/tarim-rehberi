import React from 'react';

interface FilterPillProps {
  label: string;
  active: boolean;
  onClick: () => void;
  count?: number;
  icon?: React.ReactNode;
}

export const FilterPill: React.FC<FilterPillProps> = ({
  label,
  active,
  onClick,
  count,
  icon,
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
        active
          ? 'border-wheat-400 bg-wheat-400 text-agro-950 shadow-sm'
          : 'border-stone-200 bg-white text-stone-700 hover:border-agro-500 hover:text-agro-700 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300 dark:hover:border-agro-500 dark:hover:text-agro-400'
      }`}
    >
      {icon}
      <span>{label}</span>
      {typeof count === 'number' && (
        <span
          className={`rounded-full px-2 py-0.5 text-xs ${
            active
              ? 'bg-agro-950/15 text-agro-950'
              : 'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300'
          }`}
        >
          {count}
        </span>
      )}
    </button>
  );
};
