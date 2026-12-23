import { useCallback, useEffect, useState } from 'react';
import { getSupabase, isSupabaseConfigured } from '@/services/supabaseClient';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
}

/** Oturum durumunu izler. `ready` false iken oturum henüz okunmamıştır. */
export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(!isSupabaseConfigured);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;
    let unsubscribe: (() => void) | undefined;

    getSupabase()
      .then((client) => {
        if (!active) return;
        // Geri çağrı içinde Supabase çağrısı yapılmaz (kilitlenme riski).
        const { data } = client.auth.onAuthStateChange((_event, session) => {
          const next = session?.user;
          setUser((prev) => {
            if (!next) return null;
            if (prev?.id === next.id) return prev;
            const name: unknown = next.user_metadata?.full_name;
            return {
              id: next.id,
              email: next.email ?? '',
              fullName: typeof name === 'string' ? name : '',
            };
          });
          setReady(true);
        });
        unsubscribe = () => data.subscription.unsubscribe();
      })
      .catch(() => active && setReady(true));

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  const signOut = useCallback(async () => {
    const client = await getSupabase();
    await client.auth.signOut({ scope: 'local' });
  }, []);

  return { user, ready, signOut };
}
