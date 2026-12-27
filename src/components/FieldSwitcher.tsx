import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { MAX_FIELDS, getActiveField, type FieldBook } from '@/utils/fieldBook';

interface FieldSwitcherProps {
  book: FieldBook;
  onSelect: (id: string) => void;
  onAdd: () => void;
  onRename: (id: string, name: string) => void;
  onRemove: (id: string) => void;
}

const CONTROL =
  'min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100';
const BUTTON =
  'inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-stone-300 px-3 py-2 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-100 disabled:opacity-50 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800';

export const FieldSwitcher: React.FC<FieldSwitcherProps> = ({
  book,
  onSelect,
  onAdd,
  onRename,
  onRemove,
}) => {
  const active = getActiveField(book);
  const [name, setName] = useState(active.name);

  useEffect(() => setName(active.name), [active.id, active.name]);

  const commitName = () => {
    onRename(active.id, name);
    if (!name.trim()) setName(active.name);
  };

  return (
    <section
      aria-label="Tarlalarım"
      className="mb-4 flex flex-wrap items-end gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900"
    >
      <label className="min-w-0 flex-1 basis-48 text-xs font-semibold text-stone-700 dark:text-stone-300">
        Tarlalarım ({book.items.length}/{MAX_FIELDS})
        <select
          value={active.id}
          onChange={(e) => onSelect(e.target.value)}
          className={`${CONTROL} mt-1 w-full`}
        >
          {book.items.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name} — {item.profile.city} / {item.profile.district}
            </option>
          ))}
        </select>
      </label>
      <label className="min-w-0 flex-1 basis-36 text-xs font-semibold text-stone-700 dark:text-stone-300">
        Tarla adı
        <input
          type="text"
          maxLength={40}
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={commitName}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          className={`${CONTROL} mt-1 w-full`}
        />
      </label>
      <button
        type="button"
        onClick={onAdd}
        disabled={book.items.length >= MAX_FIELDS}
        className={BUTTON}
      >
        <Plus className="h-4 w-4" />
        Yeni Tarla
      </button>
      <button
        type="button"
        onClick={() => {
          if (window.confirm(`"${active.name}" silinsin mi? Bu işlem geri alınamaz.`)) {
            onRemove(active.id);
          }
        }}
        disabled={book.items.length <= 1}
        className={BUTTON}
      >
        <Trash2 className="h-4 w-4" />
        Sil
      </button>
    </section>
  );
};
