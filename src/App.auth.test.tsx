// @vitest-environment jsdom
import './test/dom';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { createBook, getActiveField, type FieldBook } from './utils/fieldBook';
import { FIELDS_STORAGE_KEY, THEME_STORAGE_KEY } from './utils/storage';

type Row = { user_id: string; profile: unknown; fields: FieldBook | null; theme: string };
type Listener = (event: string, session: unknown) => void;

const fake = vi.hoisted(() => ({
  rows: new Map<string, unknown>(),
  listener: null as unknown,
  auth: {} as Record<string, ReturnType<typeof import('vitest').vi.fn>>,
  rpc: null as unknown as ReturnType<typeof import('vitest').vi.fn>,
}));

const session = (id: string) => ({
  user: { id, email: `${id}@example.test`, user_metadata: { full_name: `Kişi ${id}` } },
});
const emit = (event: string, value: unknown) =>
  act(async () => (fake.listener as Listener)(event, value));

vi.mock('@/services/supabaseClient', () => ({
  isSupabaseConfigured: true,
  getSupabase: async () => ({
    auth: fake.auth,
    rpc: fake.rpc,
    from: () => ({
      select: () => ({
        eq: (_: string, id: string) => ({
          maybeSingle: async () => ({ data: fake.rows.get(id) ?? null, error: null }),
        }),
      }),
      upsert: async (row: Row) => {
        fake.rows.set(row.user_id, row);
        return { error: null };
      },
    }),
  }),
}));

const row = (id: string) => fake.rows.get(id) as Row;
const PROFILE = {
  city: 'Ankara',
  district: 'Polatlı',
  latitude: 39.5,
  longitude: 32.1,
  areaDecares: 10,
  soilType: 'Killi' as const,
  soilPh: 7,
  waterSource: 'Damla Sulama' as const,
};

describe('App oturum akışı', () => {
  beforeEach(() => {
    fake.rows.clear();
    fake.auth = {
      onAuthStateChange: vi.fn((cb: Listener) => {
        fake.listener = cb;
        queueMicrotask(() => cb('INITIAL_SESSION', null));
        return { data: { subscription: { unsubscribe: vi.fn() } } };
      }),
      signOut: vi.fn(async () => {
        (fake.listener as Listener)('SIGNED_OUT', null);
        return { error: null };
      }),
      signInWithPassword: vi.fn(async () => ({ error: { code: 'invalid_credentials' } })),
      resetPasswordForEmail: vi.fn(async () => ({ error: null })),
      updateUser: vi.fn(async () => ({ error: null })),
    };
    fake.rpc = vi.fn(async () => ({ error: null }));
  });

  it('hatalı girişte Türkçe mesaj verir, sıfırlama bağlantısı ister', async () => {
    render(<App />);
    await userEvent.type(await screen.findByLabelText('E-posta'), 'a@example.test');
    await userEvent.type(screen.getByLabelText('Şifre'), 'yanlis{Enter}');
    expect(await screen.findByText('E-posta veya şifre hatalı.')).toBeTruthy();

    await userEvent.click(screen.getByText('Şifremi unuttum'));
    await userEvent.click(screen.getByText('Sıfırlama Bağlantısı Gönder'));
    expect(await screen.findByText(/sıfırlama bağlantısı gönderildi/)).toBeTruthy();
    expect(fake.auth.resetPasswordForEmail.mock.calls[0][0]).toBe('a@example.test');
  });

  it('sıfırlama bağlantısından gelince yeni şifre belirletir', async () => {
    render(<App />);
    await screen.findByRole('dialog');
    await emit('PASSWORD_RECOVERY', session('u1'));
    expect(await screen.findByText('Yeni Şifre Belirle')).toBeTruthy();
    await userEvent.type(screen.getByLabelText('Şifre'), 'yeni-sifre-1');
    await userEvent.click(screen.getByText('Şifreyi Kaydet'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(fake.auth.updateUser).toHaveBeenCalledWith({ password: 'yeni-sifre-1' });
  });

  it('hesap verisini yükler, çıkışta misafir verisini geri getirir ve hesaplar arası sızdırmaz', async () => {
    // Çoklu tarla öncesi satır: yalnızca profile dolu
    fake.rows.set('u1', { user_id: 'u1', profile: PROFILE, fields: null, theme: 'dark' });
    render(<App />);
    await screen.findByRole('dialog');
    await emit('SIGNED_IN', session('u1'));
    expect(await screen.findByText(/Tarla 1: Ankara \/ Polatlı/)).toBeTruthy();
    await waitFor(() => expect(row('u1').fields?.items).toHaveLength(1));

    await userEvent.click(screen.getByText('Çıkış Yap'));
    expect(await screen.findByText(/Tarla 1: Konya/)).toBeTruthy();
    const guest = JSON.parse(window.localStorage.getItem(FIELDS_STORAGE_KEY)!) as FieldBook;
    expect(getActiveField(guest).profile.city).toBe('Konya');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');

    await emit('SIGNED_IN', session('u2'));
    await waitFor(() => expect(row('u2')?.theme).toBe('light'));
    expect(getActiveField(row('u2').fields!).profile.city).toBe('Konya');
    expect(row('u1').profile).toEqual(PROFILE);
  });

  it('hesabı yalnızca onay yazılınca siler', async () => {
    const book = createBook(PROFILE);
    fake.rows.set('u1', { user_id: 'u1', profile: PROFILE, fields: book, theme: 'light' });
    render(<App />);
    await screen.findByRole('dialog');
    await emit('SIGNED_IN', session('u1'));
    await userEvent.click(await screen.findByTitle(/Hesabım/));
    const remove = await screen.findByText('Hesabımı Sil');
    expect(remove).toHaveProperty('disabled', true);
    await userEvent.type(screen.getByLabelText(/Onaylamak için/), 'sil');
    await userEvent.click(remove);
    expect(await screen.findByText(/Tarla 1: Konya/)).toBeTruthy();
    expect(fake.rpc).toHaveBeenCalledWith('delete_own_account');
  });
});
