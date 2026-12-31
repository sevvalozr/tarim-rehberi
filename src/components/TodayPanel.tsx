import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, CloudRain, RefreshCw, Snowflake, Sun } from 'lucide-react';
import { fetchWeatherForecast, type WeatherForecastData } from '@/services/weatherService';
import type { Crop } from '@/types/crop';
import type { FieldProfile } from '@/types/field';
import type { Planting } from '@/utils/fieldBook';
import {
  buildTodayNotices,
  getFieldTask,
  getTodayForecast,
  toLocalIsoDate,
  type TodayNotice,
} from '@/utils/todayBrief';
import { CropArt } from './CropArt';

interface TodayPanelProps {
  profile: FieldProfile;
  crops: Crop[];
  planting?: Planting;
  /** Örnek tarlada verilmez; ekim kaydı bölümü gizlenir. */
  onPlantingChange?: (planting: Planting | undefined) => void;
  onNavigate: (tab: string) => void;
}

const NOTICE_ICON = { frost: Snowflake, rain: CloudRain, heat: Sun, calm: CheckCircle2 };
const NOTICE_COLOR: Record<TodayNotice['level'], string> = {
  high: 'bg-rose-100 text-rose-950 dark:bg-rose-950 dark:text-rose-50',
  medium: 'bg-amber-100 text-amber-950 dark:bg-amber-950 dark:text-amber-50',
  low: 'bg-emerald-100 text-emerald-950 dark:bg-emerald-950 dark:text-emerald-50',
};
const CONTROL =
  'mt-1 min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-base text-stone-900 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100';
const LINK =
  'min-h-[44px] text-left text-sm font-semibold text-agro-700 underline underline-offset-4 dark:text-agro-300';

const formatDate = (iso: string) => {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
};

const PlantingForm: React.FC<{
  crops: Crop[];
  today: string;
  initial?: Planting;
  onSave: (planting: Planting) => void;
  onCancel?: () => void;
}> = ({ crops, today, initial, onSave, onCancel }) => {
  const [cropId, setCropId] = useState(initial?.cropId ?? '');
  const [sowingDate, setSowingDate] = useState(initial?.sowingDate ?? today);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (cropId && sowingDate) onSave({ cropId, sowingDate });
      }}
      className="space-y-3"
    >
      <h3 className="text-base font-semibold">Bu tarlada ne ekili?</h3>
      <p className="text-sm text-stone-600 dark:text-stone-400">
        Ürünü ve ekim tarihini girin, sıradaki işi burada gösterelim.
      </p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <label className="text-sm font-medium">
          Ekili ürün
          <select required value={cropId} onChange={(e) => setCropId(e.target.value)} className={CONTROL}>
            <option value="">Seçin</option>
            {crops.map((crop) => (
              <option key={crop.id} value={crop.id}>
                {crop.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          Ekim tarihi
          <input
            required
            type="date"
            value={sowingDate}
            onChange={(e) => setSowingDate(e.target.value)}
            className={CONTROL}
          />
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          className="min-h-[44px] rounded-xl bg-agro-700 px-4 py-2 text-sm font-semibold text-white hover:bg-agro-800"
        >
          Ekimi Kaydet
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold text-stone-700 dark:text-stone-200"
          >
            Vazgeç
          </button>
        )}
      </div>
    </form>
  );
};

export const TodayPanel: React.FC<TodayPanelProps> = ({
  profile,
  crops,
  planting,
  onPlantingChange,
  onNavigate,
}) => {
  const { latitude, longitude } = profile;
  const hasLocation = latitude !== undefined && longitude !== undefined;
  const [weather, setWeather] = useState<WeatherForecastData | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    setWeather(null);
    setFailed(false);
    if (latitude === undefined || longitude === undefined) return;
    // Tarla değişince geç gelen eski yanıt yeni tarlanın havası gibi görünmemeli
    let stale = false;
    fetchWeatherForecast(latitude, longitude).then(
      (data) => !stale && setWeather(data),
      () => !stale && setFailed(true)
    );
    return () => {
      stale = true;
    };
  }, [latitude, longitude, attempt]);

  const now = new Date();
  const today = toLocalIsoDate(now);
  const crop = crops.find((item) => item.id === planting?.cropId);
  const forecast = weather ? getTodayForecast(weather, now) : undefined;
  const task = crop && planting ? getFieldTask(crop, planting.sowingDate, now, profile.city) : null;
  // "Ürünü koruyun" uyarısı yalnızca ürün tarladayken anlamlıdır.
  const inField =
    planting && planting.sowingDate <= today && (task?.state !== 'done' || crop?.id === 'yonca');
  const cropInField = inField ? crop : undefined;
  const notices = useMemo(
    () => (weather ? buildTodayNotices(weather, new Date(), cropInField) : []),
    [weather, cropInField]
  );

  return (
    <section
      aria-labelledby="today-title"
      className="mb-4 rounded-3xl border border-stone-200 bg-white p-5 text-stone-900 shadow-sm dark:border-stone-800 dark:bg-stone-900 dark:text-stone-50 sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 id="today-title" className="text-xl font-bold sm:text-2xl">
          Bugün tarlanda
        </h2>
        <p className="text-sm text-stone-600 dark:text-stone-400">
          {now.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' })}
        </p>
      </div>

      <div className={`mt-4 grid grid-cols-1 gap-6 ${onPlantingChange ? 'lg:grid-cols-[3fr_2fr]' : ''}`}>
        <div className="min-w-0">
          {!hasLocation && (
            <div>
              <p className="text-base">Hava durumunu gösterebilmek için tarlanın konumu gerekiyor.</p>
              <button type="button" className={LINK} onClick={() => onNavigate('field')}>
                Konumu gir
              </button>
            </div>
          )}

          {hasLocation && failed && (
            <div role="alert">
              <p className="text-base">Hava durumu alınamadı. İnternet bağlantınızı kontrol edin.</p>
              <button
                type="button"
                onClick={() => setAttempt((n) => n + 1)}
                className="mt-2 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-stone-300 px-4 py-2 text-sm font-semibold dark:border-stone-700"
              >
                <RefreshCw className="h-4 w-4" />
                Yeniden dene
              </button>
            </div>
          )}

          {hasLocation && !failed && !weather && (
            <div aria-busy="true" aria-label="Hava durumu yükleniyor" className="animate-pulse space-y-3">
              <div className="h-12 w-32 rounded-xl bg-stone-200 dark:bg-stone-800" />
              <div className="h-20 rounded-2xl bg-stone-200 dark:bg-stone-800" />
            </div>
          )}

          {weather && (
            <>
              <div className="flex flex-wrap items-end gap-x-5 gap-y-1">
                <p className="text-5xl font-bold leading-none tracking-tight">
                  {Math.round(weather.currentTemp)}°
                </p>
                <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
                  {forecast && (
                    <>
                      En düşük {Math.round(forecast.minTemp)}°, en yüksek {Math.round(forecast.maxTemp)}°
                      <br />
                      Yağış {forecast.precipitationSum.toLocaleString('tr-TR')} mm,{' '}
                    </>
                  )}
                  nem %{weather.currentHumidity}
                </p>
              </div>
              <ul className="mt-4 space-y-2">
                {notices.map((notice) => {
                  const Icon = NOTICE_ICON[notice.id];
                  return (
                    <li
                      key={notice.id}
                      className={`flex items-start gap-3 rounded-2xl p-4 ${NOTICE_COLOR[notice.level]}`}
                    >
                      <Icon className="mt-0.5 h-6 w-6 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-base font-semibold leading-snug">{notice.title}</p>
                        <p className="mt-1 text-sm">{notice.detail}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <button type="button" className={`${LINK} mt-1`} onClick={() => onNavigate('climate')}>
                7 günlük tahmini gör
              </button>
            </>
          )}
        </div>

        {onPlantingChange && (
          <div className="min-w-0 rounded-2xl bg-soil-100 p-4 dark:bg-stone-800 sm:p-5">
            {!crop || !task || !planting || editing ? (
              <PlantingForm
                crops={crops}
                today={today}
                initial={crop ? planting : undefined}
                onSave={(next) => {
                  onPlantingChange(next);
                  setEditing(false);
                }}
                onCancel={crop ? () => setEditing(false) : undefined}
              />
            ) : (
              <>
                <div className="flex items-start gap-4">
                  <CropArt cropId={crop.id} className="h-20 w-20 rounded-2xl" />
                  <div className="min-w-0">
                    <p className="text-sm text-stone-700 dark:text-stone-300">
                      {crop.name}, ekim {formatDate(planting.sowingDate)}
                    </p>
                    <h3 className="mt-1 text-lg font-bold leading-tight">
                      {task.state !== 'done'
                        ? task.stage.title
                        : crop.id === 'yonca'
                          ? 'Biçim dönemi'
                          : 'Hasat dönemi geçti'}
                    </h3>
                    <p className="mt-1 text-sm font-semibold text-agro-800 dark:text-agro-300">
                      {task.state === 'now' && `Şu an zamanı, ${formatDate(task.stage.endDate)} tarihine kadar`}
                      {task.state === 'next' &&
                        `${task.daysLeft} gün sonra, ${formatDate(task.stage.startDate)}`}
                      {task.state === 'done' &&
                        (crop.id === 'yonca'
                          ? 'Çiçeklerin yaklaşık %10\'u açınca biçin'
                          : 'Yeni ekimi girebilirsiniz')}
                    </p>
                  </div>
                </div>
                {task.state !== 'done' && (
                  <p className="mt-3 text-sm">
                    {task.stage.id === 'sowing'
                      ? notices.some((notice) => notice.level === 'high')
                        ? 'Hava uyarısı var, ekimden önce takvimdeki öneriye bakın. '
                        : ''
                      : `${task.stage.statusNote.replace(/\.$/, '')}. `}
                    {task.alsoNow &&
                      `Aynı dönemde: ${task.alsoNow.title.toLocaleLowerCase('tr-TR')}. `}
                    Tarihler tahminidir, tarlanın durumuna göre karar verin.
                  </p>
                )}
                <div className="mt-1 flex flex-wrap gap-x-5">
                  <button type="button" className={LINK} onClick={() => onNavigate('calendar')}>
                    Tüm takvim
                  </button>
                  <button type="button" className={LINK} onClick={() => setEditing(true)}>
                    Ekimi değiştir
                  </button>
                  <button type="button" className={LINK} onClick={() => onPlantingChange(undefined)}>
                    Ekimi kaldır
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
