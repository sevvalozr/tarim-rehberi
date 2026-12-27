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
  LogIn,
  LogOut,
  Printer,
  UserRound,
} from 'lucide-react';
import cropsData from '@/data/crops.json';
import type { Crop, WaterFootprintLevel } from '@/types/crop';
import type { FieldProfile } from '@/types/field';
import {
  loadGuestChoice,
  loadSavedBook,
  loadSavedTheme,
  saveGuestChoice,
} from '@/utils/storage';
import {
  addField,
  getActiveField,
  removeField,
  renameField,
  updateActiveProfile,
  type FieldBook,
} from '@/utils/fieldBook';
import { useAuth } from '@/hooks/useAuth';
import { useSettingsSync } from '@/hooks/useSettingsSync';
import { buildDecisionReport, buildReportFileName } from '@/utils/report';
import {
  DashboardLayout,
  EmptyState,
  FieldProfileForm,
  FieldSwitcher,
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

const AuthModal = lazy(() =>
  import('@/components/AuthModal').then((m) => ({ default: m.AuthModal }))
);

const AccountModal = lazy(() =>
  import('@/components/AccountModal').then((m) => ({ default: m.AccountModal }))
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

const AUTH_BUTTON =
  'flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 transition-colors hover:bg-stone-100 disabled:opacity-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700 sm:text-sm';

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

  const [authOpen, setAuthOpen] = useState<boolean>(() => !loadGuestChoice());
  const [signingOut, setSigningOut] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [printing, setPrinting] = useState(false);
  const { user, ready, recovery, endRecovery, signOut, deleteAccount } = useAuth();
  const sync = useSettingsSync({
    userId: user?.id ?? null,
    book,
    isDark,
    setBook,
    setIsDark,
    fallback: DEFAULT_PROFILE,
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  useEffect(() => {
    if (user) setAuthOpen(false);
  }, [user]);

  const handleContinueAsGuest = useCallback(() => {
    saveGuestChoice();
    setAuthOpen(false);
  }, []);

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

  const handleDeleteAccount = async () => {
    await sync.flush();
    await deleteAccount();
    setAccountOpen(false);
    closeDemo();
  };

  const finishPrinting = useCallback(() => setPrinting(false), []);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await sync.flush();
      await signOut();
      closeDemo();
    } finally {
      setSigningOut(false);
    }
  };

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

    const blob = new Blob([JSON.stringify(report, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = buildReportFileName(profile);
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
        <>
        <button
          type="button"
          onClick={handleLoadDemoProfile}
          className="flex min-h-[44px] items-center gap-2 rounded-xl border border-agro-200 bg-agro-50 px-3 py-2 text-xs font-semibold text-agro-800 transition-colors hover:bg-agro-100 dark:border-agro-800 dark:bg-agro-900/40 dark:text-agro-300 dark:hover:bg-agro-900/70 sm:px-3.5 sm:text-sm"
        >
          <Sparkles className="h-4 w-4 shrink-0" />
          <span className="hidden sm:inline">Örnek Tarla Verisi Yükle</span>
          <span className={user ? 'sr-only sm:hidden' : 'sm:hidden'}>Demo Yükle</span>
        </button>
        {user ? (
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setAccountOpen(true)}
              className="flex min-h-[44px] min-w-0 items-center gap-1.5 rounded-xl px-1 text-xs font-semibold text-stone-700 underline-offset-2 hover:underline dark:text-stone-200"
              title={`Hesabım: ${user.email}`}
            >
              <UserRound className="h-4 w-4 shrink-0" />
              <span className="max-w-[9rem] truncate">{user.fullName || user.email}</span>
            </button>
            <button type="button" onClick={handleSignOut} disabled={signingOut} className={AUTH_BUTTON}>
              <LogOut className="h-4 w-4 shrink-0" />
              Çıkış Yap
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => setAuthOpen(true)} className={AUTH_BUTTON}>
            <LogIn className="h-4 w-4 shrink-0" />
            Giriş Yap
          </button>
        )}
        </>
      }
    >
      <Suspense fallback={null}>
        {recovery ? (
          <AuthModal key="recovery" recovery onClose={endRecovery} onShowPrivacy={() => setPrivacyOpen(true)} />
        ) : (
          ready &&
          !user &&
          authOpen && (
            <AuthModal onClose={handleContinueAsGuest} onShowPrivacy={() => setPrivacyOpen(true)} />
          )
        )}
        {user && accountOpen && (
          <AccountModal
            user={user}
            onClose={() => setAccountOpen(false)}
            onDelete={handleDeleteAccount}
            onShowPrivacy={() => setPrivacyOpen(true)}
          />
        )}
        {privacyOpen && <PrivacyModal onClose={() => setPrivacyOpen(false)} />}
        {printing && (
          <PrintReport
            fieldName={demoProfile ? 'Örnek Tarla' : activeField.name}
            profile={profile}
            crops={CROPS}
            onDone={finishPrinting}
          />
        )}
      </Suspense>

      {(sync.status === 'load-error' || sync.status === 'save-error') && (
        <div className="mb-4 space-y-2">
          <StatusAlert
            variant="error"
            title="Bulut senkronizasyonu başarısız"
            message={
              sync.status === 'load-error'
                ? 'Kayıtlı profiliniz alınamadı. Bu durumda yaptığınız değişiklikler kaydedilmez.'
                : 'Son değişiklikleriniz veritabanına kaydedilemedi.'
            }
          />
          <button type="button" onClick={sync.retry} className={AUTH_BUTTON}>
            Tekrar Dene
          </button>
        </div>
      )}

      {sync.status === 'loading' && (
        <p role="status" className="mb-4 text-sm text-stone-600 dark:text-stone-400">
          Kayıtlı profiliniz yükleniyor...
        </p>
      )}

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

      {!demoProfile && (
        <FieldSwitcher
          book={book}
          onSelect={(id) => setBook((prev) => ({ ...prev, activeId: id }))}
          onAdd={handleAddField}
          onRename={(id, name) => setBook((prev) => renameField(prev, id, name))}
          onRemove={(id) => setBook((prev) => removeField(prev, id))}
        />
      )}

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <StatusAlert
            variant="success"
            title={user ? 'Verileriniz hesabınızda saklanıyor' : 'Verileriniz bu tarayıcıda saklanıyor'}
            message={
              user
                ? 'Tarlalarınız ve tema tercihiniz hesabınızda saklanır; tüm analiz modülleri profil değişiklikleriyle anlık senkronize çalışır.'
                : 'Tarlalarınız ve tema tercihiniz tarayıcıda saklanır; tüm analiz modülleri profil değişiklikleriyle anlık senkronize çalışır.'
            }
          />

          <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-stone-900 dark:text-stone-50">
                  Karar Destek Modüllerine Hızlı Erişim &amp; Raporlama
                </h2>
                <p className="text-xs text-stone-600 dark:text-stone-400">
                  Aktif tarla profiliniz için analiz modüllerine geçin, raporu yazdırın veya veri olarak indirin.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setPrinting(true)}
                  disabled={printing}
                  className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-agro-700 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-agro-800"
                >
                  <Printer className="h-4 w-4" />
                  Raporu Yazdır / PDF
                </button>
                <button type="button" onClick={handleExportReport} className={AUTH_BUTTON}>
                  <Download className="h-4 w-4" />
                  Karar Raporu İndir (JSON)
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {navItems
                .filter((item) => item.id !== 'overview')
                .map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className="flex min-h-[44px] items-center gap-3 rounded-xl border border-stone-200 bg-stone-50 px-3 py-3 text-left text-stone-700 transition-colors hover:border-agro-500 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:border-agro-500"
                  >
                    <span className="shrink-0 text-agro-700 dark:text-agro-400">{item.icon}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">{item.label}</span>
                      <span className="block text-xs text-stone-600 dark:text-stone-400">
                        {MODULE_DESCRIPTIONS[item.id]}
                      </span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </button>
                ))}
            </div>
          </section>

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
        </div>
      )}

      {activeTab === 'field' && (
        <FieldProfileForm
            key={demoProfile ? 'demo' : activeField.id}
          initialProfile={profile}
          crops={CROPS}
          onSave={handleSaveProfile}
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

                  <div className="mt-4 grid grid-cols-2 gap-3 text-xs text-stone-600 dark:text-stone-400">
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
                  </div>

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
