import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CloudRain,
  CloudSun,
  Droplets,
  RefreshCw,
  Snowflake,
  Sun,
} from 'lucide-react';
import type { Crop } from '@/types/crop';
import type { FieldProfile } from '@/types/field';
import {
  calculateDroughtRisk,
  calculateFrostRisk,
  fetchWeatherForecast,
  type WeatherForecastData,
} from '@/services/weatherService';
import { describeDay } from '@/utils/cropPeriods';
import { MetricCard } from './MetricCard';
import { RiskBadge } from './RiskBadge';
import { SkeletonCard } from './SkeletonCard';
import { StatusAlert } from './StatusAlert';
import { WaterFootprintFilter } from './WaterFootprintFilter';

interface ClimateRiskPanelProps {
  profile: FieldProfile;
  crops: Crop[];
}

const FALLBACK_COORDS = { latitude: 37.7167, longitude: 33.55 };

export const ClimateRiskPanel: React.FC<ClimateRiskPanelProps> = ({ profile, crops }) => {
  const latitude = profile.latitude ?? FALLBACK_COORDS.latitude;
  const longitude = profile.longitude ?? FALLBACK_COORDS.longitude;
  const usingFallbackCoords = profile.latitude === undefined || profile.longitude === undefined;

  const [weather, setWeather] = useState<WeatherForecastData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadWeather = useCallback(
    async (forceRefresh = false) => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchWeatherForecast(latitude, longitude, { forceRefresh });
        setWeather(data);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Meteoroloji verisi alınırken beklenmeyen bir hata oluştu.';
        setError(message);
      } finally {
        setLoading(false);
      }
    },
    [latitude, longitude]
  );

  useEffect(() => {
    void loadWeather(false);
  }, [loadWeather]);

  const frostRisk = useMemo(
    () => (weather ? calculateFrostRisk(weather.daily) : null),
    [weather]
  );

  const droughtRisk = useMemo(
    () => (weather ? calculateDroughtRisk(weather) : null),
    [weather]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 module-head bg-module-climate sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-stone-900 dark:text-stone-50">
              İklim, Don & Kuraklık Risk Analizi
            </h2>
            {weather && (
              <RiskBadge
                level={weather.fromCache ? 'info' : 'low'}
                label={weather.fromCache ? 'Önbellek (3 saat)' : 'Canlı Open-Meteo'}
                size="sm"
              />
            )}
          </div>
          <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
            {profile.city} / {profile.district} ({latitude.toFixed(2)}°K, {longitude.toFixed(2)}°D)
            {usingFallbackCoords && ' • Varsayılan bölge koordinatı kullanılıyor'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadWeather(true)}
          disabled={loading}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-4 py-2 text-sm font-semibold text-stone-700 transition-colors hover:border-agro-500 hover:text-agro-700 disabled:opacity-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:border-agro-500"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Veriyi Yenile</span>
        </button>
      </div>

      {error && (
        <StatusAlert
          variant="error"
          title="Meteoroloji Verisi Alınamadı"
          message={`${error} İnternet bağlantınızı kontrol edip "Veriyi Yenile" butonunu kullanabilirsiniz.`}
        />
      )}

      {loading && !weather && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
        </div>
      )}

      {weather && frostRisk && droughtRisk && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard
              title="Anlık Hava Durumu"
              value={`${weather.currentTemp}°C`}
              subtitle={`Bağıl Nem: %${weather.currentHumidity}`}
              icon={<CloudSun className="h-5 w-5" />}
            />

            <MetricCard
              title="Don Riski Skoru"
              value={`${frostRisk.score}`}
              unit="/ 100"
              subtitle={`${frostRisk.metrics.primaryLabel}: ${frostRisk.metrics.primaryValue}`}
              icon={<Snowflake className="h-5 w-5" />}
              riskLevel={frostRisk.level}
              riskLabel={frostRisk.label}
            />

            <MetricCard
              title="Kuraklık Riski Skoru"
              value={`${droughtRisk.score}`}
              unit="/ 100"
              subtitle={droughtRisk.metrics.primaryValue}
              icon={<Sun className="h-5 w-5" />}
              riskLevel={droughtRisk.level}
              riskLabel={droughtRisk.label}
            />

            <MetricCard
              title="7 Günlük Toplam Yağış"
              value={`${weather.totalPrecipitation7d}`}
              unit="mm"
              subtitle={`Ort. Nem: %${weather.avgHumidity7d}`}
              icon={<CloudRain className="h-5 w-5" />}
              riskLevel={weather.totalPrecipitation7d >= 15 ? 'low' : 'medium'}
              riskLabel={weather.totalPrecipitation7d >= 15 ? 'Yeterli Yağış' : 'Sınırlı Yağış'}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <StatusAlert
              variant={
                frostRisk.level === 'high'
                  ? 'error'
                  : frostRisk.level === 'medium'
                  ? 'warning'
                  : 'success'
              }
              title={`Don Riski Değerlendirmesi (${frostRisk.score}/100)`}
              message={frostRisk.summary}
            />
            <StatusAlert
              variant={
                droughtRisk.level === 'high'
                  ? 'error'
                  : droughtRisk.level === 'medium'
                  ? 'warning'
                  : 'success'
              }
              title={`Kuraklık Riski Değerlendirmesi (${droughtRisk.score}/100)`}
              message={droughtRisk.summary}
            />
          </div>

          <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-stone-900 dark:text-stone-50">
                7 Günlük Mikro-İklim Özeti
              </h3>
              <span className="text-xs text-stone-500 dark:text-stone-400">
                Gece Min / Gündüz Max / Yağış
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
              {weather.daily.map((day) => {
                const isFrostDay = day.minTemp <= 2;
                return (
                  <div
                    key={day.date}
                    className={`rounded-xl border p-3 text-center ${
                      isFrostDay
                        ? 'border-rose-200 bg-rose-50/70 dark:border-rose-800/70 dark:bg-rose-950/30'
                        : 'border-stone-200 bg-stone-50/70 dark:border-stone-800 dark:bg-stone-950/40'
                    }`}
                  >
                    <p className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                      {describeDay(day.date).date}
                    </p>
                    <p className="text-xs text-stone-600 dark:text-stone-400">
                      {describeDay(day.date).weekday}
                    </p>
                    <p className="mt-1.5 text-sm font-bold text-stone-900 dark:text-stone-50">
                      {day.minTemp}° / {day.maxTemp}°
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1 text-xs text-sky-700 dark:text-sky-400">
                      <Droplets className="h-3 w-3" />
                      {day.precipitationSum} mm
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}

      <WaterFootprintFilter
        crops={crops}
        defaultWaterSource={profile.waterSource}
        weather={weather}
      />
    </div>
  );
};
