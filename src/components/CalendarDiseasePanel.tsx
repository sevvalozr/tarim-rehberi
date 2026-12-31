import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bug,
  CalendarDays,
  CheckCircle2,
  FlaskConical,
  Pickaxe,
  RefreshCw,
  ShieldAlert,
  Sprout,
  Wheat,
} from 'lucide-react';
import type { Crop } from '@/types/crop';
import type { FieldProfile } from '@/types/field';
import type { CareStageType, HarvestBasis } from '@/types/calendar';
import {
  fetchWeatherForecast,
  type WeatherForecastData,
} from '@/services/weatherService';
import {
  evaluateDiseaseWarnings,
  generateCropCareSchedule,
} from '@/utils/calendarDiseaseEngine';
import { formatDateRange, getCropPeriod } from '@/utils/cropPeriods';
import type { Planting } from '@/utils/fieldBook';
import { toLocalIsoDate } from '@/utils/todayBrief';
import { FilterPill } from './FilterPill';
import { MetricCard } from './MetricCard';
import { RiskBadge } from './RiskBadge';
import { SkeletonCard } from './SkeletonCard';
import { StatusAlert } from './StatusAlert';

interface CalendarDiseasePanelProps {
  profile: FieldProfile;
  crops: Crop[];
  /** Tarladaki ekim kaydı; takvim bu ürün ve tarihle açılır */
  planting?: Planting;
}

type SectionFilter = 'all' | 'calendar' | 'disease';

const HARVEST_BASIS_LABEL: Record<HarvestBasis, string> = {
  observed: 'İl gözlemi',
  'other-provinces': 'Başka illerin gözlemi',
  publication: 'Araştırma yayını',
  days: 'Tahmin',
};

const FALLBACK_COORDS = { latitude: 37.7167, longitude: 33.55 };

function getTodayIsoDate(): string {
  return toLocalIsoDate(new Date());
}

function getStageIcon(stageId: CareStageType) {
  switch (stageId) {
    case 'sowing':
      return <CalendarDays className="h-5 w-5" />;
    case 'germination':
      return <Sprout className="h-5 w-5" />;
    case 'fertilization':
      return <FlaskConical className="h-5 w-5" />;
    case 'hoeing':
      return <Pickaxe className="h-5 w-5" />;
    case 'harvest':
      return <Wheat className="h-5 w-5" />;
  }
}

export const CalendarDiseasePanel: React.FC<CalendarDiseasePanelProps> = ({
  profile,
  crops,
  planting,
}) => {
  const latitude = profile.latitude ?? FALLBACK_COORDS.latitude;
  const longitude = profile.longitude ?? FALLBACK_COORDS.longitude;

  const [selectedCropId, setSelectedCropId] = useState<string>(
    planting?.cropId ?? crops[0]?.id ?? 'nohut'
  );
  const [plannedSowingDate, setPlannedSowingDate] = useState<string>(
    planting?.sowingDate ?? getTodayIsoDate
  );
  const [applyAutoShift, setApplyAutoShift] = useState<boolean>(
    // Yapılmış ekim ertelenemez
    !planting || planting.sowingDate > getTodayIsoDate()
  );
  const [sectionFilter, setSectionFilter] = useState<SectionFilter>('all');

  const [weather, setWeather] = useState<WeatherForecastData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadWeather = useCallback(
    async (forceRefresh = false) => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchWeatherForecast(latitude, longitude, {
          forceRefresh,
        });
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

  const selectedCrop = useMemo(
    () => crops.find((c) => c.id === selectedCropId) ?? crops[0],
    [crops, selectedCropId]
  );

  const schedule = useMemo(
    () =>
      generateCropCareSchedule(
        selectedCrop,
        plannedSowingDate,
        weather,
        applyAutoShift,
        profile.city
      ),
    [selectedCrop, plannedSowingDate, weather, applyAutoShift, profile.city]
  );
  const harvestStage = schedule.stages[schedule.stages.length - 1];
  const sources = getCropPeriod(selectedCrop.id).sources;
  const isPast = schedule.shift.reasonType === 'past';
  const shiftUnknown = !weather || schedule.shift.reasonType === 'out-of-range';

  const today = getTodayIsoDate();
  // Tarlada olmayan ürün için hastalık uyarısı verilmez.
  const absence =
    schedule.effectiveSowingDate > today
      ? 'henüz ekilmedi'
      : harvestStage.endDate < today && !getCropPeriod(selectedCrop.id).perennial
        ? 'hasat dönemi geçti'
        : null;
  const diseaseWarnings = useMemo(
    () => (weather && !absence ? evaluateDiseaseWarnings(weather, selectedCrop) : []),
    [weather, selectedCrop, absence]
  );

  const highestRisk = diseaseWarnings[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 module-head bg-module-calendar sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-stone-900 dark:text-stone-50">
              Dinamik Ekim/Bakım Takvimi &amp; Hastalık Erken Uyarısı
            </h2>
            {weather && (
              <RiskBadge
                level={weather.fromCache ? 'info' : 'low'}
                label={
                  weather.fromCache ? 'Önbellek (3 saat)' : 'Canlı Open-Meteo'
                }
                size="sm"
              />
            )}
          </div>
          <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
            {profile.city} / {profile.district} meteoroloji çıktısı doğrudan
            kullanılarak haftalık bakım planı ve hastalık riski hesaplanır.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadWeather(true)}
          disabled={loading}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-4 py-2 text-sm font-semibold text-stone-700 transition-colors hover:border-agro-500 hover:text-agro-700 disabled:opacity-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:border-agro-500"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Tahmini Yenile</span>
        </button>
      </div>

      {error && (
        <StatusAlert
          variant="error"
          title="Meteoroloji Verisi Alınamadı"
          message={`${error} Takvim varsayılan tarihlerle gösteriliyor; hastalık analizi için bağlantıyı kontrol edip yeniden deneyebilirsiniz.`}
        />
      )}

      <div className="grid grid-cols-1 gap-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm md:grid-cols-3 dark:border-stone-800 dark:bg-stone-900">
        <div>
          <label
            htmlFor="phase4-crop-select"
            className="block text-xs font-semibold uppercase tracking-wide text-stone-600 dark:text-stone-400"
          >
            Takip Edilecek Ürün
          </label>
          <select
            id="phase4-crop-select"
            value={selectedCrop.id}
            onChange={(e) => setSelectedCropId(e.target.value)}
            className="mt-1.5 w-full min-h-[44px] rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm font-medium text-stone-900 focus:border-agro-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
          >
            {crops.map((crop) => (
              <option key={crop.id} value={crop.id}>
                {crop.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="phase4-sowing-date"
            className="block text-xs font-semibold uppercase tracking-wide text-stone-600 dark:text-stone-400"
          >
            Planlanan Ekim Tarihi
          </label>
          <input
            id="phase4-sowing-date"
            type="date"
            value={plannedSowingDate}
            onChange={(e) => e.target.value && setPlannedSowingDate(e.target.value)}
            className="mt-1.5 w-full min-h-[44px] rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm font-medium text-stone-900 focus:border-agro-500 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
          />
        </div>

        <div className="flex items-end">
          <label className="flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-stone-200 bg-stone-50 px-4 py-2 text-sm font-medium text-stone-800 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200">
            <span>Akıllı Hava Ötelemesi</span>
            <input
              type="checkbox"
              checked={applyAutoShift}
              onChange={(e) => setApplyAutoShift(e.target.checked)}
              className="h-4 w-4 accent-agro-600"
            />
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Etkili Ekim Tarihi"
          value={formatDateRange(schedule.effectiveSowingDate, schedule.effectiveSowingDate)}
          subtitle={
            schedule.shift.shouldShift && applyAutoShift
              ? `Planlanan: ${formatDateRange(schedule.plannedSowingDate, schedule.plannedSowingDate)}`
              : selectedCrop.sowingSeason
          }
          icon={<CalendarDays className="h-5 w-5" />}
          riskLevel={schedule.shift.shouldShift || schedule.sowingNote ? 'medium' : 'low'}
          riskLabel={
            schedule.sowingNote
              ? 'Dönem Dışı'
              : schedule.shift.shouldShift
                ? `+${schedule.shift.shiftDays} Gün ${applyAutoShift ? 'Ötelendi' : 'Öneriliyor'}`
                : 'Tarih Uygun'
          }
        />
        <MetricCard
          title={harvestStage.title}
          value={formatDateRange(harvestStage.startDate, harvestStage.endDate)}
          subtitle={`Ekimden yaklaşık ${schedule.totalWeeks} hafta sonra`}
          icon={<Wheat className="h-5 w-5" />}
          riskLevel={schedule.harvestBasis === 'days' ? 'info' : 'low'}
          riskLabel={HARVEST_BASIS_LABEL[schedule.harvestBasis]}
        />
        <MetricCard
          title="Hava Öteleme Uyarısı"
          value={
            schedule.shift.shouldShift
              ? `+${schedule.shift.shiftDays} Gün`
              : isPast
                ? 'Gerekmiyor'
                : shiftUnknown
                  ? 'Belli Değil'
                  : 'Yok'
          }
          subtitle={
            schedule.shift.shouldShift
              ? `Etkilenen: ${schedule.shift.affectedActions.join(', ')}`
              : isPast
                ? 'Ekim yapılmış'
                : shiftUnknown
                  ? 'Tahmin ekim gününü kapsamıyor'
                  : 'Soğuk veya aşırı yağış yok'
          }
          icon={<ShieldAlert className="h-5 w-5" />}
          riskLevel={shiftUnknown ? 'info' : schedule.shift.severity}
          riskLabel={
            schedule.shift.shouldShift ? 'Öteleme Önerisi' : isPast ? 'Ekildi' : shiftUnknown ? 'Bekleniyor' : 'Güvenli'
          }
        />
        <MetricCard
          title="Hastalık / Zararlı Riski"
          value={highestRisk ? highestRisk.riskLabel : absence ? 'Uyarı yok' : 'Bekleniyor'}
          subtitle={
            weather
              ? `Nem %${Math.round(Math.max(weather.avgHumidity7d, weather.currentHumidity))} • ${weather.currentTemp.toFixed(1)}°C`
              : 'Hava verisi bekleniyor'
          }
          icon={<Bug className="h-5 w-5" />}
          riskLevel={highestRisk ? highestRisk.riskLevel : 'info'}
          riskLabel={highestRisk ? highestRisk.category : absence ? 'Tarlada değil' : 'Analiz'}
        />
      </div>

      {schedule.sowingNote && (
        <StatusAlert
          variant="warning"
          title="Olağan Ekim Döneminin Dışında"
          message={schedule.sowingNote}
        />
      )}

      {/* Dönemi dışındaki ekimi birkaç gün ötelemek çözüm değildir; yalnızca dönem uyarısı gösterilir */}
      {!schedule.sowingNote && <StatusAlert
        variant={
          schedule.shift.shouldShift
            ? schedule.shift.severity === 'high'
              ? 'error'
              : 'warning'
            : shiftUnknown || isPast
              ? 'info'
              : 'success'
        }
        title={schedule.shift.title}
        message={schedule.shift.message}
      />}

      <div className="flex flex-wrap gap-2">
        <FilterPill
          label="Tümü"
          active={sectionFilter === 'all'}
          onClick={() => setSectionFilter('all')}
        />
        <FilterPill
          label="Haftalık Bakım Takvimi"
          active={sectionFilter === 'calendar'}
          onClick={() => setSectionFilter('calendar')}
        />
        <FilterPill
          label={`Hastalık & Zararlı Uyarısı (${diseaseWarnings.length})`}
          active={sectionFilter === 'disease'}
          onClick={() => setSectionFilter('disease')}
        />
      </div>

      {(sectionFilter === 'all' || sectionFilter === 'calendar') && (
        <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-stone-900 dark:text-stone-50">
                Haftalık Ekim ve Bakım Zaman Çizelgesi
              </h3>
              <p className="text-xs text-stone-600 dark:text-stone-400">
                {selectedCrop.name} için ekimden hasada kadar yapılacak işler.
              </p>
            </div>
            <RiskBadge
              level="info"
              label={`Toplam ${schedule.totalWeeks} Hafta`}
              size="sm"
            />
          </div>

          <ol className="relative space-y-5 border-l-2 border-agro-200 pl-6 dark:border-agro-900">
            {schedule.stages.map((stage) => (
              <li key={stage.id} className="relative">
                <span className="absolute -left-[35px] flex h-8 w-8 items-center justify-center rounded-full border-2 border-agro-500 bg-white text-agro-700 shadow-sm dark:bg-stone-900 dark:text-agro-400">
                  {getStageIcon(stage.id)}
                </span>

                <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-4 dark:border-stone-800 dark:bg-stone-800/50">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-agro-100 px-2.5 py-0.5 text-xs font-bold text-agro-800 dark:bg-agro-900/50 dark:text-agro-300">
                        {stage.weekNumber}. Hafta
                      </span>
                      <h4 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                        {stage.title}
                      </h4>
                    </div>
                    <span className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                      {formatDateRange(stage.startDate, stage.endDate)}
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-stone-600 dark:text-stone-400">
                    {stage.description}
                  </p>
                  <p className="mt-1.5 text-xs font-medium text-agro-700 dark:text-agro-400">
                    Not: {stage.statusNote}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <details className="mt-4 text-xs text-stone-700 dark:text-stone-300">
            <summary className="flex min-h-[44px] cursor-pointer items-center font-semibold">
              Tarihler nereden geliyor?
            </summary>
            <p className="max-w-prose leading-relaxed">
              Tarihler yol göstericidir. Yükselti, çeşit ve yılın havası dönemleri kaydırabilir;
              gübre ve ilaç kararı için ziraat mühendisinize danışın.
              {sources.length === 0 &&
                ' Bu ürün için resmî bir dönem bulunamadı, tarihler yalnızca gün sayısına göre hesaplandı.'}
            </p>
            {sources.length > 0 && (
              <ul className="mt-2 space-y-1">
                {sources.map((source) => (
                  <li key={source.label}>
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block py-1 underline"
                    >
                      {source.label}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </details>
        </section>
      )}

      {(sectionFilter === 'all' || sectionFilter === 'disease') && (
        <section className="space-y-4">
          <div>
            <h3 className="text-base font-bold text-stone-900 dark:text-stone-50">
              Hava Durumu Kaynaklı Hastalık ve Zararlı Erken Uyarısı
            </h3>
            <p className="text-xs text-stone-600 dark:text-stone-400">
              Bağıl nem, sıcaklık ve 7 günlük yağış eşiklerine göre erken önlem
              ve biyolojik/kültürel mücadele önerileri.
            </p>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <SkeletonCard />
              <SkeletonCard />
            </div>
          ) : absence ? (
            <StatusAlert
              variant="info"
              title="Şu an hastalık uyarısı yok"
              message={`Seçtiğiniz ekim tarihine göre ${selectedCrop.name}: ${absence}. Uyarılar ürün tarladayken gösterilir.`}
            />
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {diseaseWarnings.map((warning) => (
                <article
                  key={warning.id}
                  className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-stone-400">
                        {warning.category} • {warning.triggerSummary}
                      </span>
                      <h4 className="mt-1 text-base font-bold text-stone-900 dark:text-stone-50">
                        {warning.name}
                      </h4>
                    </div>
                    <RiskBadge
                      level={warning.riskLevel}
                      label={warning.riskLabel}
                    />
                  </div>

                  <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
                    {warning.description}
                  </p>
                  <p className="mt-1.5 text-xs font-medium text-agro-700 dark:text-agro-400">
                    {warning.cropSpecificNote}
                  </p>

                  <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5 dark:border-stone-800 dark:bg-stone-800/40">
                      <h5 className="text-xs font-bold uppercase tracking-wide text-stone-800 dark:text-stone-200">
                        Erken Önlemler
                      </h5>
                      <ul className="mt-2 space-y-1.5 text-xs text-stone-600 dark:text-stone-300">
                        {warning.earlyPrevention.map((item) => (
                          <li key={item} className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-agro-600" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5 dark:border-stone-800 dark:bg-stone-800/40">
                      <h5 className="text-xs font-bold uppercase tracking-wide text-stone-800 dark:text-stone-200">
                        Biyolojik &amp; Kültürel Mücadele
                      </h5>
                      <ul className="mt-2 space-y-1.5 text-xs text-stone-600 dark:text-stone-300">
                        {warning.biologicalAndCulturalControl.map((item) => (
                          <li key={item} className="flex items-start gap-2">
                            <Sprout className="mt-0.5 h-3.5 w-3.5 shrink-0 text-agro-600" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
