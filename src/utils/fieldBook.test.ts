import { describe, expect, it } from 'vitest';
import type { FieldProfile } from '@/types/field';
import {
  MAX_FIELDS,
  addField,
  createBook,
  getActiveField,
  parseFieldBook,
  removeField,
  renameField,
  updateActiveProfile,
} from './fieldBook';

const PROFILE: FieldProfile = {
  city: 'Konya',
  district: 'Karapınar',
  areaDecares: 45,
  soilType: 'Kireçli',
  soilPh: 7.4,
  waterSource: 'Kısıtlı Su',
};

describe('tarla defteri', () => {
  it('yeni tarla ekler, yalnızca etkin olanı günceller', () => {
    let book = addField(createBook(PROFILE), PROFILE);
    book = updateActiveProfile(book, { ...PROFILE, city: 'Ankara' });
    expect(book.items.map((i) => [i.name, i.profile.city])).toEqual([
      ['Tarla 1', 'Konya'],
      ['Tarla 2', 'Ankara'],
    ]);
  });

  it('etkin tarla silinince diğerine geçer, son tarlayı silmez', () => {
    const book = addField(createBook(PROFILE), PROFILE);
    const left = removeField(book, book.activeId);
    expect(getActiveField(left).name).toBe('Tarla 1');
    expect(removeField(left, left.activeId)).toBe(left);
  });

  it('adı temizler, boş adı reddeder', () => {
    const book = createBook(PROFILE);
    expect(renameField(book, book.activeId, '<b>Dere</b> Yanı').items[0].name).toBe('Dere Yanı');
    expect(renameField(book, book.activeId, '  ').items[0].name).toBe('Tarla 1');
  });

  it('tarla sayısını sınırlar', () => {
    let book = createBook(PROFILE);
    for (let i = 0; i < MAX_FIELDS + 5; i += 1) book = addField(book, PROFILE);
    expect(book.items).toHaveLength(MAX_FIELDS);
  });

  it('bozuk kayıtları eler', () => {
    const book = createBook(PROFILE);
    const parsed = parseFieldBook({
      activeId: 'yok',
      items: [{ id: 'x1', name: 'Bozuk', profile: { ...PROFILE, soilPh: 99 } }, null, ...book.items],
    });
    expect(parsed).toEqual(book);
    expect(parseFieldBook({ items: [] })).toBeNull();
    expect(parseFieldBook('bozuk')).toBeNull();
  });
});
