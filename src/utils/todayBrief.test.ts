import { describe, expect, it } from 'vitest';
import cropsData from '@/data/crops.json';
import type { WeatherForecastData } from '@/services/weatherService';
import type { Crop } from '@/types/crop';
import { createBook, parseFieldBook, updateActivePlanting } from './fieldBook';
import { buildTodayNotices, getFieldTask, getTodayForecast, toLocalIsoDate } from './todayBrief';

const nohut = (cropsData as unknown as Crop[]).find((crop) => crop.id === 'nohut')!;
const NOON = new Date(2026, 3, 10, 12);

/** [en düşük, en yüksek, yağış] listesinden 10 Nisan'da başlayan tahmin */
const forecast = (...days: Array<[number, number, number]>): WeatherForecastData => ({
  latitude: 37,
  longitude: 33,
  fetchedAt: 0,
  fromCache: false,
  currentTemp: 15,
  currentHumidity: 50,
  currentPrecipitation: 0,
  avgHumidity7d: 50,
  totalPrecipitation7d: 0,
  minTemp7d: 0,
  maxTemp7d: 0,
  daily: days.map(([minTemp, maxTemp, precipitationSum], i) => ({
    date: `2026-04-${10 + i}`,
    minTemp,
    maxTemp,
    precipitationSum,
    et0Evapotranspiration: 3,
  })),
});

describe('buildTodayNotices', () => {
  it('sakin havada tek olumlu bildirim verir', () => {
    expect(buildTodayNotices(forecast([6, 20, 0], [7, 21, 1]), NOON).map((n) => n.id)).toEqual(['calm']);
  });

  it('geçmiş sabahın donunu öğlen göstermez, sabah gösterir', () => {
    const weather = forecast([-1, 18, 0], [6, 20, 0]);
    expect(buildTodayNotices(weather, NOON)[0].id).toBe('calm');
    expect(buildTodayNotices(weather, new Date(2026, 3, 10, 5))[0].id).toBe('frost');
  });

  it('dona, kırağıya ve ürün sınırına göre önem verir', () => {
    const [frost] = buildTodayNotices(forecast([6, 20, 0], [1, 18, 0], [-3, 12, 0]), NOON, nohut);
    expect(frost).toMatchObject({ id: 'frost', level: 'high' });
    expect(frost.detail).toContain('yarın sabaha karşı, 1°C');
    expect(frost.detail).toContain('Nohut için sınır -2°C');
    expect(buildTodayNotices(forecast([6, 20, 0], [1, 18, 0]), NOON)[0].level).toBe('medium');
  });

  it('yağış ve sıcağı bildirir, önemliyi üste koyar', () => {
    const notices = buildTodayNotices(forecast([10, 36, 0], [10, 25, 18]), NOON);
    expect(notices.map((n) => n.id)).toEqual(['rain', 'heat']);
    expect(notices[0].title).toBe('Yarın kuvvetli yağış: 18 mm');
    expect(buildTodayNotices(forecast([10, 20, 0], [10, 20, 4.9]), NOON)[0].id).toBe('calm');
  });

  it('gece yarısını geçen önbellekte dünü bugün saymaz', () => {
    const weather = forecast([6, 20, 0], [7, 25, 0]);
    expect(getTodayForecast(weather, new Date(2026, 3, 11, 0, 30))?.maxTemp).toBe(25);
    expect(toLocalIsoDate(new Date(2026, 3, 11, 0, 30))).toBe('2026-04-11');
  });
});

describe('getFieldTask', () => {
  it('şu anki, sıradaki ve biten dönemi ayırır', () => {
    expect(getFieldTask(nohut, '2026-04-10', NOON)).toMatchObject({ state: 'now', stage: { id: 'sowing' } });
    expect(getFieldTask(nohut, '2026-04-04', NOON)).toMatchObject({ state: 'next', stage: { id: 'germination' } });
    expect(getFieldTask(nohut, '2026-04-20', NOON)).toMatchObject({ state: 'next', daysLeft: 10, stage: { id: 'sowing' } });
    expect(getFieldTask(nohut, '2025-04-10', NOON).state).toBe('done');
  });

  it('kışlık ekimde kışın iş göstermez, ilkbahar gübresini bekler', () => {
    const bugday = (cropsData as unknown as Crop[]).find((crop) => crop.id === 'bugday')!;
    expect(getFieldTask(bugday, '2026-10-20', new Date(2026, 11, 31, 12), 'Konya')).toMatchObject({
      state: 'next',
      stage: { id: 'fertilization', startDate: '2027-03-01' },
      daysLeft: 60,
    });
    expect(getFieldTask(bugday, '2026-10-20', new Date(2027, 2, 20, 12), 'Konya')).toMatchObject({
      state: 'now',
      stage: { id: 'fertilization' },
      alsoNow: { id: 'hoeing' },
    });
  });
});

describe('ekim kaydı', () => {
  const book = createBook({
    city: 'Konya',
    district: 'Çumra',
    areaDecares: 10,
    soilType: 'Killi',
    soilPh: 7,
    waterSource: 'Damla Sulama',
  });

  it('saklanıp okunur, silinebilir, bozuksa yalnızca kendisi atılır', () => {
    const planted = updateActivePlanting(book, { cropId: 'nohut', sowingDate: '2026-04-10' });
    expect(parseFieldBook(JSON.parse(JSON.stringify(planted)))).toEqual(planted);
    expect(updateActivePlanting(planted, undefined)).toEqual(book);
    for (const planting of [{ cropId: 'nohut', sowingDate: '2026-02-31' }, { cropId: '<b>', sowingDate: '2026-04-10' }, 'x']) {
      expect(parseFieldBook({ ...book, items: [{ ...book.items[0], planting }] })?.items[0].planting).toBeUndefined();
    }
  });
});
