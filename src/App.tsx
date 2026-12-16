import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  MapPinned,
  Wheat,
  CloudSunRain,
  Droplets,
  Thermometer,
  FlaskConical,
  Sprout,
  RefreshCw,
  CalendarDays,
  Coins,
  Sparkles,
  Download,
  ArrowRight,
} from 'lucide-react';
import cropsData from '@/data/crops.json';
import type { Crop, WaterFootprintLevel } from '@/types/crop';
import type { FieldProfile } from '@/types/field';
import {
  loadSavedProfile,
  loadSavedTheme,
  saveProfile,
  saveTheme,
} from '@/utils/storage';
import {
  DashboardLayout,
  EmptyState,
  FieldProfileForm,
  FilterPill,
  MetricCard,
  RiskBadge,
  SkeletonCard,
  StatusAlert,
  type NavItem,
} from '@/components';

const ClimateRiskPanel = lazy(() =>
  import('@/components/ClimateRiskPanel').then((m) => ({ default: m.ClimateRiskPanel }))
);

const CropRotationPanel = lazy(() =>
  import('@/components/CropRotationPanel').then((m) => ({ default: m.CropRotationPanel }))
);

const CalendarDiseasePanel = lazy(() =>
  import('@/components/CalendarDiseasePanel').then((m) => ({ default: m.CalendarDiseasePanel }))
);

const FinanceIrrigationPanel = lazy(() =>
  import('@/components/FinanceIrrigationPanel').then((m) => ({
    default: m.FinanceIrrigationPanel,
  }))
);

const CROPS = cropsData as unknown as Crop[];

const DEFAULT_PROFILE: FieldProfile = {
  city: 'Konya',
  district: 'Karapınar',
  latitude: 37.7167,
  longitude: 33.55,
  areaDecares: 45,
  soilType: 'Kireçli',
  soilPh: 7.4,
  waterSource: 'Kısıtlı Su',
  previousCropId: 'bugday',
};

const DEMO_PROFILES: FieldProfile[] = [
  {
    city: 'Adana',
    district: 'Seyhan',
    latitude: 36.9914,
    longitude: 35.3308,
    areaDecares: 120,
    soilType: 'Killi',
    soilPh: 7.1,
    waterSource: 'Damla Sulama',
    previousCropId: 'bugday',
  },
  {
    city: 'Manisa',
    district: 'Salihli',
    latitude: 38.4833,
    longitude: 28.1333,
    areaDecares: 80,
    soilType: 'Tınlı',
    soilPh: 6.8,
    waterSource: 'Kanal / Gölet',
    previousCropId: 'misir',
  },
  DEFAULT_PROFILE,
];

const WATER_FILTERS: Array<'Tümü' | WaterFootprintLevel> = [
  'Tümü',
  'Düşük',
  'Orta',
  'Yüksek',
];

function getWaterRiskLevel(level: WaterFootprintLevel) {
  if (level === 'Düşük') return 'low' as const;
  if (level === 'Orta') return 'medium' as const;
  return 'high' as const;
}

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [isDark, setIsDark] = useState<boolean>(() => loadSavedTheme());
  const [profile, setProfile] = useState<FieldProfile>(() =>
    loadSavedProfile(DEFAULT_PROFILE)
  );
  const [waterFilter, setWaterFilter] = useState<'Tümü' | WaterFootprintLevel>('Tümü');
  const [demoIndex, setDemoIndex] = useState<number>(0);
  const [demoLoadedMessage, setDemoLoadedMessage] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    saveTheme(isDark);
  }, [isDark]);

  useEffect(() => {
    saveProfile(profile);
  }, [profile]);

  const handleLoadDemoProfile = useCallback(() => {
    const nextProfile = DEMO_PROFILES[demoIndex % DEMO_PROFILES.length];
    setProfile(nextProfile);
    setDemoIndex((prev) => (prev + 1) % DEMO_PROFILES.length);
    setDemoLoadedMessage(
      `${nextProfile.city} / ${nextProfile.district} (${nextProfile.areaDecares} da, ${nextProfile.soilType}, pH ${nextProfile.soilPh}) örnek tarla verisi yüklendi.`
    );
  }, [demoIndex]);

  const handleExportReport = useCallback(() => {
    const compatibleCrops = CROPS.filter(
      (crop) =>
        profile.soilPh >= crop.phRange[0] && profile.soilPh <= crop.phRange[1]
    ).map((crop) => ({
      id: crop.id,
      name: crop.name,
      rotationGroup: crop.rotationGroup,
      waterFootprint: crop.waterFootprint,
      waterNeedM3PerDecare: crop.waterNeedM3PerDecare,
    }));

    const report = {
      generatedAt: new Date().toISOString(),
      app: 'TarımRehberi DSS',
      fieldProfile: profile,
      phCompatibleCropCount: compatibleCrops.length,
      compatibleCrops,
    };

    const blob = new Blob([JSON.stringify(report, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tarla-karar-raporu-${profile.city.toLowerCase()}-${profile.district.toLowerCase()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }, [profile]);

  const navItems: NavItem[] = useMemo(
    () => [
      {
        id: 'overview',
        label: 'Genel Bakış',
        shortLabel: 'Özet',
        icon: <LayoutDashboard className="h-5 w-5" />,
      },
      {
        id: 'field',
        label: 'Tarla Profili',
        shortLabel: 'Tarla',
        icon: <MapPinned className="h-5 w-5" />,
      },
      {
        id: 'catalog',
        label: 'Ürün Veri Seti',
        shortLabel: 'Ürünler',
        icon: <Wheat className="h-5 w-5" />,
        badge: String(CROPS.length),
      },
      {
        id: 'climate',
        label: 'İklim & Risk',
        shortLabel: 'İklim',
        icon: <CloudSunRain className="h-5 w-5" />,
        badge: 'Faz 2',
      },
      {
        id: 'rotation',
        label: 'Münavebe & Komşu',
        shortLabel: 'Münavebe',
        icon: <RefreshCw className="h-5 w-5" />,
        badge: 'Faz 3',
      },
      {
        id: 'calendar',
        label: 'Takvim & Hastalık',
        shortLabel: 'Takvim',
        icon: <CalendarDays className="h-5 w-5" />,
        badge: 'Faz 4',
      },
      {
        id: 'finance',
        label: 'Maliyet & Sulama',
        shortLabel: 'Finans',
        icon: <Coins className="h-5 w-5" />,
        badge: 'Faz 5',
      },
    ],
    []
  );

  const filteredCrops = useMemo(() => {
    if (waterFilter === 'Tümü') return CROPS;
    return CROPS.filter((crop) => crop.waterFootprint === waterFilter);
  }, [waterFilter]);

  const phCompatibleCount = useMemo(
    () =>
      CROPS.filter(
        (crop) =>
          profile.soilPh >= crop.phRange[0] && profile.soilPh <= crop.phRange[1]
      ).length,
    [profile.soilPh]
  );

  return (
    <DashboardLayout
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      isDark={isDark}
      onToggleTheme={() => setIsDark((prev) => !prev)}
      headerSubtitle={`${profile.city} / ${profile.district} • ${profile.areaDecares} da • ${profile.soilType} Toprak`}
      headerActions={
        <button
          type="button"
          onClick={handleLoadDemoProfile}
          className="flex min-h-[44px] items-center gap-2 rounded-xl border border-agro-200 bg-agro-50 px-3 py-2 text-xs font-semibold text-agro-800 transition-colors hover:bg-agro-100 dark:border-agro-800 dark:bg-agro-900/40 dark:text-agro-300 dark:hover:bg-agro-900/70 sm:px-3.5 sm:text-sm"
        >
          <Sparkles className="h-4 w-4 shrink-0" />
          <span className="hidden sm:inline">Örnek Tarla Verisi Yükle</span>
          <span className="sm:hidden">Demo Yükle</span>
        </button>
      }
    >
      {demoLoadedMessage && (
        <div className="mb-4">
          <StatusAlert
            variant="info"
            title="Hızlı Demo Modu Aktif"
            message={demoLoadedMessage}
            onDismiss={() => setDemoLoadedMessage(null)}
          />
        </div>
      )}

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <StatusAlert
            variant="success"
            title="Faz 7: Veri Kalıcılığı, Çapraz Modül Senkronizasyonu ve Raporlama Aktif"
            message="Tarla profiliniz ve tema tercihiniz tarayıcıda güvenle saklanır; tüm analiz modülleri profil değişiklikleriyle anlık senkronize çalışır."
          />

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900">
            <div>
              <h2 className="text-sm font-bold text-stone-900 dark:text-stone-50">
                Karar Destek Modüllerine Hızlı Erişim &amp; Raporlama
              </h2>
              <p className="text-xs text-stone-600 dark:text-stone-400">
                Aktif tarla profiliniz için analiz modüllerine geçin veya JSON özet raporu indirin.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('climate')}
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-700 transition-colors hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
              >
                İklim &amp; Risk
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('rotation')}
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-700 transition-colors hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
              >
                Münavebe
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('finance')}
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-700 transition-colors hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
              >
                Finans &amp; Sulama
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleExportReport}
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-agro-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-agro-700"
              >
                <Download className="h-4 w-4" />
                Karar Raporu İndir
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard
              title="Kayıtlı Tarla Alanı"
              value={profile.areaDecares}
              unit="da"
              subtitle={`${profile.city}, ${profile.district}`}
              icon={<MapPinned className="h-5 w-5" />}
            />
            <MetricCard
              title="Toprak pH & Yapısı"
              value={profile.soilPh.toFixed(1)}
              unit="pH"
              subtitle={`${profile.soilType} toprak`}
              icon={<FlaskConical className="h-5 w-5" />}
              riskLevel={profile.soilPh >= 6.0 && profile.soilPh <= 7.8 ? 'low' : 'medium'}
              riskLabel={
                profile.soilPh >= 6.0 && profile.soilPh <= 7.8 ? 'Dengeli pH' : 'Sınır pH'
              }
            />
            <MetricCard
              title="Su Kaynağı"
              value={profile.waterSource}
              subtitle="Mevcut sulama altyapısı"
              icon={<Droplets className="h-5 w-5" />}
              riskLevel={
                profile.waterSource === 'Kısıtlı Su' ||
                profile.waterSource === 'Yağmura Dayalı (Kuru)'
                  ? 'medium'
                  : 'low'
              }
              riskLabel={
                profile.waterSource === 'Kısıtlı Su' ||
                profile.waterSource === 'Yağmura Dayalı (Kuru)'
                  ? 'Tasarruf Öncelikli'
                  : 'Sulama Uygun'
              }
            />
            <MetricCard
              title="pH Uyumlu Ürün"
              value={`${phCompatibleCount} / ${CROPS.length}`}
              subtitle="Katalogdaki uyumlu ürün sayısı"
              icon={<Sprout className="h-5 w-5" />}
              riskLevel="low"
              riskLabel="Veri Hazır"
            />
          </div>

          <FieldProfileForm
            initialProfile={profile}
            crops={CROPS}
            onSave={setProfile}
          />
        </div>
      )}

      {activeTab === 'field' && (
        <FieldProfileForm
          initialProfile={profile}
          crops={CROPS}
          onSave={setProfile}
        />
      )}

      {activeTab === 'catalog' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-stone-900 dark:text-stone-50">
                Temel Tarım Ürünleri Veri Seti
              </h2>
              <p className="text-sm text-stone-600 dark:text-stone-400">
                Sıcaklık eşikleri, su ayak izi, pH aralığı, münavebe grubu ve kardeş bitkiler.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {WATER_FILTERS.map((filter) => (
                <FilterPill
                  key={filter}
                  label={filter === 'Tümü' ? 'Tümü' : `${filter} Su`}
                  active={waterFilter === filter}
                  onClick={() => setWaterFilter(filter)}
                />
              ))}
            </div>
          </div>

          {filteredCrops.length === 0 ? (
            <EmptyState
              icon={<Wheat className="h-7 w-7" />}
              title="Seçili filtreye uygun ürün bulunamadı"
              description="Farklı bir su ayak izi filtresi seçerek kataloğu görüntüleyebilirsiniz."
              actionLabel="Tüm Ürünleri Göster"
              onAction={() => setWaterFilter('Tümü')}
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredCrops.map((crop) => (
                <article
                  key={crop.id}
                  className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wide text-agro-700 dark:text-agro-400">
                        {crop.rotationGroup} • {crop.family}
                      </span>
                      <h3 className="mt-1 text-base font-bold text-stone-900 dark:text-stone-50">
                        {crop.name}
                      </h3>
                    </div>
                    <RiskBadge
                      level={getWaterRiskLevel(crop.waterFootprint)}
                      label={`${crop.waterFootprint} Su`}
                      size="sm"
                    />
                  </div>

                  <dl className="mt-4 grid grid-cols-2 gap-3 text-xs text-stone-600 dark:text-stone-400">
                    <div className="flex items-center gap-1.5">
                      <Thermometer className="h-4 w-4 text-agro-600" />
                      <span>
                        Sıcaklık: {crop.minTemp}°C / {crop.maxTemp}°C
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <FlaskConical className="h-4 w-4 text-agro-600" />
                      <span>
                        pH: {crop.phRange[0]} - {crop.phRange[1]}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Droplets className="h-4 w-4 text-agro-600" />
                      <span>{crop.waterNeedM3PerDecare} m³/da</span>
                    </div>
                    <div>
                      <span>Dönem: {crop.sowingSeason}</span>
                    </div>
                  </dl>

                  <p className="mt-3 text-xs text-stone-600 dark:text-stone-400">
                    <strong className="text-stone-800 dark:text-stone-200">Kardeş Bitkiler:</strong>{' '}
                    {crop.companionPlants.join(', ')}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'climate' && (
        <Suspense
          fallback={
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <SkeletonCard />
              <SkeletonCard />
            </div>
          }
        >
          <ClimateRiskPanel profile={profile} crops={CROPS} />
        </Suspense>
      )}

      {activeTab === 'rotation' && (
        <Suspense
          fallback={
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </div>
          }
        >
          <CropRotationPanel profile={profile} crops={CROPS} />
        </Suspense>
      )}

      {activeTab === 'calendar' && (
        <Suspense
          fallback={
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <SkeletonCard />
              <SkeletonCard />
            </div>
          }
        >
          <CalendarDiseasePanel profile={profile} crops={CROPS} />
        </Suspense>
      )}

      {activeTab === 'finance' && (
        <Suspense
          fallback={
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <SkeletonCard />
              <SkeletonCard />
            </div>
          }
        >
          <FinanceIrrigationPanel profile={profile} crops={CROPS} />
        </Suspense>
      )}
    </DashboardLayout>
  );
};

export default App;
