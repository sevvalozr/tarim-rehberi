import type { SupabaseClient } from '@supabase/supabase-js';

const url = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

export function isValidSupabaseConfig(projectUrl: string, key: string): boolean {
  return (
    /^(https:\/\/|http:\/\/(localhost|127\.0\.0\.1)[:/])/.test(projectUrl) &&
    key.length > 0 &&
    !key.startsWith('BURAYA_')
  );
}

export const isSupabaseConfigured = isValidSupabaseConfig(url, anonKey);

let clientPromise: Promise<SupabaseClient> | null = null;

/** Kütüphane yalnızca yapılandırma varsa ve ihtiyaç olunca yüklenir (code splitting). */
export function getSupabase(): Promise<SupabaseClient> {
  if (!isSupabaseConfigured) {
    return Promise.reject(new Error('Supabase yapılandırılmadı.'));
  }
  clientPromise ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(url, anonKey)
  );
  return clientPromise;
}
