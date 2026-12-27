import type { DailyForecastPoint } from '@/services/weatherService';
import type { Crop } from '@/types/crop';
import type {
  CostBreakdown,
  CostShareItem,
  CropEconomicsPreset,
  CropGrowthStage,
  DailyIrrigationDay,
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

export const CROP_ECONOMICS_PRESETS: Record<string, CropEconomicsPreset> = {
  nohut: {
    cropId: 'nohut',
    costs: {
      seedCostPerDecare: 950,
      fertilizerCostPerDecare: 650,
      pesticideCostPerDecare: 550,
      irrigationCostPerDecare: 350,
      laborCostPerDecare: 900,
    },
    expectedYieldKgPerDecare: 165,
    marketPricePerKg: 38,
  },
  aycicegi: {
    cropId: 'aycicegi',
    costs: {
      seedCostPerDecare: 700,
      fertilizerCostPerDecare: 1100,
      pesticideCostPerDecare: 480,
      irrigationCostPerDecare: 750,
      laborCostPerDecare: 1050,
    },
    expectedYieldKgPerDecare: 260,
    marketPricePerKg: 24,
  },
  domates: {
    cropId: 'domates',
    costs: {
      seedCostPerDecare: 3200,
      fertilizerCostPerDecare: 2600,
      pesticideCostPerDecare: 1850,
      irrigationCostPerDecare: 1900,
      laborCostPerDecare: 4200,
    },
    expectedYieldKgPerDecare: 5500,
    marketPricePerKg: 4.5,
  },
  bugday: {
    cropId: 'bugday',
    costs: {
      seedCostPerDecare: 850,
      fertilizerCostPerDecare: 1200,
      pesticideCostPerDecare: 420,
      irrigationCostPerDecare: 450,
      laborCostPerDecare: 950,
    },
    expectedYieldKgPerDecare: 420,
    marketPricePerKg: 11.5,
  },
  misir: {
    cropId: 'misir',
    costs: {
      seedCostPerDecare: 1150,
      fertilizerCostPerDecare: 2100,
      pesticideCostPerDecare: 650,
      irrigationCostPerDecare: 1850,
      laborCostPerDecare: 1350,
    },
    expectedYieldKgPerDecare: 1150,
    marketPricePerKg: 9.2,
  },
  arpa: {
    cropId: 'arpa',
    costs: {
      seedCostPerDecare: 750,
      fertilizerCostPerDecare: 1050,
      pesticideCostPerDecare: 380,
      irrigationCostPerDecare: 350,
      laborCostPerDecare: 900,
    },
    expectedYieldKgPerDecare: 380,
    marketPricePerKg: 9.8,
  },
  mercimek: {
    cropId: 'mercimek',
    costs: {
      seedCostPerDecare: 900,
      fertilizerCostPerDecare: 550,
      pesticideCostPerDecare: 450,
      irrigationCostPerDecare: 250,
      laborCostPerDecare: 850,
    },
    expectedYieldKgPerDecare: 150,
    marketPricePerKg: 34,
  },
  'seker-pancari': {
    cropId: 'seker-pancari',
    costs: {
      seedCostPerDecare: 1400,
      fertilizerCostPerDecare: 2250,
      pesticideCostPerDecare: 950,
      irrigationCostPerDecare: 2100,
      laborCostPerDecare: 2600,
    },
    expectedYieldKgPerDecare: 6800,
    marketPricePerKg: 2.35,
  },
  patates: {
    cropId: 'patates',
    costs: {
      seedCostPerDecare: 4200,
      fertilizerCostPerDecare: 2400,
      pesticideCostPerDecare: 1600,
      irrigationCostPerDecare: 1450,
      laborCostPerDecare: 2900,
    },
    expectedYieldKgPerDecare: 3200,
    marketPricePerKg: 7.2,
  },
  pamuk: {
    cropId: 'pamuk',
    costs: {
      seedCostPerDecare: 1100,
      fertilizerCostPerDecare: 1950,
      pesticideCostPerDecare: 1500,
      irrigationCostPerDecare: 2050,
      laborCostPerDecare: 2450,
    },
    expectedYieldKgPerDecare: 480,
    marketPricePerKg: 27,
  },
  yonca: {
    cropId: 'yonca',
    costs: {
      seedCostPerDecare: 950,
      fertilizerCostPerDecare: 1150,
      pesticideCostPerDecare: 400,
      irrigationCostPerDecare: 2200,
      laborCostPerDecare: 1600,
    },
    expectedYieldKgPerDecare: 1400,
    marketPricePerKg: 6.8,
  },
  kanola: {
    cropId: 'kanola',
    costs: {
      seedCostPerDecare: 850,
      fertilizerCostPerDecare: 1450,
      pesticideCostPerDecare: 600,
      irrigationCostPerDecare: 650,
      laborCostPerDecare: 1050,
    },
    expectedYieldKgPerDecare: 340,
    marketPricePerKg: 21,
  },
};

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
  areaDecares: number
): FinancialSimulationResult[] {
  return crops
    .map((crop) => {
      const preset = getCropEconomicsPreset(crop.id);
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

export function calculateSmartIrrigation(
  crop: Crop,
  areaDecares: number,
  stage: CropGrowthStage,
  dailyForecast: DailyForecastPoint[],
  selectedMethod: IrrigationMethod = 'drip'
): IrrigationRecommendation {
  const safeArea = Math.max(0.1, areaDecares);
  const kcFactor = getKcFactor(crop, stage);
  const fiveDays = dailyForecast.slice(0, 5);

  let fiveDayEt0TotalMm = 0;
  let fiveDayRainTotalMm = 0;
  let fiveDayNetNeedMm = 0;

  const dailyPlan: DailyIrrigationDay[] = fiveDays.map((day, idx) => {
    const et0Mm = Math.max(0, day.et0Evapotranspiration || 0);
    const cropEtcMm = et0Mm * kcFactor;
    const precipitationMm = Math.max(0, day.precipitationSum || 0);
    const effectiveRainMm = precipitationMm >= 2 ? precipitationMm * 0.8 : 0;
    const netWaterDeficitMm = Math.max(0, cropEtcMm - effectiveRainMm);

    fiveDayEt0TotalMm += et0Mm;
    fiveDayRainTotalMm += precipitationMm;
    fiveDayNetNeedMm += netWaterDeficitMm;

    const nextDayRain = fiveDays[idx + 1]?.precipitationSum ?? 0;

    let score = 70;
    let reason = 'Buharlaşma dengeli, sulama için uygun pencere.';

    if (precipitationMm >= 8) {
      score = 15;
      reason = `Yüksek yağış (${precipitationMm.toFixed(1)} mm) bekleniyor; sulama gereksiz.`;
    } else if (precipitationMm >= 3) {
      score = 35;
      reason = `Hafif/orta yağış (${precipitationMm.toFixed(1)} mm) su ihtiyacını kısmen karşılar.`;
    } else if (nextDayRain >= 6) {
      score = 40;
      reason = `Ertesi gün yağış (${nextDayRain.toFixed(1)} mm) bekleniyor; sulamayı ertelemek tasarruf sağlar.`;
    } else if (netWaterDeficitMm >= 3) {
      score = 88;
      reason = `Yağışsız ve net su açığı yüksek (${netWaterDeficitMm.toFixed(1)} mm); en verimli sulama günü.`;
    }

    if (day.maxTemp >= 35 && precipitationMm < 3) {
      score = clamp(score - 8, 0, 100);
      reason += ' Aşırı sıcaklık nedeniyle akşam/gece saatleri tercih edilmeli.';
    }

    if (stage === 'flowering' && netWaterDeficitMm > 2 && precipitationMm < 3) {
      score = clamp(score + 7, 0, 100);
    }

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

  // Determine best day if 5-day net deficit is significant (>= 5 mm)
  const needsIrrigation = fiveDayNetNeedMm >= 5 && dailyPlan.length > 0;
  let bestDay: DailyIrrigationDay | null = null;

  if (needsIrrigation) {
    let bestIndex = 0;
    for (let i = 1; i < dailyPlan.length; i += 1) {
      if (dailyPlan[i].suitabilityScore > dailyPlan[bestIndex].suitabilityScore) {
        bestIndex = i;
      }
    }
    dailyPlan[bestIndex] = {
      ...dailyPlan[bestIndex],
      recommended: true,
    };
    bestDay = dailyPlan[bestIndex];
  }

  // 1 mm water over 1 decare (1000 m²) = 1 m³
  const floodEfficiency = IRRIGATION_EFFICIENCY.flood; // 0.55
  const smartEfficiency = IRRIGATION_EFFICIENCY[selectedMethod]; // drip: 0.92

  // Traditional flood ignores rainfall forecast and applies gross ETc / 0.55
  const fiveDayCropEtcTotalMm = fiveDayEt0TotalMm * kcFactor;
  const fiveDayTraditionalFloodM3 =
    (fiveDayCropEtcTotalMm / floodEfficiency) * safeArea;
  const fiveDaySmartDripM3 =
    (fiveDayNetNeedMm / smartEfficiency) * safeArea;
  const fiveDayWaterSavedM3 = Math.max(
    0,
    fiveDayTraditionalFloodM3 - fiveDaySmartDripM3
  );

  // Seasonal comparison using crop's waterNeedM3PerDecare (base crop net need)
  // Traditional flood applies ~1/0.55 of net need, smart drip + weather scheduling saves ~12% extra from rain utilization
  const seasonBaseM3 = crop.waterNeedM3PerDecare * safeArea;
  const seasonTraditionalFloodM3 = seasonBaseM3 / floodEfficiency;
  const weatherSchedulingSavingsFactor = 0.9; // %10 ek yağış ve ET0 optimizasyonu
  const seasonSmartDripM3 =
    (seasonBaseM3 * weatherSchedulingSavingsFactor) / smartEfficiency;
  const seasonWaterSavedM3 = Math.max(
    0,
    seasonTraditionalFloodM3 - seasonSmartDripM3
  );

  const waterSavedPercent =
    seasonTraditionalFloodM3 > 0
      ? (seasonWaterSavedM3 / seasonTraditionalFloodM3) * 100
      : 0;

  let urgencyLevel: IrrigationRecommendation['urgencyLevel'] = 'low';
  if (fiveDayNetNeedMm >= 18 || (stage === 'flowering' && fiveDayNetNeedMm >= 10)) {
    urgencyLevel = 'high';
  } else if (fiveDayNetNeedMm >= 8) {
    urgencyLevel = 'medium';
  }

  let summary = '';
  if (!needsIrrigation) {
    summary = `Önümüzdeki 5 gün için beklenen yağış (${fiveDayRainTotalMm.toFixed(1)} mm), ${crop.name} bitkisinin su ihtiyacını büyük ölçüde karşılıyor. Sulamayı erteleyebilirsiniz.`;
  } else if (bestDay) {
    summary = `${GROWTH_STAGE_META[stage].label} evresindeki ${crop.name} için 5 günlük net su açığı ${fiveDayNetNeedMm.toFixed(1)} mm. En uygun sulama günü: ${bestDay.date}.`;
  }

  return {
    cropId: crop.id,
    cropName: crop.name,
    areaDecares: round2(safeArea),
    growthStage: stage,
    kcFactor,
    bestDay,
    shouldIrrigateNow: needsIrrigation,
    urgencyLevel,
    summary,
    fiveDayEt0TotalMm: round2(fiveDayEt0TotalMm),
    fiveDayRainTotalMm: round2(fiveDayRainTotalMm),
    fiveDayNetNeedMm: round2(fiveDayNetNeedMm),
    fiveDayTraditionalFloodM3: round2(fiveDayTraditionalFloodM3),
    fiveDaySmartDripM3: round2(fiveDaySmartDripM3),
    fiveDayWaterSavedM3: round2(fiveDayWaterSavedM3),
    waterSavedPercent: round2(waterSavedPercent),
    seasonTraditionalFloodM3: round2(seasonTraditionalFloodM3),
    seasonSmartDripM3: round2(seasonSmartDripM3),
    seasonWaterSavedM3: round2(seasonWaterSavedM3),
    dailyPlan,
  };
}
