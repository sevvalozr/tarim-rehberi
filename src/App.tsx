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
  ArrowRight,
} from 'lucide-react';
import cropsData from '@/data/crops.json';
import type { Crop, WaterFootprintLevel } from '@/types/crop';
import type { FieldProfile } from '@/types/field';
import type { CropEconomicsPreset } from '@/types/financeIrrigation';
import type { BackupData } from '@/utils/backup';
import type { CustomEconomics } from '@/utils/customEconomics';
import { downloadJson } from '@/utils/downloadJson';
import {
  loadSavedBook,
  loadSavedEconomics,
  loadSavedTheme,
  saveBook,
  saveEconomics,
  saveTheme,
} from '@/utils/storage';
import {
  addField,
  getActiveField,
  removeField,
  renameField,
  updateActivePlanting,
  updateActiveProfile,
  type FieldBook,
} from '@/utils/fieldBook';
import { buildDecisionReport, buildReportFileName } from '@/utils/report';
import {
  BackupPanel,
  CropArt,
  DashboardLayout,
  EmptyState,
  ErrorBoundary,
  FieldProfileForm,
  FieldSwitcher,
  FilterPill,
  MetricCard,
  OverviewHero,
  RiskBadge,
  SkeletonCard,
  StatusAlert,
  TodayPanel,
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

const PrivacyModal = lazy(() =>
  import('@/components/PrivacyModal').then((m) => ({ default: m.PrivacyModal }))
);

const PrintReport = lazy(() =>
  import('@/components/PrintReport').then((m) => ({ default: m.PrintReport }))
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

const MODULE_DESCRIPTIONS: Record<string, string> = {
  field: 'Konum, toprak ve su bilgilerini düzenle',
  catalog: 'Ürünleri su ihtiyacına göre incele',
  climate: 'Don, kuraklık ve su ayak izi',
  rotation: 'Ekim nöbeti, kardeş bitki, yeşil gübre',
  calendar: 'Ekim/bakım takvimi ve hastalık uyarısı',
  finance: 'Kârlılık ve sulama planı',
};

const MODULE_COLORS: Record<string, string> = {
  field: 'bg-module-field',
  catalog: 'bg-module-catalog',
  climate: 'bg-module-climate',
  rotation: 'bg-module-rotation',
  calendar: 'bg-module-calendar',
  finance: 'bg-module-finance',
};

const MAX_WATER_NEED = Math.max(...CROPS.map((crop) => crop.waterNeedM3PerDecare));

function getWaterRiskLevel(level: WaterFootprintLevel) {
  if (level === 'Düşük') return 'low' as const;
  if (level === 'Orta') return 'medium' as const;
  return 'high' as const;
}

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [isDark, setIsDark] = useState<boolean>(() => loadSavedTheme());
  const [book, setBook] = useState<FieldBook>(() => loadSavedBook(DEFAULT_PROFILE));
  // Demo verisi tarlalardan ayrı tutulur; kaydedilmedikçe hiçbir yere yazılmaz.
  const [demoProfile, setDemoProfile] = useState<FieldProfile | null>(null);
  const activeField = getActiveField(book);
  const profile = demoProfile ?? activeField.profile;
  const [waterFilter, setWaterFilter] = useState<'Tümü' | WaterFootprintLevel>('Tümü');
  const [demoIndex, setDemoIndex] = useState<number>(0);
  const [demoLoadedMessage, setDemoLoadedMessage] = useState<string | null>(null);

  const [economics, setEconomics] = useState<CustomEconomics>(loadSavedEconomics);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [printing, setPrinting] = useState(false);

  useEffect(() => saveBook(book), [book]);
  useEffect(() => saveEconomics(economics), [economics]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    saveTheme(isDark);
  }, [isDark]);

  const closeDemo = useCallback(() => {
    setDemoProfile(null);
    setDemoLoadedMessage(null);
  }, []);

  const handleSaveProfile = useCallback(
    (next: FieldProfile) => {
      setBook((prev) => (demoProfile ? addField(prev, next) : updateActiveProfile(prev, next)));
      closeDemo();
    },
    [demoProfile, closeDemo]
  );

  const handleAddField = useCallback(() => {
    closeDemo();
    setBook((prev) => addField(prev, getActiveField(prev).profile));
    setActiveTab('field');
  }, [closeDemo]);

  const handleEconomicsChange = useCallback(
    (cropId: string, value: CropEconomicsPreset | null) =>
      setEconomics((prev) => {
        const next = { ...prev };
        if (value) next[cropId] = value;
        else delete next[cropId];
        return next;
      }),
    []
  );

  const handleRestore = (data: BackupData) => {
    closeDemo();
    setBook(data.book);
    setEconomics(data.economics);
    setIsDark(data.isDark);
  };

  const finishPrinting = useCallback(() => setPrinting(false), []);

  const handleLoadDemoProfile = useCallback(() => {
    const nextProfile = DEMO_PROFILES[demoIndex % DEMO_PROFILES.length];
    setDemoProfile(nextProfile);
    setDemoIndex((prev) => (prev + 1) % DEMO_PROFILES.length);
    setDemoLoadedMessage(
      `${nextProfile.city} / ${nextProfile.district} (${nextProfile.areaDecares} da, ${nextProfile.soilType}, pH ${nextProfile.soilPh}) örnek tarla verisi yüklendi.`
    );
  }, [demoIndex]);

  const handleExportReport = useCallback(() => {
    const report = buildDecisionReport(profile, CROPS);

    downloadJson(JSON.stringify(report, null, 2), buildReportFileName(profile));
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
      },
      {
        id: 'rotation',
        label: 'Münavebe & Komşu',
        shortLabel: 'Münavebe',
        icon: <RefreshCw className="h-5 w-5" />,
      },
      {
        id: 'calendar',
        label: 'Takvim & Hastalık',
        shortLabel: 'Takvim',
        icon: <CalendarDays className="h-5 w-5" />,
      },
      {
        id: 'finance',
        label: 'Maliyet & Sulama',
        shortLabel: 'Finans',
        icon: <Coins className="h-5 w-5" />,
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
      headerSubtitle={`${demoProfile ? 'Örnek Tarla' : activeField.name}: ${profile.city} / ${profile.district} • ${profile.areaDecares} da • ${profile.soilType} Toprak`}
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
      <Suspense fallback={null}>
        {privacyOpen && <PrivacyModal onClose={() => setPrivacyOpen(false)} />}
        {printing && (
          <PrintReport
            fieldName={demoProfile ? 'Örnek Tarla' : activeField.name}
            profile={profile}
            crops={CROPS}
            customEconomics={economics}
            onDone={finishPrinting}
          />
        )}
      </Suspense>

      {demoLoadedMessage && (
        <div className="mb-4">
          <StatusAlert
            variant="info"
            title="Hızlı Demo Modu Aktif"
            message={`${demoLoadedMessage} Kendi tarlalarınız değişmez. Bu bildirimi kapatınca tarlanıza dönersiniz; formu kaydederseniz demo yeni bir tarla olarak eklenir.`}
            onDismiss={closeDemo}
          />
        </div>
      )}

      {activeTab === 'overview' && (
        <OverviewHero
          fieldName={demoProfile ? 'Örnek Tarla' : activeField.name}
          place={`${profile.city}, ${profile.district}`}
          summary={`${profile.areaDecares} dekar ${profile.soilType.toLocaleLowerCase('tr-TR')} toprakta pH değerine uyan ${phCompatibleCount} ürün var.`}
          printing={printing}
          onPrint={() => setPrinting(true)}
          onExport={handleExportReport}
        />
      )}

      {activeTab === 'overview' && (
        <TodayPanel
          key={demoProfile ? 'demo' : activeField.id}
          profile={profile}
          crops={CROPS}
          planting={demoProfile ? undefined : activeField.planting}
          onPlantingChange={
            demoProfile
              ? undefined
              : (planting) => setBook((prev) => updateActivePlanting(prev, planting))
          }
          onNavigate={setActiveTab}
        />
      )}

      {!demoProfile && (
        <FieldSwitcher
          book={book}
          onSelect={(id) => setBook((prev) => ({ ...prev, activeId: id }))}
          onAdd={handleAddField}
          onRename={(id, name) => setBook((prev) => renameField(prev, id, name))}
          onRemove={(id) => setBook((prev) => removeField(prev, id))}
        />
      )}

      {/* key: başka sekmeye geçince hata ekranı sıfırlanır */}
      <ErrorBoundary key={activeTab}>
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <nav aria-label="Bölümler" className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            {navItems
              .filter((item) => item.id !== 'overview')
              .map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`group flex min-h-[132px] flex-col items-start justify-between gap-4 rounded-3xl p-4 text-left text-white transition-transform hover:-translate-y-0.5 motion-reduce:transform-none sm:p-5 [&_svg]:h-7 [&_svg]:w-7 ${MODULE_COLORS[item.id]}`}
                >
                  <span className="flex w-full items-center justify-between">
                    {item.icon}
                    <ArrowRight className="!h-5 !w-5" />
                  </span>
                  <span>
                    <span className="block text-base font-semibold leading-tight sm:text-lg">
                      {item.label}
                    </span>
                    <span className="mt-1 block text-sm leading-snug">
                      {MODULE_DESCRIPTIONS[item.id]}
                    </span>
                  </span>
                </button>
              ))}
          </nav>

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
            key={demoProfile ? 'demo' : activeField.id}
            initialProfile={profile}
            crops={CROPS}
            onSave={handleSaveProfile}
          />

          <StatusAlert
            variant="success"
            title="Verileriniz bu tarayıcıda saklanıyor"
            message="Tarlalarınız ve tema tercihiniz yalnızca bu cihazdaki tarayıcıda tutulur; tarayıcı verilerini temizlerseniz silinir. Tarla Profili sekmesinden yedek alabilirsiniz."
          />
        </div>
      )}

      {activeTab === 'field' && (
        <>
          <FieldProfileForm
            key={demoProfile ? 'demo' : activeField.id}
            initialProfile={profile}
            crops={CROPS}
            onSave={handleSaveProfile}
          />
          <BackupPanel data={{ book, economics, isDark }} onRestore={handleRestore} />
        </>
      )}

      {activeTab === 'catalog' && (
        <div className="space-y-6">
          <div className="module-head flex flex-wrap items-center justify-between gap-3 bg-module-catalog">
            <div>
              <h2>
                Tarım Ürünleri
              </h2>
              <p>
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
                  className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900"
                >
                  <div className="flex items-start gap-4">
                    <CropArt cropId={crop.id} className="h-20 w-20 rounded-2xl sm:h-24 sm:w-24" />
                    <div className="min-w-0 flex-1">
                      <span className="text-sm text-stone-600 dark:text-stone-400">
                        {crop.rotationGroup} • {crop.family}
                      </span>
                      <h3 className="mb-2 mt-0.5 text-lg font-bold leading-tight text-stone-900 dark:text-stone-50">
                        {crop.name}
                      </h3>
                      <RiskBadge
                        level={getWaterRiskLevel(crop.waterFootprint)}
                        label={`${crop.waterFootprint} Su`}
                        size="sm"
                      />
                    </div>
                  </div>

                  <p className="mt-4 flex justify-between gap-2 text-sm text-stone-600 dark:text-stone-400">
                    <span>Su ihtiyacı</span>
                    <strong className="text-stone-900 dark:text-stone-50">
                      {crop.waterNeedM3PerDecare} m³/da
                    </strong>
                  </p>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-sky-100 dark:bg-sky-950">
                    <div
                      className="h-full rounded-full bg-module-climate dark:bg-sky-400"
                      style={{ width: `${(crop.waterNeedM3PerDecare / MAX_WATER_NEED) * 100}%` }}
                    />
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-3 text-sm text-stone-600 dark:text-stone-400">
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
                    <div className="col-span-2">
                      <span>Dönem: {crop.sowingSeason}</span>
                    </div>
                  </div>

                  <p className="mt-3 text-sm text-stone-600 dark:text-stone-400">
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
          <CalendarDiseasePanel
            key={demoProfile ? 'demo' : activeField.id}
            profile={profile}
            crops={CROPS}
            planting={demoProfile ? undefined : activeField.planting}
          />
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
          <FinanceIrrigationPanel
            key={demoProfile ? 'demo' : activeField.id}
            profile={profile}
            crops={CROPS}
            planting={demoProfile ? undefined : activeField.planting}
            customEconomics={economics}
            onEconomicsChange={handleEconomicsChange}
          />
        </Suspense>
      )}

      </ErrorBoundary>

      <footer className="mt-8 border-t border-stone-200 pt-3 text-center dark:border-stone-800">
        <button
          type="button"
          onClick={() => setPrivacyOpen(true)}
          className="min-h-[44px] text-xs text-stone-600 underline dark:text-stone-400"
        >
          Kişisel verilerin korunması
        </button>
      </footer>
    </DashboardLayout>
  );
};

export default App;
