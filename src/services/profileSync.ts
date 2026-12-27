import type { SupabaseClient } from '@supabase/supabase-js';
import type { FieldProfile } from '@/types/field';
import { validateFieldProfile } from '@/utils/validation';

const TABLE = 'field_profiles';

export interface RemoteSettings {
  profile: FieldProfile | null;
  isDark: boolean;
}

/** Kayıt yoksa null döner; bozuk profil verisi Zod doğrulamasında elenir. */
export async function fetchRemoteSettings(
  client: SupabaseClient,
  userId: string
): Promise<RemoteSettings | null> {
  const { data, error } = await client
    .from(TABLE)
    .select('profile, theme')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const validated = validateFieldProfile(data.profile);
  return { profile: validated.data ?? null, isDark: data.theme === 'dark' };
}

export async function saveRemoteSettings(
  client: SupabaseClient,
  userId: string,
  profile: FieldProfile,
  isDark: boolean
): Promise<void> {
  const { error } = await client
    .from(TABLE)
    .upsert({ user_id: userId, profile, theme: isDark ? 'dark' : 'light' });
  if (error) throw error;
}
