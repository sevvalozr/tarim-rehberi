import type { FieldProfile } from '@/types/field';
import { sanitizeText, validateFieldProfile } from './validation';

export const MAX_FIELDS = 20;
const MAX_NAME_LENGTH = 40;

/** Tarlada şu an ekili olan ürün */
export interface Planting {
  cropId: string;
  /** YYYY-AA-GG */
  sowingDate: string;
}

export interface SavedField {
  id: string;
  name: string;
  profile: FieldProfile;
  planting?: Planting;
}

/** Kullanıcının tarlaları; `items` hiçbir zaman boş değildir. */
export interface FieldBook {
  activeId: string;
  items: SavedField[];
}

function newId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

function cleanName(name: unknown, fallback: string): string {
  const cleaned = typeof name === 'string' ? sanitizeText(name).slice(0, MAX_NAME_LENGTH) : '';
  return cleaned || fallback;
}

export function createBook(profile: FieldProfile): FieldBook {
  const id = newId();
  return { activeId: id, items: [{ id, name: 'Tarla 1', profile }] };
}

export function getActiveField(book: FieldBook): SavedField {
  return book.items.find((item) => item.id === book.activeId) ?? book.items[0];
}

export function updateActiveProfile(book: FieldBook, profile: FieldProfile): FieldBook {
  const { id } = getActiveField(book);
  return {
    ...book,
    items: book.items.map((item) => (item.id === id ? { ...item, profile } : item)),
  };
}

/** Etkin tarlanın ekim kaydını değiştirir; `undefined` kaydı siler. */
export function updateActivePlanting(book: FieldBook, planting: Planting | undefined): FieldBook {
  const { id } = getActiveField(book);
  return {
    ...book,
    items: book.items.map((item) => {
      if (item.id !== id) return item;
      const { planting: _previous, ...rest } = item;
      return planting ? { ...rest, planting } : rest;
    }),
  };
}

function parsePlanting(input: unknown): Planting | undefined {
  const { cropId, sowingDate } = (input ?? {}) as Partial<Planting>;
  if (typeof cropId !== 'string' || !/^[a-z0-9-]{1,40}$/.test(cropId)) return undefined;
  if (typeof sowingDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(sowingDate)) return undefined;
  // 31 Şubat gibi olmayan günleri de eler
  const date = new Date(`${sowingDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== sowingDate) return undefined;
  return { cropId, sowingDate };
}

/** Yeni tarlayı ekleyip etkin yapar; sınır doluysa defteri değiştirmez. */
export function addField(book: FieldBook, profile: FieldProfile): FieldBook {
  if (book.items.length >= MAX_FIELDS) return book;
  const names = new Set(book.items.map((item) => item.name));
  let number = book.items.length + 1;
  while (names.has(`Tarla ${number}`)) number += 1;
  const id = newId();
  return {
    activeId: id,
    items: [...book.items, { id, name: `Tarla ${number}`, profile: { ...profile } }],
  };
}

export function renameField(book: FieldBook, id: string, name: string): FieldBook {
  return {
    ...book,
    items: book.items.map((item) =>
      item.id === id ? { ...item, name: cleanName(name, item.name) } : item
    ),
  };
}

export function removeField(book: FieldBook, id: string): FieldBook {
  if (book.items.length <= 1) return book;
  const items = book.items.filter((item) => item.id !== id);
  return { activeId: book.activeId === id ? items[0].id : book.activeId, items };
}

/** Depodan gelen veriyi doğrular; bozuk tarlaları eler, geçerli tarla kalmazsa null döner. */
export function parseFieldBook(input: unknown): FieldBook | null {
  const raw = input as { activeId?: unknown; items?: unknown } | null;
  if (!raw || !Array.isArray(raw.items)) return null;

  const seen = new Set<string>();
  const items: SavedField[] = [];
  for (const entry of raw.items.slice(0, MAX_FIELDS) as Array<Partial<SavedField> | null>) {
    const id = entry?.id;
    const { data } = validateFieldProfile(entry?.profile);
    if (typeof id !== 'string' || !/^[a-z0-9]{1,40}$/.test(id) || seen.has(id) || !data) continue;
    seen.add(id);
    const planting = parsePlanting(entry?.planting);
    items.push({
      id,
      name: cleanName(entry?.name, `Tarla ${items.length + 1}`),
      profile: data,
      ...(planting && { planting }),
    });
  }
  if (items.length === 0) return null;

  const activeId = items.find((item) => item.id === raw.activeId)?.id ?? items[0].id;
  return { activeId, items };
}
