import { z } from 'zod';
import type { RiskLevel } from '@/components/RiskBadge';
import type { Crop } from '@/types/crop';

export const WEATHER_CACHE_TTL_MS = 3 * 60 * 60 * 1000; // 3 saat
const FORCE_REFRESH_COOLDOWN_MS = 60 * 1000; // Rate limit: 60 sn
const CACHE_STORAGE_PREFIX = 'agro_weather_cache_v1_';

const coordinatesSchema = z.object({
  latitude: z
    .number({ invalid_type_error: 'Enlem sayısal olmalıdır.' })
    .finite('Enlem geçerli bir sayı olmalıdır.')
    .min(-90, 'Enlem -90 ile 90 arasında olmalıdır.')
    .max(90, 'Enlem -90 ile 90 arasında olmalıdır.'),
  longitude: z
    .number({ invalid_type_error: 'Boylam sayısal olmalıdır.' })
    .finite('Boylam geçerli bir sayı olmalıdır.')
    .min(-180, 'Boylam -180 ile 180 arasında olmalıdır.')
    .max(180, 'Boylam -180 ile 180 arasında olmalıdır.'),
});

export interface DailyForecastPoint {
  date: string;
  minTemp: number;
  maxTemp: number;
  precipitationSum: number;
  et0Evapotranspiration: number;
}

export interface WeatherForecastData {
  latitude: number;
  longitude: number;
  fetchedAt: number;
  fromCache: boolean;
  currentTemp: number;
  currentHumidity: number;
  currentPrecipitation: number;
  avgHumidity7d: number;
  totalPrecipitation7d: number;
  minTemp7d: number;
  maxTemp7d: number;
  daily: DailyForecastPoint[];
}

export interface ClimateRiskAssessment {
  score: number; // 0-100
  level: Extract<RiskLevel, 'low' | 'medium' | 'high'>;
  label: string;
  summary: string;
  metrics: {
    primaryLabel: string;
    primaryValue: string;
  };
}

export interface CropClimateCompatibility {
  frostSafe: boolean;
  heatSafe: boolean;
  riskLevel: Extract<RiskLevel, 'low' | 'medium' | 'high'>;
  note: string;
}

interface CachedWeatherRecord {
  timestamp: number;
  data: WeatherForecastData;
}

const memoryCache = new Map<string, CachedWeatherRecord>();
const lastFetchAttemptMap = new Map<string, number>();

export function getWeatherCacheKey(latitude: number, longitude: number): string {
  return `${CACHE_STORAGE_PREFIX}${latitude.toFixed(2)}_${longitude.toFixed(2)}`;
}

/** Gece yarısından sonra dünün tahmini "bugün" gibi gösterilmesin */
const isSameDay = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString();

const isFresh = (timestamp: number, now: number) =>
  now - timestamp < WEATHER_CACHE_TTL_MS && isSameDay(timestamp, now);

function readFromCache(key: string, now: number): WeatherForecastData | null {
  const memEntry = memoryCache.get(key);
  if (memEntry && isFresh(memEntry.timestamp, now)) {
    return { ...memEntry.data, fromCache: true };
  }

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as CachedWeatherRecord;
      if (parsed && typeof parsed.timestamp === 'number' && isFresh(parsed.timestamp, now)) {
        memoryCache.set(key, parsed);
        return { ...parsed.data, fromCache: true };
      }
      window.localStorage.removeItem(key);
    } catch {
      return null;
    }
  }

  return null;
}

function writeToCache(key: string, data: WeatherForecastData, now: number): void {
  const record: CachedWeatherRecord = { timestamp: now, data };
  memoryCache.set(key, record);

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(key, JSON.stringify(record));
    } catch {
      // localStorage kotası doluysa bellek önbelleği ile devam edilir
    }
  }
}

export function clearWeatherCache(): void {
  memoryCache.clear();
  lastFetchAttemptMap.clear();
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const key = window.localStorage.key(i);
        if (key?.startsWith(CACHE_STORAGE_PREFIX)) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((key) => window.localStorage.removeItem(key));
    } catch {
      // Sessizce yoksay
    }
  }
}

interface OpenMeteoResponse {
  current?: {
    temperature_2m?: number;
    relative_humidity_2m?: number;
    precipitation?: number;
  };
  hourly?: {
    relative_humidity_2m?: number[];
  };
  daily?: {
    time?: string[];
    temperature_2m_min?: number[];
    temperature_2m_max?: number[];
    precipitation_sum?: number[];
    et0_fao_evapotranspiration?: number[];
  };
}

function normalizeOpenMeteoResponse(
  raw: OpenMeteoResponse,
  latitude: number,
  longitude: number,
  now: number
): WeatherForecastData {
  const times = raw.daily?.time ?? [];
  const mins = raw.daily?.temperature_2m_min ?? [];
  const maxs = raw.daily?.temperature_2m_max ?? [];
  const precips = raw.daily?.precipitation_sum ?? [];
  const et0s = raw.daily?.et0_fao_evapotranspiration ?? [];

  if (times.length === 0 || mins.length === 0 || maxs.length === 0) {
    throw new Error('Meteoroloji servisinden beklenen günlük tahmin verisi alınamadı.');
  }

  const daily: DailyForecastPoint[] = times.map((date, idx) => ({
    date,
    minTemp: Number((mins[idx] ?? 0).toFixed(1)),
    maxTemp: Number((maxs[idx] ?? 0).toFixed(1)),
    precipitationSum: Number((precips[idx] ?? 0).toFixed(1)),
    et0Evapotranspiration: Number((et0s[idx] ?? 3.5).toFixed(1)),
  }));

  const humidityValues = (raw.hourly?.relative_humidity_2m ?? []).filter((v) =>
    Number.isFinite(v)
  );
  const avgHumidity7d =
    humidityValues.length > 0
      ? Math.round(humidityValues.reduce((sum, val) => sum + val, 0) / humidityValues.length)
      : Math.round(raw.current?.relative_humidity_2m ?? 50);

  const totalPrecipitation7d = Number(
    daily.reduce((sum, d) => sum + d.precipitationSum, 0).toFixed(1)
  );
  const minTemp7d = Math.min(...daily.map((d) => d.minTemp));
  const maxTemp7d = Math.max(...daily.map((d) => d.maxTemp));

  return {
    latitude,
    longitude,
    fetchedAt: now,
    fromCache: false,
    currentTemp: Number((raw.current?.temperature_2m ?? daily[0].maxTemp).toFixed(1)),
    currentHumidity: Math.round(raw.current?.relative_humidity_2m ?? avgHumidity7d),
    currentPrecipitation: Number((raw.current?.precipitation ?? 0).toFixed(1)),
    avgHumidity7d,
    totalPrecipitation7d,
    minTemp7d,
    maxTemp7d,
    daily,
  };
}

export async function fetchWeatherForecast(
  latitude: number,
  longitude: number,
  options?: { forceRefresh?: boolean; fetchImpl?: typeof fetch; now?: number }
): Promise<WeatherForecastData> {
  const parsedCoords = coordinatesSchema.safeParse({ latitude, longitude });
  if (!parsedCoords.success) {
    throw new Error(parsedCoords.error.issues[0]?.message ?? 'Geçersiz koordinat bilgisi.');
  }

  const now = options?.now ?? Date.now();
  const key = getWeatherCacheKey(parsedCoords.data.latitude, parsedCoords.data.longitude);

  if (!options?.forceRefresh) {
    const cached = readFromCache(key, now);
    if (cached) return cached;
  } else {
    const lastAttempt = lastFetchAttemptMap.get(key);
    const cached = readFromCache(key, now);
    if (lastAttempt && now - lastAttempt < FORCE_REFRESH_COOLDOWN_MS && cached) {
      return cached;
    }
  }

  lastFetchAttemptMap.set(key, now);

  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', parsedCoords.data.latitude.toFixed(4));
  url.searchParams.set('longitude', parsedCoords.data.longitude.toFixed(4));
  url.searchParams.set('current', 'temperature_2m,relative_humidity_2m,precipitation');
  url.searchParams.set('hourly', 'relative_humidity_2m');
  url.searchParams.set(
    'daily',
    'temperature_2m_min,temperature_2m_max,precipitation_sum,et0_fao_evapotranspiration'
  );
  url.searchParams.set('timezone', 'auto');
  url.searchParams.set('forecast_days', '7');

  const fetchFn = options?.fetchImpl ?? fetch;
  const response = await fetchFn(url.toString());

  if (!response.ok) {
    throw new Error(`Hava durumu verisi alınamadı (HTTP ${response.status}). Lütfen daha sonra tekrar deneyin.`);
  }

  const payload = (await response.json()) as OpenMeteoResponse;
  const normalized = normalizeOpenMeteoResponse(
    payload,
    parsedCoords.data.latitude,
    parsedCoords.data.longitude,
    now
  );

  writeToCache(key, normalized, now);
  return normalized;
}

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function scoreToLevel(score: number): Extract<RiskLevel, 'low' | 'medium' | 'high'> {
  if (score >= 70) return 'high';
  if (score >= 30) return 'medium';
  return 'low';
}

/**
 * 7 günlük gece minimum sıcaklık tahminlerine göre Don Riski (0-100) hesaplar.
 */
export function calculateFrostRisk(daily: DailyForecastPoint[]): ClimateRiskAssessment {
  if (daily.length === 0) {
    return {
      score: 0,
      level: 'low',
      label: 'Veri Yok',
      summary: 'Don riski hesaplamak için sıcaklık verisi bekleniyor.',
      metrics: { primaryLabel: 'En Düşük Gece', primaryValue: '-' },
    };
  }

  const minTemp = Math.min(...daily.map((d) => d.minTemp));
  const frostDaysCount = daily.filter((d) => d.minTemp <= 2).length;

  let baseScore = 0;
  if (minTemp <= -5) {
    baseScore = 90 + Math.min(10, Math.abs(minTemp + 5) * 2);
  } else if (minTemp <= 0) {
    baseScore = 65 + ((0 - minTemp) / 5) * 25;
  } else if (minTemp <= 4) {
    baseScore = 25 + ((4 - minTemp) / 4) * 35;
  } else if (minTemp <= 8) {
    baseScore = ((8 - minTemp) / 4) * 20;
  }

  const durationBonus = Math.min(15, frostDaysCount * 4);
  const score = clampScore(baseScore + (minTemp <= 4 ? durationBonus : 0));
  const level = scoreToLevel(score);

  let label = 'Düşük Don Riski';
  let summary = 'Önümüzdeki 7 günde kritik gece donu beklenmiyor; ekim ve fide dikimi için güvenli.';

  if (level === 'high') {
    label = 'Yüksek Don Riski';
    summary = `Gece sıcaklığı ${minTemp}°C seviyesine düşüyor. Hassas fideleri örtü altına alın veya ekimi erteleyin.`;
  } else if (level === 'medium') {
    label = 'Orta Don Riski';
    summary = `Gece sıcaklığı ${minTemp}°C civarında seyrediyor; sabah kırağılarına karşı soğuğa dayanıklı türleri seçin.`;
  }

  return {
    score,
    level,
    label,
    summary,
    metrics: {
      primaryLabel: '7 Günlük Min. Sıcaklık',
      primaryValue: `${minTemp}°C`,
    },
  };
}

/**
 * 7 günlük yağış, bağıl nem ve sıcaklık/buharlaşma anomalisine göre Kuraklık Riski (0-100) hesaplar.
 */
export function calculateDroughtRisk(weather: WeatherForecastData): ClimateRiskAssessment {
  const totalPrecip = weather.totalPrecipitation7d;
  const avgHumidity = weather.avgHumidity7d;
  const avgMaxTemp =
    weather.daily.length > 0
      ? weather.daily.reduce((sum, d) => sum + d.maxTemp, 0) / weather.daily.length
      : weather.maxTemp7d;

  // Yağış eksikliği bileşeni (0-45 puan): 0 mm -> 45, >= 30 mm -> 0
  const precipRisk = Math.max(0, Math.min(45, ((30 - totalPrecip) / 30) * 45));

  // Düşük nem bileşeni (0-30 puan): <= 30% -> 30, >= 75% -> 0
  const humidityRisk = Math.max(0, Math.min(30, ((75 - avgHumidity) / 45) * 30));

  // Sıcaklık anomalisi / buharlaşma baskısı (0-25 puan): <= 18°C -> 0, >= 36°C -> 25
  const heatRisk = Math.max(0, Math.min(25, ((avgMaxTemp - 18) / 18) * 25));

  // Soğukta buharlaşma çok düşüktür; yağışsız bir kış haftası tarlayı kurutmaz.
  const cold = avgMaxTemp < 10;
  const rawScore = clampScore(precipRisk + humidityRisk + heatRisk);
  const score = cold ? Math.min(29, rawScore) : rawScore;
  const level = scoreToLevel(score);

  let label = 'Düşük Kuraklık Riski';
  let summary = cold
    ? 'Hava soğuk, buharlaşma düşük. Bu hafta kuraklık baskısı beklenmiyor.'
    : 'Yağış ve nem dengesi yeterli görünüyor; standart sulama planı uygulanabilir.';

  if (level === 'high') {
    label = 'Yüksek Kuraklık Riski';
    summary = `7 günlük toplam yağış ${totalPrecip} mm ve nem %${avgHumidity}. Düşük su ayak izli ve kuraklığa dayanıklı ürünlere öncelik verin.`;
  } else if (level === 'medium') {
    label = 'Orta Kuraklık Riski';
    summary = `Nem (%${avgHumidity}) ve yağış (${totalPrecip} mm) sınırlı. Damla sulama ve malçlama ile su kaybını azaltın.`;
  }

  return {
    score,
    level,
    label,
    summary,
    metrics: {
      primaryLabel: '7 Günlük Yağış / Nem',
      primaryValue: `${totalPrecip} mm • %${avgHumidity}`,
    },
  };
}

/**
 * Seçilen ürünün 7 günlük tahmin edilen en düşük/yüksek sıcaklıklara uyumluluğunu değerlendirir.
 */
export function evaluateCropClimateCompatibility(
  crop: Crop,
  weather: WeatherForecastData
): CropClimateCompatibility {
  const frostSafe = weather.minTemp7d >= crop.minTemp;
  const heatSafe = weather.maxTemp7d <= crop.maxTemp;

  if (!frostSafe && !heatSafe) {
    return {
      frostSafe,
      heatSafe,
      riskLevel: 'high',
      note: `Don (${crop.minTemp}°C) ve sıcaklık (${crop.maxTemp}°C) eşiği aşılıyor.`,
    };
  }
  if (!frostSafe) {
    return {
      frostSafe,
      heatSafe,
      riskLevel: 'high',
      note: `Gece ${weather.minTemp7d}°C bekleniyor (ürün eşiği: ${crop.minTemp}°C).`,
    };
  }
  if (!heatSafe) {
    return {
      frostSafe,
      heatSafe,
      riskLevel: 'medium',
      note: `Gündüz ${weather.maxTemp7d}°C sıcaklık stresi oluşturabilir.`,
    };
  }

  return {
    frostSafe,
    heatSafe,
    riskLevel: 'low',
    note: 'Önümüzdeki 7 günlük sıcaklık aralığına uyumlu.',
  };
}
