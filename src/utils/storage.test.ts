import { beforeEach, describe, expect, it } from 'vitest';
import type { FieldProfile } from '@/types/field';
import { addField, createBook, getActiveField } from './fieldBook';
import {
  FIELDS_STORAGE_KEY,
  PROFILE_STORAGE_KEY,
  THEME_STORAGE_KEY,
  loadSavedBook,
  loadSavedProfile,
  loadSavedTheme,
  saveBook,
  saveTheme,
} from './storage';

const FALLBACK_PROFILE: FieldProfile = {
  city: 'Konya',
  district: 'Karapınar',
  latitude: 37.7167,
  longitude: 33.55,
  areaDecares: 45,
  soilType: 'Kireçli',
  soilPh: 7.4,
  waterSource: 'Kısıtlı Su',
  previousCropId: 'bugday',
};

describe('storage helpers', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, 'window', {
      value: {
        localStorage: {
          getItem: (key: string) => store.get(key) ?? null,
          setItem: (key: string, val: string) => {
            store.set(key, val);
          },
          removeItem: (key: string) => {
            store.delete(key);
          },
        },
      },
      configurable: true,
    });
  });

  it('geçerli tarla profilini kaydedip geri okur', () => {
    const custom: FieldProfile = {
      ...FALLBACK_PROFILE,
      city: 'Adana',
      district: 'Seyhan',
      areaDecares: 120,
      soilPh: 7.0,
    };

    const book = addField(createBook(FALLBACK_PROFILE), custom);
    saveBook(book);

    expect(loadSavedBook(FALLBACK_PROFILE)).toEqual(book);
  });

  it('tek tarlalı eski kaydı deftere taşır', () => {
    const old = { ...FALLBACK_PROFILE, city: 'Adana', district: 'Seyhan' };
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(old));
    expect(getActiveField(loadSavedBook(FALLBACK_PROFILE)).profile).toEqual(old);

    window.localStorage.setItem(FIELDS_STORAGE_KEY, '{bozuk');
    expect(getActiveField(loadSavedBook(FALLBACK_PROFILE)).profile).toEqual(old);
  });

  it('bozuk veya sınır dışı depolama verisinde güvenli varsayılana döner', () => {
    window.localStorage.setItem(
      PROFILE_STORAGE_KEY,
      JSON.stringify({ city: 'X', areaDecares: -50, soilPh: 14 })
    );
    expect(loadSavedProfile(FALLBACK_PROFILE)).toEqual(FALLBACK_PROFILE);

    window.localStorage.setItem(PROFILE_STORAGE_KEY, '{bozuk-json');
    expect(loadSavedProfile(FALLBACK_PROFILE)).toEqual(FALLBACK_PROFILE);
  });

  it('depolama erişimi engelliyse çökmeden varsayılana döner', () => {
    Object.defineProperty(window, 'localStorage', {
      get: () => {
        throw new Error('SecurityError');
      },
    });

    expect(loadSavedProfile(FALLBACK_PROFILE)).toEqual(FALLBACK_PROFILE);
    expect(loadSavedTheme()).toBe(false);
    expect(() => saveBook(createBook(FALLBACK_PROFILE))).not.toThrow();
    expect(getActiveField(loadSavedBook(FALLBACK_PROFILE)).profile).toEqual(FALLBACK_PROFILE);
    expect(() => saveTheme(true)).not.toThrow();
  });

  it('tema tercihini kaydeder ve okur', () => {
    expect(loadSavedTheme()).toBe(false);
    saveTheme(true);
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(loadSavedTheme()).toBe(true);
  });
});
