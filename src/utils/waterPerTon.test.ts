import { describe, expect, it } from 'vitest';
import cropsData from '@/data/crops.json';
import { CROP_ECONOMICS_PRESETS, estimateWaterPerTon } from './financeIrrigationEngine';

describe('estimateWaterPerTon', () => {
  it('ürünün kendi verimini kullanır', () => {
    expect(estimateWaterPerTon({ id: 'domates', waterNeedM3PerDecare: 650 })).toBe(118);
    expect(estimateWaterPerTon({ id: 'nohut', waterNeedM3PerDecare: 250 })).toBe(1515);
  });

  it('katalogdaki her ürünün verim verisi vardır', () => {
    for (const { id } of cropsData) expect(CROP_ECONOMICS_PRESETS).toHaveProperty(id);
  });
});
