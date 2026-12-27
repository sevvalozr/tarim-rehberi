import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Calculator,
  CheckCircle2,
  CloudRain,
  Coins,
  Droplets,
  RefreshCw,
  Scale,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type { Crop } from '@/types/crop';
import type { FieldProfile } from '@/types/field';
import type { CustomEconomics } from '@/utils/customEconomics';
import type {
  CostBreakdown,
  CropEconomicsPreset,
  CropGrowthStage,
  IrrigationMethod,
} from '@/types/financeIrrigation';
import {
  fetchWeatherForecast,
  type WeatherForecastData,
} from '@/services/weatherService';
import {
  COST_LABELS,
  CROP_ECONOMICS_NOTE,
  CROP_ECONOMICS_PRESETS,
  GROWTH_STAGE_META,
  calculateSmartIrrigation,
  compareCropsProfitability,
  getCropEconomicsPreset,
  needsCostInput,
  simulateCropFinance,
} from '@/utils/financeIrrigationEngine';
import { AmountInput } from './AmountInput';
import { FilterPill } from './FilterPill';
import { MetricCard } from './MetricCard';
import { RiskBadge } from './RiskBadge';
import { SkeletonCard } from './SkeletonCard';
import { StatusAlert } from './StatusAlert';

interface FinanceIrrigationPanelProps {
  profile: FieldProfile;
  crops: Crop[];
  customEconomics: CustomEconomics;
  /** null: ürünün hazır değerlerine dön */
  onEconomicsChange: (cropId: string, value: CropEconomicsPreset | null) => void;
}

type SectionTab = 'all' | 'finance' | 'irrigation';

const FALLBACK_COORDS = { latitude: 37.7167, longitude: 33.55 };

const COST_BAR_COLORS: Record<keyof CostBreakdown, string> = {
  seedCostPerDecare: 'bg-emerald-500',
  fertilizerCostPerDecare: 'bg-amber-500',
  pesticideCostPerDecare: 'bg-rose-500',
  irrigationCostPerDecare: 'bg-sky-500',
  laborCostPerDecare: 'bg-violet-500',
};

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('tr-TR', {
    maximumFractionDigits: 0,
  }).format(Math.round(value));
}

function formatDateShort(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}.${parts[1]}`;
}

export const FinanceIrrigationPanel: React.FC<FinanceIrrigationPanelProps> = ({
  profile,
  crops,
  customEconomics,
  onEconomicsChange,
}) => {
  const latitude = profile.latitude ?? FALLBACK_COORDS.latitude;
  const longitude = profile.longitude ?? FALLBACK_COORDS.longitude;

  const [sectionTab, setSectionTab] = useState<SectionTab>('all');
  const [selectedCropId, setSelectedCropId] = useState<string>(
    crops[0]?.id ?? 'nohut'
  );

  const selectedCrop = useMemo(
    () => crops.find((c) => c.id === selectedCropId) ?? crops[0],
    [crops, selectedCropId]
  );

  const economics = useMemo(
    () => customEconomics[selectedCrop.id] ?? getCropEconomicsPreset(selectedCrop.id),
    [customEconomics, selectedCrop.id]
  );
  const isCustom = selectedCrop.id in customEconomics;
  const costMissing = needsCostInput(selectedCrop.id, customEconomics);
  const sources = CROP_ECONOMICS_PRESETS[selectedCrop.id]?.sources;
  const {
    costs,
    expectedYieldKgPerDecare: expectedYield,
    marketPricePerKg: marketPrice,
  } = economics;
  const [showComparison, setShowComparison] = useState<boolean>(true);

  const [growthStage, setGrowthStage] = useState<CropGrowthStage>('flowering');
  const [irrigationMethod, setIrrigationMethod] =
    useState<IrrigationMethod>('drip');

  const [weather, setWeather] = useState<WeatherForecastData | null>(null);
  const [loadingWeather, setLoadingWeather] = useState<boolean>(true);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  const loadWeather = useCallback(
    async (forceRefresh = false) => {
      setLoadingWeather(true);
      setWeatherError(null);
      try {
        const data = await fetchWeatherForecast(latitude, longitude, {
          forceRefresh,
        });
        setWeather(data);
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Meteoroloji verisi alınırken beklenmeyen bir hata oluştu.';
        setWeatherError(msg);
      } finally {
        setLoadingWeather(false);
      }
    },
    [latitude, longitude]
  );

  useEffect(() => {
    void loadWeather(false);
  }, [loadWeather]);

  const financeResult = useMemo(
    () =>
      simulateCropFinance(
        selectedCrop,
        profile.areaDecares,
        costs,
        expectedYield,
        marketPrice
      ),
    [selectedCrop, profile.areaDecares, costs, expectedYield, marketPrice]
  );

  const cropComparisons = useMemo(
    () =>
      compareCropsProfitability(
        crops.filter((crop) => !needsCostInput(crop.id, customEconomics)),
        profile.areaDecares,
        customEconomics
      ),
    [crops, profile.areaDecares, customEconomics]
  );

  const cropsWithoutCost = crops.filter((crop) => needsCostInput(crop.id, customEconomics));

  const maxComparisonProfit = useMemo(() => {
    const positives = cropComparisons.map((c) => Math.max(0, c.netProfitPerDecare));
    return Math.max(1, ...positives);
  }, [cropComparisons]);

  const irrigationResult = useMemo(() => {
    if (!weather) return null;
    return calculateSmartIrrigation(
      selectedCrop,
      profile.areaDecares,
      growthStage,
      weather.daily,
      irrigationMethod
    );
  }, [weather, selectedCrop, profile.areaDecares, growthStage, irrigationMethod]);

  const updateEconomics = (change: Partial<CropEconomicsPreset>) =>
    onEconomicsChange(selectedCrop.id, { ...economics, ...change });

  const costFormRef = useRef<HTMLDivElement>(null);
  const focusCostForm = () => {
    costFormRef.current?.scrollIntoView({ block: 'center' });
    costFormRef.current?.querySelector('input')?.focus({ preventScroll: true });
  };

  const resetPresets = () => onEconomicsChange(selectedCrop.id, null);

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900">
        <div>
          <h2 className="text-lg font-bold text-stone-900 dark:text-stone-50">
            Maliyet/Gelir Simülatörü & Akıllı Sulama Hesaplayıcı
          </h2>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            {profile.areaDecares} da tarla için dekar bazlı kârlılık, başabaş noktası ve hava tahminli sulama optimizasyonu.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Ürün seçimi"
            value={selectedCrop.id}
            onChange={(e) => setSelectedCropId(e.target.value)}
            className="rounded-xl border border-stone-300 bg-white min-h-[44px] px-3 py-2 text-sm font-medium text-stone-800 focus:border-agro-600 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
          >
            {crops.map((crop) => (
              <option key={crop.id} value={crop.id}>
                {crop.name}
              </option>
            ))}
          </select>

          <div className="flex flex-wrap gap-2">
            <FilterPill
              label="Tümü"
              active={sectionTab === 'all'}
              onClick={() => setSectionTab('all')}
            />
            <FilterPill
              label="Maliyet & Gelir"
              active={sectionTab === 'finance'}
              onClick={() => setSectionTab('finance')}
            />
            <FilterPill
              label="Akıllı Sulama"
              active={sectionTab === 'irrigation'}
              onClick={() => setSectionTab('irrigation')}
            />
          </div>
        </div>
      </div>

      {/* SECTION 1: FINANCE SIMULATOR */}
      {(sectionTab === 'all' || sectionTab === 'finance') && (
        <section className="space-y-5">
          {/* Top KPI MetricCards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              title="Toplam Girdi Maliyeti"
              value={`${formatCurrency(financeResult.totalCostPerDecare)} ₺`}
              unit="/ da"
              subtitle={`Tarla Toplamı: ${formatCurrency(financeResult.totalCostForField)} ₺`}
              icon={<Calculator className="h-5 w-5" />}
            />
            <MetricCard
              title="Tahmini Brüt Gelir"
              value={`${formatCurrency(financeResult.grossRevenuePerDecare)} ₺`}
              unit="/ da"
              subtitle={`Tarla Toplamı: ${formatCurrency(financeResult.grossRevenueForField)} ₺`}
              icon={<Coins className="h-5 w-5" />}
            />
            <MetricCard
              title="Tahmini Net Kâr"
              value={costMissing ? '—' : `${formatCurrency(financeResult.netProfitPerDecare)} ₺`}
              unit={costMissing ? undefined : '/ da'}
              subtitle={
                costMissing
                  ? 'Hesap için kendi maliyetlerinizi girin'
                  : `Tarla Toplamı: ${formatCurrency(financeResult.netProfitForField)} ₺`
              }
              icon={<TrendingUp className="h-5 w-5" />}
              action={
                costMissing ? { label: 'Maliyetleri gir', onClick: focusCostForm } : undefined
              }
              riskLevel={
                costMissing
                  ? undefined
                  : financeResult.profitabilityStatus === 'profitable'
                  ? 'low'
                  : financeResult.profitabilityStatus === 'marginal'
                    ? 'medium'
                    : 'high'
              }
              riskLabel={
                costMissing
                  ? undefined
                  : financeResult.profitabilityStatus === 'profitable'
                  ? `%${financeResult.profitMarginPercent.toFixed(0)} Marj`
                  : financeResult.profitabilityStatus === 'marginal'
                    ? 'Düşük Marj'
                    : 'Zarar Riski'
              }
            />
            <MetricCard
              title="Başabaş Noktası"
              value={costMissing ? '—' : `${financeResult.breakEvenYieldKgPerDecare.toFixed(0)} kg`}
              unit={costMissing ? undefined : '/ da'}
              subtitle={
                costMissing
                  ? 'Maliyet girilince hesaplanır'
                  : `Başabaş Fiyat: ${financeResult.breakEvenPricePerKg.toFixed(2)} ₺/kg`
              }
              icon={<Scale className="h-5 w-5" />}
              riskLevel={
                costMissing
                  ? undefined
                  : expectedYield >= financeResult.breakEvenYieldKgPerDecare
                  ? 'low'
                  : 'high'
              }
              riskLabel={
                costMissing
                  ? undefined
                  : expectedYield >= financeResult.breakEvenYieldKgPerDecare
                  ? 'Eşik Üstü'
                  : 'Eşik Altı'
              }
            />
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Input Form */}
            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900 lg:col-span-7">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-base font-bold text-stone-900 dark:text-stone-50">
                  Dekar Bazlı Gider & Verim Parametreleri
                </h3>
                <button
                  type="button"
                  onClick={resetPresets}
                  disabled={!isCustom}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-100 disabled:opacity-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Varsayılana Dön
                </button>
              </div>

              <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                {costMissing
                  ? 'Bu ürünün maliyetleri tahmindir, kaynak bulunamadı. Kutulara kendi maliyetlerinizi yazın, sonra "Kârı hesapla" düğmesine basın.'
                  : isCustom
                  ? 'Bu ürün için sizin girdiğiniz değerler kullanılıyor. Değerler bu tarayıcıda saklanır, karşılaştırmaya ve rapora yansır.'
                  : CROP_ECONOMICS_NOTE}
              </p>

              {sources && (
                <details className="mb-3 text-xs text-stone-700 dark:text-stone-300">
                  <summary className="flex min-h-[44px] cursor-pointer items-center font-semibold">
                    Hazır değerlerin kaynakları
                  </summary>
                  <ul className="space-y-1">
                    {(
                      [
                        ['Verim', sources.yield],
                        ['Fiyat', sources.price],
                        ['Maliyet', sources.cost],
                      ] as const
                    ).map(([name, source]) => (
                      <li key={name}>
                        {name}:{' '}
                        {source ? (
                          <a href={source.url} target="_blank" rel="noreferrer" className="inline-block py-1 underline">
                            {source.label}
                          </a>
                        ) : (
                          'Tahmin, kaynak bulunamadı'
                        )}
                      </li>
                    ))}
                  </ul>
                </details>
              )}

              <div ref={costFormRef} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(Object.keys(COST_LABELS) as Array<keyof CostBreakdown>).map(
                  (key) => (
                    <label key={key} className="block text-xs">
                      <span className="font-medium text-stone-700 dark:text-stone-300">
                        {COST_LABELS[key]} (₺/da)
                      </span>
                      <AmountInput
                        step={50}
                        value={costs[key]}
                        onChange={(amount) => updateEconomics({ costs: { ...costs, [key]: amount } })}
                      />
                    </label>
                  )
                )}

                <label className="block text-xs">
                  <span className="font-medium text-stone-700 dark:text-stone-300">
                    Ortalama Verim (kg/da)
                  </span>
                  <AmountInput
                    step={10}
                    value={expectedYield}
                    onChange={(amount) => updateEconomics({ expectedYieldKgPerDecare: amount })}
                  />
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-stone-700 dark:text-stone-300">
                    Piyasa Birim Fiyatı (₺/kg)
                  </span>
                  <AmountInput
                    step={0.5}
                    value={marketPrice}
                    onChange={(amount) => updateEconomics({ marketPricePerKg: amount })}
                  />
                </label>
              </div>

              {costMissing && (
                <button
                  type="button"
                  onClick={() => updateEconomics({ costConfirmed: true })}
                  className="mt-4 min-h-[44px] w-full rounded-xl bg-agro-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-agro-800"
                >
                  Maliyetlerim bunlar, kârı hesapla
                </button>
              )}
            </div>

            {/* Cost Breakdown Bar */}
            <div className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900 lg:col-span-5">
              <div>
                <h3 className="text-base font-bold text-stone-900 dark:text-stone-50">
                  Maliyet Dağılımı
                </h3>
                <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
                  Yatırım Geri Dönüşü (ROI):{' '}
                  <strong className="text-stone-900 dark:text-stone-100">
                    {costMissing ? '—' : `%${financeResult.roiPercent.toFixed(1)}`}
                  </strong>
                </p>

                {/* Stacked CSS Bar */}
                <div className="mt-4 flex h-4 w-full overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800">
                  {financeResult.costShares.map((item) => (
                    <div
                      key={item.key}
                      style={{ width: `${item.percent}%` }}
                      title={`${item.label}: %${item.percent.toFixed(1)}`}
                      className={`${COST_BAR_COLORS[item.key]} transition-all duration-300`}
                    />
                  ))}
                </div>

                <ul className="mt-4 space-y-2.5">
                  {financeResult.costShares.map((item) => (
                    <li
                      key={item.key}
                      className="flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${COST_BAR_COLORS[item.key]}`}
                        />
                        <span className="text-stone-700 dark:text-stone-300">
                          {item.label}
                        </span>
                      </div>
                      <span className="font-semibold text-stone-900 dark:text-stone-100">
                        {formatCurrency(item.amountPerDecare)} ₺ (%{item.percent.toFixed(0)})
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {!costMissing && (
                <div className="mt-5 rounded-xl bg-stone-50 p-3 text-xs text-stone-600 dark:bg-stone-800/70 dark:text-stone-300">
                Başabaş için dekardan en az{' '}
                <strong>{financeResult.breakEvenYieldKgPerDecare.toFixed(0)} kg</strong>{' '}
                ürün alınmalı veya satış fiyatı{' '}
                <strong>{financeResult.breakEvenPricePerKg.toFixed(2)} ₺/kg</strong>{' '}
                üzerinde olmalıdır.
              </div>
              )}
            </div>
          </div>

          {/* Crop Profitability Comparison Mode */}
          <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-agro-600" />
                <div>
                  <h3 className="text-base font-bold text-stone-900 dark:text-stone-50">
                    Ürünler Arası Kârlılık Karşılaştırma Modu
                  </h3>
                  <p className="text-xs text-stone-600 dark:text-stone-400">
                    Katalogdaki tüm ürünlerin varsayılan piyasa verileriyle dekar başı tahmini net kâr sıralaması.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowComparison((prev) => !prev)}
                className="rounded-xl border border-stone-300 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
              >
                {showComparison ? 'Gizle' : 'Karşılaştırmayı Göster'}
              </button>
            </div>

            {showComparison && (
              <div className="mt-4 space-y-3">
                {cropsWithoutCost.length > 0 && (
                  <p className="text-xs text-stone-600 dark:text-stone-400">
                    Maliyet kaynağı olmadığı için listede yok:{' '}
                    {cropsWithoutCost.map((crop) => crop.name).join(', ')}. Maliyetini girip
                    hesapladığınız ürün listeye eklenir.
                  </p>
                )}
                {cropComparisons.map((item) => {
                  const isSelected = item.cropId === selectedCrop.id;
                  const widthPercent = Math.max(
                    4,
                    Math.min(
                      100,
                      (Math.max(0, item.netProfitPerDecare) / maxComparisonProfit) *
                        100
                    )
                  );
                  return (
                    <button
                      key={item.cropId}
                      type="button"
                      onClick={() => setSelectedCropId(item.cropId)}
                      className={`w-full rounded-xl border p-3 text-left transition ${
                        isSelected
                          ? 'border-agro-500 bg-agro-50/70 dark:border-agro-500 dark:bg-agro-950/30'
                          : 'border-stone-200 hover:border-stone-300 dark:border-stone-800 dark:hover:border-stone-700'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-stone-900 dark:text-stone-100">
                            {item.cropName}
                          </span>
                          {isSelected && (
                            <RiskBadge level="low" label="Seçili" size="sm" />
                          )}
                        </div>
                        <div className="flex items-center gap-4 text-stone-600 dark:text-stone-400">
                          <span>Maliyet: {formatCurrency(item.totalCostPerDecare)} ₺/da</span>
                          <span className="font-bold text-stone-900 dark:text-stone-50">
                            Net Kâr: {formatCurrency(item.netProfitPerDecare)} ₺/da
                          </span>
                        </div>
                      </div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800">
                        <div
                          style={{ width: `${widthPercent}%` }}
                          className={`h-full rounded-full ${
                            item.netProfitPerDecare >= 0
                              ? isSelected
                                ? 'bg-agro-600'
                                : 'bg-emerald-500/80'
                              : 'bg-rose-500'
                          }`}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* SECTION 2: SMART IRRIGATION & WATER SAVINGS */}
      {(sectionTab === 'all' || sectionTab === 'irrigation') && (
        <section className="space-y-5">
          <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Droplets className="h-5 w-5 text-sky-600" />
                <div>
                  <h3 className="text-base font-bold text-stone-900 dark:text-stone-50">
                    Sulama Zamanı & Su Tasarrufu Hesaplayıcı
                  </h3>
                  <p className="text-xs text-stone-600 dark:text-stone-400">
                    Bitki gelişim evresi (Kc), günlük buharlaşma (ET₀) ve 5 günlük yağış tahminine göre sulama planı.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Bitki gelişim evresi"
                  value={growthStage}
                  onChange={(e) =>
                    setGrowthStage(e.target.value as CropGrowthStage)
                  }
                  className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-800 focus:border-agro-600 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                >
                  {(Object.keys(GROWTH_STAGE_META) as CropGrowthStage[]).map(
                    (stageKey) => (
                      <option key={stageKey} value={stageKey}>
                        {GROWTH_STAGE_META[stageKey].label}
                      </option>
                    )
                  )}
                </select>

                <select
                  aria-label="Sulama yöntemi"
                  value={irrigationMethod}
                  onChange={(e) =>
                    setIrrigationMethod(e.target.value as IrrigationMethod)
                  }
                  className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-800 focus:border-agro-600 focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100"
                >
                  <option value="drip">Damla Sulama (%92 Verim)</option>
                  <option value="sprinkler">Yağmurlama (%75 Verim)</option>
                  <option value="flood">Salma Sulama (%55 Verim)</option>
                </select>

                <button
                  type="button"
                  onClick={() => void loadWeather(true)}
                  disabled={loadingWeather}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 disabled:opacity-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${loadingWeather ? 'animate-spin' : ''}`}
                  />
                  Hava Yenile
                </button>
              </div>
            </div>

            {loadingWeather && (
              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
                <SkeletonCard />
                <SkeletonCard />
                <SkeletonCard />
              </div>
            )}

            {!loadingWeather && weatherError && (
              <div className="mt-4">
                <StatusAlert
                  variant="error"
                  title="Hava Tahmini Alınamadı"
                  message={weatherError}
                />
              </div>
            )}

            {!loadingWeather && !weatherError && irrigationResult && (
              <div className="mt-5 space-y-5">
                <StatusAlert
                  variant={
                    irrigationResult.urgencyLevel === 'high'
                      ? 'warning'
                      : irrigationResult.shouldIrrigateNow
                        ? 'info'
                        : 'success'
                  }
                  title={
                    irrigationResult.bestDay
                      ? `En Uygun Sulama Günü: ${formatDateShort(irrigationResult.bestDay.date)} (Skor: ${irrigationResult.bestDay.suitabilityScore}/100)`
                      : 'Sulama Ertelenebilir (Yağış Yeterli)'
                  }
                  message={irrigationResult.summary}
                />

                {/* Irrigation & Water Savings KPIs */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <MetricCard
                    title="5 Günlük Net Su Açığı"
                    value={`${irrigationResult.fiveDayNetNeedMm.toFixed(1)}`}
                    unit="mm"
                    subtitle={`ET₀: ${irrigationResult.fiveDayEt0TotalMm.toFixed(1)} mm • Yağış: ${irrigationResult.fiveDayRainTotalMm.toFixed(1)} mm`}
                    icon={<CloudRain className="h-5 w-5" />}
                    riskLevel={irrigationResult.urgencyLevel}
                    riskLabel={`Kc ${irrigationResult.kcFactor}`}
                  />
                  <MetricCard
                    title="Sezonluk Su Tasarrufu"
                    value={`${formatCurrency(irrigationResult.seasonWaterSavedM3)}`}
                    unit="m³"
                    subtitle={`${profile.areaDecares} da için salma sulamaya kıyasla`}
                    icon={<Sparkles className="h-5 w-5" />}
                    riskLevel="low"
                    riskLabel={`%${irrigationResult.waterSavedPercent.toFixed(0)} Tasarruf`}
                  />
                  <MetricCard
                    title="Geleneksel Salma Tüketimi"
                    value={`${formatCurrency(irrigationResult.seasonTraditionalFloodM3)}`}
                    unit="m³ / sezon"
                    subtitle={`5 günlük: ${irrigationResult.fiveDayTraditionalFloodM3.toFixed(0)} m³`}
                    icon={<Droplets className="h-5 w-5" />}
                    riskLevel="high"
                    riskLabel="%55 Randıman"
                  />
                  <MetricCard
                    title="Akıllı Sulama Tüketimi"
                    value={`${formatCurrency(irrigationResult.seasonSmartDripM3)}`}
                    unit="m³ / sezon"
                    subtitle={`5 günlük: ${irrigationResult.fiveDaySmartDripM3.toFixed(0)} m³`}
                    icon={<CheckCircle2 className="h-5 w-5" />}
                    riskLevel="low"
                    riskLabel="Hava Tahminli"
                  />
                </div>

                {/* Water Savings Visual Comparison Bar */}
                <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 dark:border-stone-800 dark:bg-stone-800/50">
                  <div className="flex items-center justify-between text-xs font-semibold text-stone-800 dark:text-stone-200">
                    <span>Salma Sulama vs. Akıllı Damla Sulama (Sezonluk Su Tüketimi)</span>
                    <span className="text-emerald-700 dark:text-emerald-400">
                      +{formatCurrency(irrigationResult.seasonWaterSavedM3)} m³ Su Korundu
                    </span>
                  </div>
                  <div className="mt-3 space-y-2.5 text-xs">
                    <div>
                      <div className="mb-1 flex justify-between text-stone-600 dark:text-stone-400">
                        <span>Geleneksel Salma Sulama</span>
                        <span>{formatCurrency(irrigationResult.seasonTraditionalFloodM3)} m³</span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-stone-200 dark:bg-stone-700">
                        <div className="h-full w-full rounded-full bg-rose-400" />
                      </div>
                    </div>
                    <div>
                      <div className="mb-1 flex justify-between text-stone-600 dark:text-stone-400">
                        <span>Damla + Hava Tahminli Akıllı Sulama</span>
                        <span>{formatCurrency(irrigationResult.seasonSmartDripM3)} m³</span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-stone-200 dark:bg-stone-700">
                        <div
                          style={{
                            width: `${Math.max(
                              10,
                              Math.min(
                                100,
                                (irrigationResult.seasonSmartDripM3 /
                                  Math.max(1, irrigationResult.seasonTraditionalFloodM3)) *
                                  100
                              )
                            )}%`,
                          }}
                          className="h-full rounded-full bg-sky-500"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 5-Day Irrigation Schedule Cards */}
                <div>
                  <h4 className="mb-3 text-sm font-bold text-stone-900 dark:text-stone-100">
                    5 Günlük Buharlaşma & Sulama Uygunluk Analizi
                  </h4>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    {irrigationResult.dailyPlan.map((day) => (
                      <div
                        key={day.date}
                        className={`rounded-xl border p-3.5 transition ${
                          day.recommended
                            ? 'border-sky-500 bg-sky-50/70 ring-1 ring-sky-500/30 dark:border-sky-500 dark:bg-sky-950/30'
                            : 'border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-stone-900 dark:text-stone-100">
                            {formatDateShort(day.date)}
                          </span>
                          {day.recommended ? (
                            <RiskBadge level="low" label="Önerilen" size="sm" />
                          ) : (
                            <span className="text-xs font-medium text-stone-600 dark:text-stone-400">
                              Skor: {day.suitabilityScore}
                            </span>
                          )}
                        </div>
                        <dl className="mt-2.5 space-y-1 text-xs text-stone-600 dark:text-stone-400">
                          <div className="flex justify-between">
                            <dt>Sıcaklık:</dt>
                            <dd className="font-medium text-stone-800 dark:text-stone-200">
                              {day.minTemp}° / {day.maxTemp}°C
                            </dd>
                          </div>
                          <div className="flex justify-between">
                            <dt>Bitki ETc:</dt>
                            <dd className="font-medium text-stone-800 dark:text-stone-200">
                              {day.cropEtcMm.toFixed(1)} mm
                            </dd>
                          </div>
                          <div className="flex justify-between">
                            <dt>Yağış:</dt>
                            <dd className="font-medium text-stone-800 dark:text-stone-200">
                              {day.precipitationMm.toFixed(1)} mm
                            </dd>
                          </div>
                          <div className="flex justify-between">
                            <dt>Net Açık:</dt>
                            <dd className="font-semibold text-sky-700 dark:text-sky-400">
                              {day.netWaterDeficitMm.toFixed(1)} mm
                            </dd>
                          </div>
                        </dl>
                        <p className="mt-2.5 text-[11px] leading-relaxed text-stone-600 dark:text-stone-400">
                          {day.reason}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
};
