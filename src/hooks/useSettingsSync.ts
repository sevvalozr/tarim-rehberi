import { useCallback, useEffect, useRef, useState } from 'react';
import { getSupabase } from '@/services/supabaseClient';
import { fetchRemoteSettings, saveRemoteSettings } from '@/services/profileSync';
import type { FieldProfile } from '@/types/field';
import { loadSavedProfile, loadSavedTheme, saveProfile, saveTheme } from '@/utils/storage';

export type SyncStatus = 'guest' | 'loading' | 'synced' | 'load-error' | 'save-error';

interface Options {
  userId: string | null;
  profile: FieldProfile;
  isDark: boolean;
  setProfile: (profile: FieldProfile) => void;
  setIsDark: (isDark: boolean) => void;
  fallback: FieldProfile;
  /** Demo profilleri kullanıcının buluttaki gerçek profilinin üzerine yazılmaz. */
  isTransient: (profile: FieldProfile) => boolean;
}

/**
 * Misafirde localStorage, oturum açıkken Supabase kullanır. İki depo karışmaz:
 * oturum açıkken localStorage'a yazılmaz, çıkışta misafir verisi geri yüklenir.
 */
export function useSettingsSync({
  userId,
  profile,
  isDark,
  setProfile,
  setIsDark,
  fallback,
  isTransient,
}: Options) {
  // Buluttan okuma bitmeden yazma yapılmaz; aksi halde uzak veri ezilir.
  const [loaded, setLoaded] = useState<string | null>(null);
  const [failure, setFailure] = useState<'load-error' | 'save-error' | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [saveAttempt, setSaveAttempt] = useState(0);
  const lastRealProfile = useRef(profile);
  const previousUserId = useRef<string | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());

  // Yazma yalnızca değer değişince tetiklenir. userId bağımlılık olsaydı, çıkış anında
  // hesabın verisi geri yüklemeden önce misafir deposuna yazılırdı.
  const userIdRef = useRef(userId);
  userIdRef.current = userId;

  useEffect(() => {
    if (!userIdRef.current) saveProfile(profile);
  }, [profile]);

  useEffect(() => {
    if (!userIdRef.current) saveTheme(isDark);
  }, [isDark]);

  useEffect(() => {
    const previous = previousUserId.current;
    previousUserId.current = userId;
    setLoaded(null);
    setFailure(null);

    if (!userId) {
      // Yalnızca çıkışta: önceki kullanıcının verisi ekranda kalmasın.
      if (previous) {
        setProfile(loadSavedProfile(fallback));
        setIsDark(loadSavedTheme());
      }
      return;
    }

    let active = true;
    getSupabase()
      .then((client) => fetchRemoteSettings(client, userId))
      .then((remote) => {
        if (!active) return;
        // Yeni hesap, bu cihazdaki misafir verisiyle başlar.
        const nextProfile = remote?.profile ?? loadSavedProfile(fallback);
        lastRealProfile.current = nextProfile;
        setProfile(nextProfile);
        setIsDark(remote ? remote.isDark : loadSavedTheme());
        setLoaded(userId);
      })
      .catch(() => active && setFailure('load-error'));

    return () => {
      active = false;
    };
  }, [userId, attempt, fallback, setProfile, setIsDark]);

  useEffect(() => {
    if (!userId || loaded !== userId) return;
    if (!isTransient(profile)) lastRealProfile.current = profile;
    const toSave = lastRealProfile.current;

    // Yazmalar sıraya alınır; eski istek yenisinin üzerine yazamaz.
    queue.current = queue.current.then(async () => {
      try {
        await saveRemoteSettings(await getSupabase(), userId, toSave, isDark);
        setFailure(null);
      } catch {
        setFailure('save-error');
      }
    });
  }, [userId, loaded, profile, isDark, isTransient, saveAttempt]);

  const status: SyncStatus = !userId
    ? 'guest'
    : failure ?? (loaded === userId ? 'synced' : 'loading');

  // Kayıt hatasında yeniden okumak yapılan değişikliği ezeceği için yalnızca yeniden yazılır.
  const retry = useCallback(() => {
    if (failure === 'save-error') setSaveAttempt((n) => n + 1);
    else setAttempt((n) => n + 1);
  }, [failure]);
  const flush = useCallback(() => queue.current, []);

  return { status, retry, flush };
}
