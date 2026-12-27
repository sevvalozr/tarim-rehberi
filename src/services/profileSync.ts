import type { SupabaseClient } from '@supabase/supabase-js';
import { createBook, getActiveField, parseFieldBook, type FieldBook } from '@/utils/fieldBook';
import { validateFieldProfile } from '@/utils/validation';

const TABLE = 'field_profiles';

export interface RemoteSettings {
  book: FieldBook | null;
  isDark: boolean;
}

/** Kayıt yoksa null döner; bozuk profil verisi Zod doğrulamasında elenir. */
export async function fetchRemoteSettings(
  client: SupabaseClient,
  userId: string
): Promise<RemoteSettings | null> {
  const { data, error } = await client
    .from(TABLE)
    .select('profile, fields, theme')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  // Çoklu tarla öncesi kayıtlarda yalnızca `profile` doludur.
  const legacy = validateFieldProfile(data.profile).data;
  const book = parseFieldBook(data.fields) ?? (legacy ? createBook(legacy) : null);
  return { book, isDark: data.theme === 'dark' };
}

export async function saveRemoteSettings(
  client: SupabaseClient,
  userId: string,
  book: FieldBook,
  isDark: boolean
): Promise<void> {
  const { error } = await client
    .from(TABLE)
    .upsert({
      user_id: userId,
      profile: getActiveField(book).profile,
      fields: book,
      theme: isDark ? 'dark' : 'light',
    });
  if (error) throw error;
}

/** Oturumdaki kullanıcının hesabını siler; kayıtları veritabanında zincirleme silinir. */
export async function deleteOwnAccount(client: SupabaseClient): Promise<void> {
  const { error } = await client.rpc('delete_own_account');
  if (error) throw error;
}
