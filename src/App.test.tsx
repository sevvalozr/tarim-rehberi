// @vitest-environment jsdom
import './test/dom';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { serializeBackup } from './utils/backup';
import { getActiveField, renameField, type FieldBook } from './utils/fieldBook';
import { FIELDS_STORAGE_KEY } from './utils/storage';

const savedBook = (): FieldBook => JSON.parse(window.localStorage.getItem(FIELDS_STORAGE_KEY)!);
const button = (name: RegExp | string) => screen.getByRole('button', { name });

describe('App', () => {
  // Açılış sayfası hava durumu ister; testler gerçek ağa çıkmamalı
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 503 })));
  });

  it('ekim kaydını saklar, sıradaki işi gösterir ve takvimi onunla açar', async () => {
    const view = render(<App />);
    expect(await screen.findByText(/Hava durumu alınamadı/)).toBeTruthy();
    await userEvent.selectOptions(screen.getByLabelText('Ekili ürün'), 'nohut');
    await userEvent.click(button('Ekimi Kaydet'));
    expect(screen.getByRole('heading', { name: 'Ekim / Dikim' })).toBeTruthy();
    const { planting } = getActiveField(savedBook());
    expect(planting?.cropId).toBe('nohut');

    // Profil kaydı ekimi silmemeli
    await userEvent.click(button('Tarla Profilini Kaydet'));
    view.unmount();
    render(<App />);
    expect(getActiveField(savedBook()).planting).toEqual(planting);

    await userEvent.click(button('Tüm takvim'));
    expect(await screen.findByLabelText('Planlanan Ekim Tarihi')).toHaveProperty(
      'value',
      planting?.sowingDate
    );
    expect(screen.getByLabelText('Takip Edilecek Ürün')).toHaveProperty('value', 'nohut');
  });

  it('kayıtlı tarla ve temayı yeniden açılışta korur', async () => {
    const view = render(<App />);
    await userEvent.click(button('Koyu temaya geç'));
    await userEvent.click(button('Yeni Tarla'));
    view.unmount();

    render(<App />);
    expect(button('Açık temaya geç')).toBeTruthy();
    expect(screen.getByText(/Tarla 2: Konya/)).toBeTruthy();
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

  it('girilen fiyatı sekme değişince ve yeniden açılışta korur, rapora yansıtır', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 503 })));
    window.print = vi.fn();
    const nav = () => within(screen.getByRole('navigation', { name: 'Ana menü' }));
    const view = render(<App />);
    await userEvent.click(nav().getByText('Maliyet & Sulama'));
    const price = await screen.findByLabelText(/Piyasa Birim Fiyatı/);
    fireEvent.change(price, { target: { value: '' } });
    expect(price).toHaveProperty('value', '');
    fireEvent.change(price, { target: { value: '100' } });
    await userEvent.click(nav().getByText('Genel Bakış'));
    view.unmount();

    render(<App />);
    await userEvent.click(button(/Yazdır/));
    const report = await screen.findByLabelText('Yazdırılabilir karar raporu');
    // 125 kg x 100 TL - 4990 TL gider
    expect(within(report).getByText(/7\.510 \*/)).toBeTruthy();

    await userEvent.click(nav().getByText('Maliyet & Sulama'));
    expect(await screen.findByLabelText(/Piyasa Birim Fiyatı/)).toHaveProperty('value', '100');
    await userEvent.click(button('Varsayılana Dön'));
    expect(screen.getByLabelText(/Piyasa Birim Fiyatı/)).toHaveProperty('value', '33.11');
    vi.unstubAllGlobals();
  });

  it('kaynaksız maliyette kârı yalnızca onaydan sonra gösterir', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 503 })));
    render(<App />);
    await userEvent.click(
      within(screen.getByRole('navigation', { name: 'Ana menü' })).getByText('Maliyet & Sulama')
    );
    const seed = await screen.findByLabelText(/Tohum \/ Fide/);
    await userEvent.selectOptions(screen.getByDisplayValue('Nohut'), 'biber');
    Element.prototype.scrollIntoView = vi.fn();
    await userEvent.click(button('Maliyetleri gir'));
    expect(document.activeElement).toBe(seed);

    fireEvent.change(seed, { target: { value: '5000' } });
    expect(button('Maliyetleri gir')).toBeTruthy();
    expect(screen.queryByText(/Başabaş için dekardan/)).toBeNull();
    await userEvent.click(button(/kârı hesapla/));
    expect(screen.queryByRole('button', { name: 'Maliyetleri gir' })).toBeNull();
    // 3000 kg x 41,72 TL - 16500 TL gider
    expect(screen.getAllByText(/108\.660/).length).toBeGreaterThan(0);
    vi.unstubAllGlobals();
  });

  it('yedekten geri yükler, onaysız ya da geçersiz dosyada veriyi değiştirmez', async () => {
    render(<App />);
    const original = savedBook();
    const book = renameField(original, original.activeId, 'Yedek Tarla');
    const file = new File([serializeBackup({ book, economics: {}, isDark: true })], 'y.json', {
      type: 'application/json',
    });
    await userEvent.click(
      within(screen.getByRole('navigation', { name: 'Ana menü' })).getByText('Tarla Profili')
    );
    const input = screen.getByLabelText('Yedek dosyası');

    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await userEvent.upload(input, file);
    await waitFor(() => expect(confirm).toHaveBeenCalled());
    expect(savedBook()).toEqual(original);

    await userEvent.upload(input, new File(['{}'], 'x.json', { type: 'application/json' }));
    expect(await screen.findByText(/yedeği değil/)).toBeTruthy();

    confirm.mockReturnValue(true);
    await userEvent.upload(input, file);
    expect(await screen.findByText('1 tarla geri yüklendi.')).toBeTruthy();
    expect(savedBook()).toEqual(book);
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
