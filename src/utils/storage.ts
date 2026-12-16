import type { FieldProfile } from '@/types/field';
import { validateFieldProfile } from './validation';

export const PROFILE_STORAGE_KEY = 'tarim_rehberi_field_profile_v1';
export const THEME_STORAGE_KEY = 'tarim_rehberi_theme_v1';

/** Tarla profilini tarayıcı depolamasından okur ve Zod şeması ile doğrular. */
export function loadSavedProfile(fallback: FieldProfile): FieldProfile {
  if (typeof window === 'undefined' || !window.localStorage) {
    return fallback;
  }

  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return fallback;

    const parsed: unknown = JSON.parse(raw);
    const validated = validateFieldProfile(parsed);
    if (validated.success && validated.data) {
      return validated.data;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

/** Doğrulanmış tarla profilini tarayıcı depolamasına kaydeder. */
export function saveProfile(profile: FieldProfile): void {
  if (typeof window === 'undefined' || !window.localStorage) return;

  try {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Depolama kotası doluysa veya erişim kısıtlıysa sessizce yoksay
  }
}

/** Tema tercihini tarayıcı depolamasından okur. */
export function loadSavedTheme(): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;

  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
  } catch {
    return false;
  }
}

/** Tema tercihini tarayıcı depolamasına kaydeder. */
export function saveTheme(isDark: boolean): void {
  if (typeof window === 'undefined' || !window.localStorage) return;

  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
  } catch {
    // Depolama erişim hatalarını yoksay
  }
}
