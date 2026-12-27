import { useCallback, useEffect, useRef, useState } from 'react';
import { getSupabase } from '@/services/supabaseClient';
import { fetchRemoteSettings, saveRemoteSettings } from '@/services/profileSync';
import type { FieldProfile } from '@/types/field';
import type { FieldBook } from '@/utils/fieldBook';
import { loadSavedBook, loadSavedTheme, saveBook, saveTheme } from '@/utils/storage';

export type SyncStatus = 'guest' | 'loading' | 'synced' | 'load-error' | 'save-error';

interface Options {
  userId: string | null;
  book: FieldBook;
  isDark: boolean;
  setBook: (book: FieldBook) => void;
  setIsDark: (isDark: boolean) => void;
  fallback: FieldProfile;
}

/**
 * Misafirde localStorage, oturum açıkken Supabase kullanır. İki depo karışmaz:
 * oturum açıkken localStorage'a yazılmaz, çıkışta misafir verisi geri yüklenir.
 */
export function useSettingsSync({ userId, book, isDark, setBook, setIsDark, fallback }: Options) {
  // Buluttan okuma bitmeden yazma yapılmaz; aksi halde uzak veri ezilir.
  const [loaded, setLoaded] = useState<string | null>(null);
  const [failure, setFailure] = useState<'load-error' | 'save-error' | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [saveAttempt, setSaveAttempt] = useState(0);
  const previousUserId = useRef<string | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());

  // Yazma yalnızca değer değişince tetiklenir. userId bağımlılık olsaydı, çıkış anında
  // hesabın verisi geri yüklemeden önce misafir deposuna yazılırdı.
  const userIdRef = useRef(userId);
  userIdRef.current = userId;

  useEffect(() => {
    if (!userIdRef.current) saveBook(book);
  }, [book]);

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
        setBook(loadSavedBook(fallback));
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
        setBook(remote?.book ?? loadSavedBook(fallback));
        setIsDark(remote ? remote.isDark : loadSavedTheme());
        setLoaded(userId);
      })
      .catch(() => active && setFailure('load-error'));

    return () => {
      active = false;
    };
  }, [userId, attempt, fallback, setBook, setIsDark]);

  useEffect(() => {
    if (!userId || loaded !== userId) return;
    // Yazmalar sıraya alınır; eski istek yenisinin üzerine yazamaz.
    queue.current = queue.current.then(async () => {
      try {
        await saveRemoteSettings(await getSupabase(), userId, book, isDark);
        setFailure(null);
      } catch {
        setFailure('save-error');
      }
    });
  }, [userId, loaded, book, isDark, saveAttempt]);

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
