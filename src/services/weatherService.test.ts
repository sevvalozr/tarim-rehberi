import { beforeEach, describe, expect, it, vi } from 'vitest';
import cropsData from '@/data/crops.json';
import type { Crop } from '@/types/crop';
import { filterCropsByIrrigationMode } from '@/components/WaterFootprintFilter';
import {
  WEATHER_CACHE_TTL_MS,
  calculateDroughtRisk,
  calculateFrostRisk,
  clearWeatherCache,
  fetchWeatherForecast,
  type WeatherForecastData,
} from './weatherService';

const CROPS = cropsData as unknown as Crop[];

function createMockOpenMeteoResponse() {
  return {
    current: {
      temperature_2m: 22.4,
      relative_humidity_2m: 42,
      precipitation: 0,
    },
    hourly: {
      relative_humidity_2m: [40, 44, 42],
    },
    daily: {
      time: ['2026-05-01', '2026-05-02', '2026-05-03'],
      temperature_2m_min: [8, 6, 9],
      temperature_2m_max: [24, 26, 25],
      precipitation_sum: [0, 1.5, 0],
      et0_fao_evapotranspiration: [4.2, 4.5, 4.1],
    },
  };
}

describe('weatherService', () => {
  beforeEach(() => {
    clearWeatherCache();
  });

  it('aynı koordinat için 3 saat boyunca önbellekten veri döner', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => createMockOpenMeteoResponse(),
    }) as unknown as typeof fetch;

    const t0 = new Date(2026, 4, 1, 10).getTime();
    const first = await fetchWeatherForecast(37.7167, 33.55, {
      fetchImpl: mockFetch,
      now: t0,
    });
    expect(first.fromCache).toBe(false);
    expect(mockFetch).toHaveBeenCalledTimes(1);

    // 2 saat sonra: önbellekten dönmeli
    const second = await fetchWeatherForecast(37.7167, 33.55, {
      fetchImpl: mockFetch,
      now: t0 + 2 * 60 * 60 * 1000,
    });
    expect(second.fromCache).toBe(true);
    expect(mockFetch).toHaveBeenCalledTimes(1);

    // 3 saat 1 dakika sonra: önbellek süresi dolduğu için yeniden çekmeli
    const third = await fetchWeatherForecast(37.7167, 33.55, {
      fetchImpl: mockFetch,
      now: t0 + WEATHER_CACHE_TTL_MS + 60_000,
    });
    expect(third.fromCache).toBe(false);
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it('gece yarısından sonra dünün tahminini kullanmaz', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => createMockOpenMeteoResponse(),
    }) as unknown as typeof fetch;
    const load = (now: Date) =>
      fetchWeatherForecast(37.7167, 33.55, { fetchImpl: mockFetch, now: now.getTime() });

    await load(new Date(2026, 4, 1, 23, 30));
    expect((await load(new Date(2026, 4, 1, 23, 50))).fromCache).toBe(true);
    expect((await load(new Date(2026, 4, 2, 0, 10))).fromCache).toBe(false);
  });

  it('geçersiz koordinatları reddeder', async () => {
    await expect(fetchWeatherForecast(120, 33.55)).rejects.toThrow();
  });

  it('gece minimum sıcaklıklarına göre don riskini doğru skorlar', () => {
    const severeFrost = calculateFrostRisk([
      { date: '2026-03-10', minTemp: -4, maxTemp: 6, precipitationSum: 0, et0Evapotranspiration: 1 },
      { date: '2026-03-11', minTemp: -2, maxTemp: 8, precipitationSum: 0, et0Evapotranspiration: 1 },
    ]);
    expect(severeFrost.level).toBe('high');
    expect(severeFrost.score).toBeGreaterThanOrEqual(70);

    const safeWeather = calculateFrostRisk([
      { date: '2026-05-10', minTemp: 12, maxTemp: 24, precipitationSum: 2, et0Evapotranspiration: 3 },
    ]);
    expect(safeWeather.level).toBe('low');
    expect(safeWeather.score).toBeLessThan(30);
  });

  it('yağış, nem ve sıcaklığa göre kuraklık riskini doğru skorlar', () => {
    const dryWeather: WeatherForecastData = {
      latitude: 37.7,
      longitude: 33.5,
      fetchedAt: Date.now(),
      fromCache: false,
      currentTemp: 34,
      currentHumidity: 25,
      currentPrecipitation: 0,
      avgHumidity7d: 28,
      totalPrecipitation7d: 0,
      minTemp7d: 18,
      maxTemp7d: 35,
      daily: [
        { date: '2026-07-01', minTemp: 18, maxTemp: 35, precipitationSum: 0, et0Evapotranspiration: 6.5 },
      ],
    };

    const drought = calculateDroughtRisk(dryWeather);
    expect(drought.level).toBe('high');
    expect(drought.score).toBeGreaterThanOrEqual(70);
  });
});

describe('WaterFootprintFilter', () => {
  it('Kuru Tarım seçiminde sadece düşük su ayak izli ve kuraklığa dayanıklı ürünleri filtreler', () => {
    const drylandCrops = filterCropsByIrrigationMode(CROPS, 'Kuru Tarım');
    expect(drylandCrops.length).toBeGreaterThan(0);
    expect(
      drylandCrops.every(
        (crop) =>
          crop.waterFootprint === 'Düşük' &&
          (crop.droughtTolerance === 'Yüksek' || crop.droughtTolerance === 'Orta-Yüksek')
      )
    ).toBe(true);
  });

  it('Kısıtlı Su seçiminde yüksek su tüketen ürünleri dışlar', () => {
    const limitedWaterCrops = filterCropsByIrrigationMode(CROPS, 'Kısıtlı Su');
    expect(limitedWaterCrops.length).toBeGreaterThan(0);
    expect(limitedWaterCrops.every((crop) => crop.waterFootprint !== 'Yüksek')).toBe(true);
  });
});
