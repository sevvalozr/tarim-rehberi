import economicsData from '@/data/cropEconomics.json';
import type { DailyForecastPoint } from '@/services/weatherService';
import type { Crop } from '@/types/crop';
import { describeDay } from './cropPeriods';
import type {
  CostBreakdown,
  CostShareItem,
  CropEconomicsPreset,
  CropGrowthStage,
  DailyIrrigationDay,
  EconomicsSources,
  FinancialSimulationResult,
  IrrigationMethod,
  IrrigationRecommendation,
} from '@/types/financeIrrigation';

export const COST_LABELS: Record<keyof CostBreakdown, string> = {
  seedCostPerDecare: 'Tohum / Fide',
  fertilizerCostPerDecare: 'Gübre',
  pesticideCostPerDecare: 'İlaç & Koruma',
  irrigationCostPerDecare: 'Sulama & Enerji',
  laborCostPerDecare: 'İşçilik & Makine',
};

export const GROWTH_STAGE_META: Record<
  CropGrowthStage,
  { label: string; description: string; baseKc: number }
> = {
  emergence: {
    label: 'Çıkış & Köklenme',
    description: 'Erken dönem, kök gelişimi ve yüzey nemi kritik',
    baseKc: 0.45,
  },
  vegetative: {
    label: 'Vejetatif Gelişim',
    description: 'Yaprak ve gövde büyümesi hızlanır, su ihtiyacı artar',
    baseKc: 0.85,
  },
  flowering: {
    label: 'Çiçeklenme & Dane Dolumu',
    description: 'En kritik evre; su stresi doğrudan verim kaybına yol açar',
    baseKc: 1.15,
  },
  ripening: {
    label: 'Olgunlaşma & Hasat Öncesi',
    description: 'Su tüketimi azalır, aşırı sulama kaliteyi düşürebilir',
    baseKc: 0.55,
  },
};

export const IRRIGATION_EFFICIENCY: Record<IrrigationMethod, number> = {
  flood: 0.55, // Salma sulama %55 randıman
  sprinkler: 0.75, // Yağmurlama %75 randıman
  drip: 0.92, // Damla sulama %92 randıman
};

export const CROP_ECONOMICS_NOTE = economicsData.note;

export const CROP_ECONOMICS_PRESETS: Record<
  string,
  CropEconomicsPreset & { sources: EconomicsSources }
> = economicsData.presets;

const DEFAULT_PRESET: Omit<CropEconomicsPreset, 'cropId'> = {
  costs: {
    seedCostPerDecare: 950,
    fertilizerCostPerDecare: 1200,
    pesticideCostPerDecare: 550,
    irrigationCostPerDecare: 800,
    laborCostPerDecare: 1100,
  },
  expectedYieldKgPerDecare: 350,
  marketPricePerKg: 18,
};

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function getCropEconomicsPreset(cropId: string): CropEconomicsPreset {
  const preset = CROP_ECONOMICS_PRESETS[cropId];
  if (preset) {
    return {
      cropId: preset.cropId,
      costs: { ...preset.costs },
      expectedYieldKgPerDecare: preset.expectedYieldKgPerDecare,
      marketPricePerKg: preset.marketPricePerKg,
    };
  }
  return {
    cropId,
    costs: { ...DEFAULT_PRESET.costs },
    expectedYieldKgPerDecare: DEFAULT_PRESET.expectedYieldKgPerDecare,
    marketPricePerKg: DEFAULT_PRESET.marketPricePerKg,
  };
}

/** Maliyetin kaynağı yoksa kâr, kullanıcı kendi maliyetlerini onaylayana kadar gösterilmez. */
export function needsCostInput(
  cropId: string,
  custom: Record<string, CropEconomicsPreset> = {}
): boolean {
  return !CROP_ECONOMICS_PRESETS[cropId]?.sources.cost && !custom[cropId]?.costConfirmed;
}

/** Ürünün beklenen verimine göre ton başına su ihtiyacı (m³/ton). */
export function estimateWaterPerTon(crop: Pick<Crop, 'id' | 'waterNeedM3PerDecare'>): number {
  const yieldTons = getCropEconomicsPreset(crop.id).expectedYieldKgPerDecare / 1000;
  return Math.round(crop.waterNeedM3PerDecare / yieldTons);
}

export function simulateCropFinance(
  crop: Crop,
  areaDecares: number,
  costs: CostBreakdown,
  expectedYieldKgPerDecare: number,
  marketPricePerKg: number
): FinancialSimulationResult {
  const safeArea = Math.max(0.1, areaDecares);
  const safeYield = Math.max(0, expectedYieldKgPerDecare);
  const safePrice = Math.max(0, marketPricePerKg);

  const sanitizedCosts: CostBreakdown = {
    seedCostPerDecare: Math.max(0, costs.seedCostPerDecare),
    fertilizerCostPerDecare: Math.max(0, costs.fertilizerCostPerDecare),
    pesticideCostPerDecare: Math.max(0, costs.pesticideCostPerDecare),
    irrigationCostPerDecare: Math.max(0, costs.irrigationCostPerDecare),
    laborCostPerDecare: Math.max(0, costs.laborCostPerDecare),
  };

  const totalCostPerDecare =
    sanitizedCosts.seedCostPerDecare +
    sanitizedCosts.fertilizerCostPerDecare +
    sanitizedCosts.pesticideCostPerDecare +
    sanitizedCosts.irrigationCostPerDecare +
    sanitizedCosts.laborCostPerDecare;

  const grossRevenuePerDecare = safeYield * safePrice;
  const netProfitPerDecare = grossRevenuePerDecare - totalCostPerDecare;

  const totalCostForField = totalCostPerDecare * safeArea;
  const grossRevenueForField = grossRevenuePerDecare * safeArea;
  const netProfitForField = netProfitPerDecare * safeArea;

  const profitMarginPercent =
    grossRevenuePerDecare > 0
      ? (netProfitPerDecare / grossRevenuePerDecare) * 100
      : netProfitPerDecare < 0
        ? -100
        : 0;

  const roiPercent =
    totalCostPerDecare > 0 ? (netProfitPerDecare / totalCostPerDecare) * 100 : 0;

  const breakEvenYieldKgPerDecare =
    safePrice > 0 ? totalCostPerDecare / safePrice : 0;
  const breakEvenPricePerKg =
    safeYield > 0 ? totalCostPerDecare / safeYield : 0;

  let profitabilityStatus: FinancialSimulationResult['profitabilityStatus'] =
    'profitable';
  if (netProfitPerDecare < 0) {
    profitabilityStatus = 'loss';
  } else if (profitMarginPercent < 15) {
    profitabilityStatus = 'marginal';
  }

  const costKeys = Object.keys(COST_LABELS) as Array<keyof CostBreakdown>;
  const costShares: CostShareItem[] = costKeys.map((key) => {
    const amountPerDecare = sanitizedCosts[key];
    const percent =
      totalCostPerDecare > 0 ? (amountPerDecare / totalCostPerDecare) * 100 : 0;
    return {
      key,
      label: COST_LABELS[key],
      amountPerDecare: round2(amountPerDecare),
      percent: round2(percent),
    };
  });

  return {
    cropId: crop.id,
    cropName: crop.name,
    areaDecares: round2(safeArea),
    totalCostPerDecare: round2(totalCostPerDecare),
    totalCostForField: round2(totalCostForField),
    grossRevenuePerDecare: round2(grossRevenuePerDecare),
    grossRevenueForField: round2(grossRevenueForField),
    netProfitPerDecare: round2(netProfitPerDecare),
    netProfitForField: round2(netProfitForField),
    profitMarginPercent: round2(profitMarginPercent),
    breakEvenYieldKgPerDecare: round2(breakEvenYieldKgPerDecare),
    breakEvenPricePerKg: round2(breakEvenPricePerKg),
    roiPercent: round2(roiPercent),
    profitabilityStatus,
    costShares,
  };
}

export function compareCropsProfitability(
  crops: Crop[],
  areaDecares: number,
  custom: Record<string, CropEconomicsPreset> = {}
): FinancialSimulationResult[] {
  return crops
    .map((crop) => {
      const preset = custom[crop.id] ?? getCropEconomicsPreset(crop.id);
      return simulateCropFinance(
        crop,
        areaDecares,
        preset.costs,
        preset.expectedYieldKgPerDecare,
        preset.marketPricePerKg
      );
    })
    .sort((a, b) => b.netProfitPerDecare - a.netProfitPerDecare);
}

export function getKcFactor(crop: Crop, stage: CropGrowthStage): number {
  const baseKc = GROWTH_STAGE_META[stage].baseKc;
  const waterModifier =
    crop.waterFootprint === 'Yüksek'
      ? 1.08
      : crop.waterFootprint === 'Düşük'
        ? 0.9
        : 1.0;
  return round2(baseKc * waterModifier);
}

export interface IrrigationContext {
  /** Bugünden önceki tahmin günleri atılır (YYYY-AA-GG) */
  today?: string;
  /** Tarla yalnızca yağmura dayalı; sulama önerilmez */
  rainfed?: boolean;
}

/** Bu değerin altındaki gün, su açığı olsa bile sulama günü olarak önerilmez. */
const MIN_SUITABLE_SCORE = 50;
const NEED_THRESHOLD_MM = 5;

const formatMm = (value: number) =>
  `${value.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} mm`;

/** `stage` null ise ürün tarlada değildir: günler gösterilir, sulama önerilmez. */
export function calculateSmartIrrigation(
  crop: Crop,
  areaDecares: number,
  stage: CropGrowthStage | null,
  dailyForecast: DailyForecastPoint[],
  selectedMethod: IrrigationMethod = 'drip',
  { today = '', rainfed = false }: IrrigationContext = {}
): IrrigationRecommendation {
  const safeArea = Math.max(0.1, areaDecares);
  const kcFactor = stage ? getKcFactor(crop, stage) : 0;
  const fiveDays = dailyForecast.filter((day) => day.date >= today).slice(0, 5);

  let fiveDayEt0TotalMm = 0;
  let fiveDayRainTotalMm = 0;
  let fiveDayNetNeedMm = 0;
  /** Bitkinin o gün kullanmadığı yağış toprakta kalır, sonraki günün ihtiyacından düşülür. */
  let storedRainMm = 0;

  const dailyPlan: DailyIrrigationDay[] = fiveDays.map((day, idx) => {
    const et0Mm = Math.max(0, day.et0Evapotranspiration || 0);
    const cropEtcMm = et0Mm * kcFactor;
    const precipitationMm = Math.max(0, day.precipitationSum || 0);
    const effectiveRainMm = precipitationMm >= 2 ? precipitationMm * 0.8 : 0;
    const availableRainMm = storedRainMm + effectiveRainMm;
    const netWaterDeficitMm = Math.max(0, cropEtcMm - availableRainMm);
    storedRainMm = Math.max(0, availableRainMm - cropEtcMm);

    fiveDayEt0TotalMm += et0Mm;
    fiveDayRainTotalMm += precipitationMm;
    fiveDayNetNeedMm += netWaterDeficitMm;

    const nextDayRain = fiveDays[idx + 1]?.precipitationSum ?? 0;

    let score = 70;
    let reason = 'Buharlaşma dengeli, sulama için uygun.';

    if (!stage) {
      score = 0;
      reason = 'Ürün tarlada değil, sulama gerekmez.';
    } else if (day.minTemp <= 0) {
      score = 5;
      reason = `Don var (${day.minTemp.toLocaleString('tr-TR')}°C). Sulamayın; su boruda ve toprakta donabilir.`;
    } else if (precipitationMm >= 8) {
      score = 15;
      reason = `Yüksek yağış (${formatMm(precipitationMm)}) bekleniyor; sulama gereksiz.`;
    } else if (day.maxTemp < 10) {
      score = 25;
      reason = 'Hava soğuk, bitki çok az su tüketir; sulama gerekmez.';
    } else if (precipitationMm >= 3) {
      score = 35;
      reason = `Yağış (${formatMm(precipitationMm)}) su ihtiyacını kısmen karşılar.`;
    } else if (nextDayRain >= 6) {
      score = 40;
      reason = `Ertesi gün yağış (${formatMm(nextDayRain)}) bekleniyor; sulamayı erteleyin.`;
    } else if (netWaterDeficitMm === 0) {
      score = 40;
      reason = 'Önceki yağışın suyu bu günün ihtiyacını karşılıyor.';
    } else if (netWaterDeficitMm >= 3) {
      score = 88;
      reason = `Yağışsız ve su açığı yüksek (${formatMm(netWaterDeficitMm)}); sulama için en uygun günlerden.`;
    }

    if (score >= MIN_SUITABLE_SCORE) {
      if (day.maxTemp >= 35) {
        score -= 8;
        reason += ' Aşırı sıcak nedeniyle akşam ya da gece sulayın.';
      }
      if (stage === 'flowering' && netWaterDeficitMm > 2) score = clamp(score + 7, 0, 100);
    }
    // Kuru tarımda gün gün sulama uygunluğu anlamsızdır.
    if (rainfed && stage) reason = netWaterDeficitMm > 0 ? 'Yağış, bitkinin su tüketiminin altında.' : 'Yağış, bitkinin su tüketimini karşılıyor.';

    return {
      date: day.date,
      minTemp: round2(day.minTemp),
      maxTemp: round2(day.maxTemp),
      et0Mm: round2(et0Mm),
      cropEtcMm: round2(cropEtcMm),
      precipitationMm: round2(precipitationMm),
      effectiveRainMm: round2(effectiveRainMm),
      netWaterDeficitMm: round2(netWaterDeficitMm),
      suitabilityScore: Math.round(score),
      recommended: false,
      reason,
    };
  });

  const hasNeed = fiveDayNetNeedMm >= NEED_THRESHOLD_MM;
  let bestDay: DailyIrrigationDay | null = null;
  if (stage && !rainfed && hasNeed) {
    const suitable = dailyPlan.filter((day) => day.suitabilityScore >= MIN_SUITABLE_SCORE);
    bestDay = suitable.reduce<DailyIrrigationDay | null>(
      (best, day) => (best && best.suitabilityScore >= day.suitabilityScore ? best : day),
      null
    );
    if (bestDay) bestDay.recommended = true;
  }

  // 1 mm water over 1 decare (1000 m²) = 1 m³
  const floodEfficiency = IRRIGATION_EFFICIENCY.flood; // 0.55
  const smartEfficiency = IRRIGATION_EFFICIENCY[selectedMethod]; // drip: 0.92

  // Traditional flood ignores rainfall forecast and applies gross ETc / 0.55
  const fiveDayCropEtcTotalMm = fiveDayEt0TotalMm * kcFactor;
  const fiveDayTraditionalFloodM3 =
    (fiveDayCropEtcTotalMm / floodEfficiency) * safeArea;
  const fiveDaySmartM3 = bestDay ? (fiveDayNetNeedMm / smartEfficiency) * safeArea : 0;
  const fiveDayWaterSavedM3 = Math.max(
    0,
    fiveDayTraditionalFloodM3 - fiveDaySmartM3
  );

  // Seasonal comparison using crop's waterNeedM3PerDecare (base crop net need)
  // Traditional flood applies ~1/0.55 of net need, smart drip + weather scheduling saves ~12% extra from rain utilization
  const seasonBaseM3 = crop.waterNeedM3PerDecare * safeArea;
  const seasonTraditionalFloodM3 = seasonBaseM3 / floodEfficiency;
  const weatherSchedulingSavingsFactor = 0.9; // %10 ek yağış ve ET0 optimizasyonu
  const seasonSmartM3 =
    (seasonBaseM3 * weatherSchedulingSavingsFactor) / smartEfficiency;
  const seasonWaterSavedM3 = Math.max(
    0,
    seasonTraditionalFloodM3 - seasonSmartM3
  );

  const waterSavedPercent =
    seasonTraditionalFloodM3 > 0
      ? (seasonWaterSavedM3 / seasonTraditionalFloodM3) * 100
      : 0;

  let urgencyLevel: IrrigationRecommendation['urgencyLevel'] = 'low';
  if (bestDay && (fiveDayNetNeedMm >= 18 || (stage === 'flowering' && fiveDayNetNeedMm >= 10))) {
    urgencyLevel = 'high';
  } else if (bestDay && fiveDayNetNeedMm >= 8) {
    urgencyLevel = 'medium';
  }

  let status: IrrigationRecommendation['status'];
  let title: string;
  let summary: string;
  const need = formatMm(fiveDayNetNeedMm);
  if (!stage) {
    status = 'not-in-field';
    title = 'Sulama gerekmez, ürün tarlada değil';
    summary = 'Başka bir tarih için hesap yapmak isterseniz gelişim evresini kendiniz seçin.';
  } else if (rainfed) {
    status = 'rainfed';
    title = 'Tarlanız yağmura dayalı';
    summary = hasNeed
      ? `5 günde ${crop.name} için ${need} su açığı bekleniyor. Tarla profilinde su kaynağı "Yağmura Dayalı" olduğu için sulama günü önerilmez.`
      : `5 günde ${crop.name} için belirgin bir su açığı beklenmiyor.`;
  } else if (bestDay) {
    const { date, weekday } = describeDay(bestDay.date);
    status = 'irrigate';
    title = `En uygun sulama günü: ${date} ${weekday}`;
    summary = `${GROWTH_STAGE_META[stage].label} evresindeki ${crop.name} için 5 günlük su açığı ${need}. Uygunluk puanı ${bestDay.suitabilityScore}/100. Sulamadan önce toprağın nemini kontrol edin.`;
  } else if (hasNeed) {
    status = 'wait';
    title = 'Sulamayı bekletin, uygun gün yok';
    summary = `5 günlük su açığı ${need}, ama günlerin hepsinde don, soğuk veya yağış var. Birkaç gün sonra yeniden bakın.`;
  } else if (fiveDayRainTotalMm * 0.8 >= fiveDayEt0TotalMm * kcFactor && fiveDayRainTotalMm >= 2) {
    status = 'rain-covers';
    title = 'Sulama gerekmez, yağış yeterli';
    summary = `5 günde beklenen ${formatMm(fiveDayRainTotalMm)} yağış, ${crop.name} su ihtiyacını karşılıyor.`;
  } else {
    status = 'low-need';
    title = 'Sulama gerekmez, su ihtiyacı düşük';
    summary = `${crop.name} 5 günde yalnızca ${need} su açığı verir. Bu kadarı için sulama gerekmez.`;
  }

  return {
    cropId: crop.id,
    cropName: crop.name,
    areaDecares: round2(safeArea),
    growthStage: stage,
    kcFactor,
    bestDay,
    shouldIrrigateNow: bestDay !== null,
    urgencyLevel,
    status,
    title,
    summary,
    fiveDayEt0TotalMm: round2(fiveDayEt0TotalMm),
    fiveDayRainTotalMm: round2(fiveDayRainTotalMm),
    fiveDayNetNeedMm: round2(fiveDayNetNeedMm),
    fiveDayTraditionalFloodM3: round2(fiveDayTraditionalFloodM3),
    fiveDaySmartM3: round2(fiveDaySmartM3),
    fiveDayWaterSavedM3: round2(fiveDayWaterSavedM3),
    waterSavedPercent: round2(waterSavedPercent),
    seasonTraditionalFloodM3: round2(seasonTraditionalFloodM3),
    seasonSmartM3: round2(seasonSmartM3),
    seasonWaterSavedM3: round2(seasonWaterSavedM3),
    dailyPlan,
  };
}
