// @vitest-environment jsdom
import './test/dom';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { getActiveField, type FieldBook } from './utils/fieldBook';
import { FIELDS_STORAGE_KEY, saveGuestChoice } from './utils/storage';

vi.mock('@/services/supabaseClient', () => ({
  isSupabaseConfigured: false,
  getSupabase: () => Promise.reject(new Error('yok')),
}));

const savedBook = (): FieldBook => JSON.parse(window.localStorage.getItem(FIELDS_STORAGE_KEY)!);
const button = (name: RegExp | string) => screen.getByRole('button', { name });

describe('App', () => {
  beforeEach(() => saveGuestChoice());

  it('ilk açılışta giriş penceresini gösterir, misafir seçimini hatırlar', async () => {
    window.localStorage.clear();
    const view = render(<App />);
    await userEvent.click(await screen.findByRole('button', { name: /Misafir/ }));
    expect(screen.queryByRole('dialog')).toBeNull();

    view.unmount();
    render(<App />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('tarla ekler, adlandırır, düzenler ve siler', async () => {
    render(<App />);
    await userEvent.click(button('Yeni Tarla'));
    const name = screen.getByLabelText('Tarla adı');
    await userEvent.clear(name);
    await userEvent.type(name, 'Dere Yanı{Enter}');
    const area = screen.getByLabelText(/Arazi Alanı/);
    await userEvent.clear(area);
    await userEvent.type(area, '12');
    await userEvent.click(button('Tarla Profilini Kaydet'));

    await waitFor(() =>
      expect(savedBook().items.map((i) => [i.name, i.profile.areaDecares])).toEqual([
        ['Tarla 1', 45],
        ['Dere Yanı', 12],
      ])
    );

    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await userEvent.click(button('Sil'));
    expect(savedBook().items.map((i) => i.name)).toEqual(['Tarla 1']);
    expect(button('Sil')).toHaveProperty('disabled', true);
  });

  it('demo verisi kayıtlı tarlayı değiştirmez, kaydedilirse yeni tarla olur', async () => {
    render(<App />);
    await userEvent.click(button(/Örnek Tarla Verisi/));
    expect(screen.getByText(/Örnek Tarla: Adana/)).toBeTruthy();
    expect(getActiveField(savedBook()).profile.city).toBe('Konya');

    await userEvent.click(button('Tarla Profilini Kaydet'));
    await waitFor(() =>
      expect(savedBook().items.map((i) => i.profile.city)).toEqual(['Konya', 'Adana'])
    );
  });

  it('yazdırılabilir rapor hazırlar ve bitince kaldırır', async () => {
    const print = vi.fn();
    window.print = print;
    render(<App />);
    await userEvent.click(button(/Yazdır/));
    const report = await screen.findByLabelText('Yazdırılabilir karar raporu');
    expect(print).toHaveBeenCalledTimes(1);
    expect(within(report).getByText('Konya / Karapınar')).toBeTruthy();
    expect(within(report).getByText('3 Yıllık Ekim Nöbeti')).toBeTruthy();

    window.dispatchEvent(new Event('afterprint'));
    await waitFor(() =>
      expect(screen.queryByLabelText('Yazdırılabilir karar raporu')).toBeNull()
    );
  });

  it('konum bulunamazsa kaydetmez ve uyarır', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({}))));
    render(<App />);
    await userEvent.type(screen.getByLabelText('İl'), 'x');
    await userEvent.click(button('Tarla Profilini Kaydet'));
    expect(await screen.findByText(/İl\/ilçe bulunamadı/)).toBeTruthy();
    expect(getActiveField(savedBook()).profile.city).toBe('Konya');
    vi.unstubAllGlobals();
  });
});
