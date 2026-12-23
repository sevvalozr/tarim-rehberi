import { beforeEach, describe, expect, it } from 'vitest';
import type { FieldProfile } from '@/types/field';
import {
  PROFILE_STORAGE_KEY,
  THEME_STORAGE_KEY,
  loadSavedProfile,
  loadSavedTheme,
  saveProfile,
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

    saveProfile(custom);
    const loaded = loadSavedProfile(FALLBACK_PROFILE);

    expect(loaded.city).toBe('Adana');
    expect(loaded.areaDecares).toBe(120);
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
    expect(() => saveProfile(FALLBACK_PROFILE)).not.toThrow();
    expect(() => saveTheme(true)).not.toThrow();
  });

  it('tema tercihini kaydeder ve okur', () => {
    expect(loadSavedTheme()).toBe(false);
    saveTheme(true);
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(loadSavedTheme()).toBe(true);
  });
});
