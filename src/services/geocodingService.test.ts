import { describe, expect, it, vi } from 'vitest';
import { findFieldLocation } from './geocodingService';

const place = (name: string, admin1: string, admin2: string, feature_code: string, latitude: number) => ({
  name,
  admin1,
  admin2,
  feature_code,
  latitude,
  longitude: 30,
});

function mockFetch(byName: Record<string, unknown[]>) {
  return vi.fn(async (input: RequestInfo | URL) => {
    const name = new URL(String(input)).searchParams.get('name') ?? '';
    return new Response(JSON.stringify({ results: byName[name] }));
  });
}

describe('findFieldLocation', () => {
  it('aynı adlı yerler arasından doğru ildeki ilçeyi seçer ve önbelleğe alır', async () => {
    const fetchFn = mockFetch({
      Polatlı: [
        place('Polatlı', 'Bayburt', 'Bayburt', 'PPL', 40.3),
        place('Polatlı', 'Ankara', 'Polatlı', 'PPLA2', 39.57715),
      ],
    });
    const expected = { latitude: 39.5772, longitude: 30, precision: 'district' };
    expect(await findFieldLocation('ankara', 'Polatlı', fetchFn)).toEqual(expected);
    expect(await findFieldLocation('Ankara', 'POLATLI', fetchFn)).toEqual(expected);
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it('başka ilçedeki aynı adlı köyü reddedip il merkezine düşer', async () => {
    const fetchFn = mockFetch({
      Kadıköy: [place('Kadıköy', 'İstanbul', 'Silivri', 'PPL', 41.1)],
      İstanbul: [place('İstanbul', 'İstanbul', '', 'PPLA', 41.01)],
    });
    expect(await findFieldLocation('İstanbul', 'Kadıköy', fetchFn)).toMatchObject({
      latitude: 41.01,
      precision: 'province',
    });
  });

  it('bulunamayan yerde null, servis hatasında istisna verir', async () => {
    expect(await findFieldLocation('Yokşehir', 'Yokilçe', mockFetch({}))).toBeNull();
    const failing = vi.fn(async () => new Response('', { status: 503 }));
    await expect(findFieldLocation('Bursa', 'İnegöl', failing)).rejects.toThrow('503');
  });
});
