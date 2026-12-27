import { describe, expect, it } from 'vitest';
import type { DailyForecastPoint } from '@/services/weatherService';
import type { Crop } from '@/types/crop';
import {
  calculateSmartIrrigation,
  compareCropsProfitability,
  getCropEconomicsPreset,
  needsCostInput,
  simulateCropFinance,
} from './financeIrrigationEngine';

const SAMPLE_CROP: Crop = {
  id: 'nohut',
  name: 'Nohut',
  family: 'Fabaceae',
  rotationGroup: 'Baklagil',
  waterFootprint: 'Düşük',
  waterNeedM3PerDecare: 250,
  droughtTolerance: 'Yüksek',
  minTemp: -2,
  maxTemp: 36,
  optimalTemp: [18, 26],
  phRange: [6.0, 8.0],
  soilTypes: ['Tınlı', 'Kireçli'],
  sowingSeason: 'İlkbahar (Mart - Nisan)',
  growthDays: 110,
  nitrogenEffect: 'Azot Bağlayıcı',
  companionPlants: ['Buğday'],
  avoidPlants: ['Soğan'],
  greenManureAfter: 'Tahıl önerilir.',
};

const SECOND_CROP: Crop = {
  ...SAMPLE_CROP,
  id: 'domates',
  name: 'Domates',
  waterFootprint: 'Yüksek',
  waterNeedM3PerDecare: 650,
};

describe('financeIrrigationEngine - Finance Simulator', () => {
  it('calculates total cost, net profit, and break-even metrics accurately', () => {
    const result = simulateCropFinance(
      SAMPLE_CROP,
      10,
      {
        seedCostPerDecare: 1000,
        fertilizerCostPerDecare: 500,
        pesticideCostPerDecare: 500,
        irrigationCostPerDecare: 400,
        laborCostPerDecare: 600,
      },
      200,
      30
    );

    expect(result.totalCostPerDecare).toBe(3000);
    expect(result.grossRevenuePerDecare).toBe(6000);
    expect(result.netProfitPerDecare).toBe(3000);
    expect(result.netProfitForField).toBe(30000);
    expect(result.breakEvenYieldKgPerDecare).toBe(100);
    expect(result.breakEvenPricePerKg).toBe(15);
    expect(result.profitabilityStatus).toBe('profitable');

    const totalPercent = result.costShares.reduce((acc, s) => acc + s.percent, 0);
    expect(totalPercent).toBeCloseTo(100, 1);
  });

  it('marks negative net profit as loss', () => {
    const result = simulateCropFinance(
      SAMPLE_CROP,
      5,
      {
        seedCostPerDecare: 2000,
        fertilizerCostPerDecare: 1000,
        pesticideCostPerDecare: 500,
        irrigationCostPerDecare: 500,
        laborCostPerDecare: 1000,
      },
      100,
      30
    );

    expect(result.netProfitPerDecare).toBe(-2000);
    expect(result.profitabilityStatus).toBe('loss');
  });

  it('compares multiple crops sorted by net profit per decare descending', () => {
    const compared = compareCropsProfitability([SAMPLE_CROP, SECOND_CROP], 20);
    expect(compared).toHaveLength(2);
    expect(compared[0].netProfitPerDecare).toBeGreaterThanOrEqual(
      compared[1].netProfitPerDecare
    );
  });

  it('returns fallback preset for unknown crop ids', () => {
    const preset = getCropEconomicsPreset('bilinmeyen-urun');
    expect(preset.expectedYieldKgPerDecare).toBeGreaterThan(0);
    expect(preset.marketPricePerKg).toBeGreaterThan(0);
  });
});

describe('financeIrrigationEngine - Smart Irrigation Calculator', () => {
  it('selects the driest high-deficit day and computes water savings vs flood', () => {
    const forecast: DailyForecastPoint[] = [
      { date: '2026-05-01', minTemp: 12, maxTemp: 24, precipitationSum: 12, et0Evapotranspiration: 3.5 },
      { date: '2026-05-02', minTemp: 13, maxTemp: 26, precipitationSum: 0, et0Evapotranspiration: 4.8 },
      { date: '2026-05-03', minTemp: 14, maxTemp: 27, precipitationSum: 0, et0Evapotranspiration: 5.0 },
      { date: '2026-05-04', minTemp: 15, maxTemp: 28, precipitationSum: 0, et0Evapotranspiration: 5.2 },
      { date: '2026-05-05', minTemp: 13, maxTemp: 23, precipitationSum: 9, et0Evapotranspiration: 3.2 },
    ];

    const rec = calculateSmartIrrigation(
      SECOND_CROP,
      20,
      'flowering',
      forecast,
      'drip'
    );

    expect(rec.shouldIrrigateNow).toBe(true);
    expect(rec.bestDay).not.toBeNull();
    expect(rec.bestDay?.precipitationMm).toBe(0);
    expect(rec.bestDay?.date).not.toBe('2026-05-01');
    expect(rec.bestDay?.date).not.toBe('2026-05-05');
    expect(rec.seasonWaterSavedM3).toBeGreaterThan(0);
    expect(rec.waterSavedPercent).toBeGreaterThan(30);
  });

  it('advises postponing irrigation when rainfall covers crop water need', () => {
    const rainyForecast: DailyForecastPoint[] = [
      { date: '2026-05-01', minTemp: 10, maxTemp: 18, precipitationSum: 14, et0Evapotranspiration: 2.0 },
      { date: '2026-05-02', minTemp: 11, maxTemp: 19, precipitationSum: 10, et0Evapotranspiration: 2.1 },
      { date: '2026-05-03', minTemp: 11, maxTemp: 20, precipitationSum: 8, et0Evapotranspiration: 2.2 },
      { date: '2026-05-04', minTemp: 12, maxTemp: 21, precipitationSum: 6, et0Evapotranspiration: 2.3 },
      { date: '2026-05-05', minTemp: 12, maxTemp: 21, precipitationSum: 5, et0Evapotranspiration: 2.4 },
    ];

    const rec = calculateSmartIrrigation(
      SAMPLE_CROP,
      10,
      'emergence',
      rainyForecast,
      'drip'
    );

    expect(rec.shouldIrrigateNow).toBe(false);
    expect(rec.bestDay).toBeNull();
  });
});

describe('needsCostInput', () => {
  it('kaynaksız maliyette kullanıcı girişi ister, girilince istemez', () => {
    const preset = getCropEconomicsPreset('biber');
    expect(needsCostInput('bugday')).toBe(false);
    expect(needsCostInput('biber')).toBe(true);
    expect(needsCostInput('biber', { biber: { ...preset, marketPricePerKg: 50 } })).toBe(true);
    const costs = { ...preset.costs, laborCostPerDecare: 9000 };
    expect(needsCostInput('biber', { biber: { ...preset, costs } })).toBe(false);
  });
});
