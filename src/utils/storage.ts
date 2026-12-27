import type { FieldProfile } from '@/types/field';
import { parseCustomEconomics, type CustomEconomics } from './customEconomics';
import { createBook, parseFieldBook, type FieldBook } from './fieldBook';
import { validateFieldProfile } from './validation';

export const PROFILE_STORAGE_KEY = 'tarim_rehberi_field_profile_v1';
export const FIELDS_STORAGE_KEY = 'tarim_rehberi_fields_v1';
export const ECONOMICS_STORAGE_KEY = 'tarim_rehberi_economics_v1';
export const THEME_STORAGE_KEY = 'tarim_rehberi_theme_v1';

/** Tarla profilini tarayıcı depolamasından okur ve Zod şeması ile doğrular. */
export function loadSavedProfile(fallback: FieldProfile): FieldProfile {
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

/** Tarlaları okur; yoksa tek tarlalı eski kaydı (v1) deftere dönüştürür. */
export function loadSavedBook(fallback: FieldProfile): FieldBook {
  try {
    const raw = window.localStorage.getItem(FIELDS_STORAGE_KEY);
    const book = raw ? parseFieldBook(JSON.parse(raw)) : null;
    if (book) return book;
  } catch {
    // Bozuk kayıt veya erişim hatasında eski kayda / varsayılana dönülür
  }
  return createBook(loadSavedProfile(fallback));
}

export function saveBook(book: FieldBook): void {
  try {
    window.localStorage.setItem(FIELDS_STORAGE_KEY, JSON.stringify(book));
  } catch {
    // Depolama kotası doluysa veya erişim kısıtlıysa sessizce yoksay
  }
}

/** Kullanıcının girdiği maliyet, verim ve fiyatları okur. */
export function loadSavedEconomics(): CustomEconomics {
  try {
    return parseCustomEconomics(JSON.parse(window.localStorage.getItem(ECONOMICS_STORAGE_KEY) ?? '{}'));
  } catch {
    return {};
  }
}

export function saveEconomics(economics: CustomEconomics): void {
  try {
    window.localStorage.setItem(ECONOMICS_STORAGE_KEY, JSON.stringify(economics));
  } catch {
    // Depolama erişim hatalarını yoksay
  }
}

/** Tema tercihini tarayıcı depolamasından okur. */
export function loadSavedTheme(): boolean {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
  } catch {
    return false;
  }
}

/** Tema tercihini tarayıcı depolamasına kaydeder. */
export function saveTheme(isDark: boolean): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
  } catch {
    // Depolama erişim hatalarını yoksay
  }
}
