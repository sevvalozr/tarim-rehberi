import React, { useState } from 'react';

const MAX_AMOUNT = 1_000_000;

interface AmountInputProps {
  value: number;
  step: number;
  onChange: (value: number) => void;
}

/** Yazım sürerken ("42." veya boş) metni korur; yalnızca geçerli sayıları iletir. */
export const AmountInput: React.FC<AmountInputProps> = ({ value, step, onChange }) => {
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <input
      type="number"
      inputMode="decimal"
      min={0}
      step={step}
      value={draft ?? value}
      onChange={(e) => {
        const text = e.target.value;
        setDraft(text);
        const parsed = Number(text);
        if (text !== '' && Number.isFinite(parsed)) {
          onChange(Math.min(MAX_AMOUNT, Math.max(0, parsed)));
        }
      }}
      onBlur={() => setDraft(null)}
      className="mt-1 min-h-[44px] w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-sm font-medium text-stone-900 focus:border-agro-600 focus:bg-white focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
    />
  );
};
