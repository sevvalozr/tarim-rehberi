import { describe, expect, it } from 'vitest';
import cropsData from '@/data/crops.json';
import greenManuresData from '@/data/greenManures.json';
import type { Crop } from '@/types/crop';
import type { FieldProfile } from '@/types/field';
import type { GreenManurePlant } from '@/types/agronomy';
import {
  analyzeCompanionPlants,
  checkFamilyRotationConflict,
  generateThreeYearRotationPlan,
  recommendGreenManures,
} from './agronomyEngine';

const CROPS = cropsData as unknown as Crop[];
const GREEN_MANURES = greenManuresData as unknown as GreenManurePlant[];

const SAMPLE_PROFILE: FieldProfile = {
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

function getCrop(id: string): Crop {
  const found = CROPS.find((c) => c.id === id);
  if (!found) throw new Error(`Crop not found: ${id}`);
  return found;
}

describe('agronomyEngine', () => {
  it('aynı familyadan art arda ekimde yüksek riskli uyarı üretir', () => {
    const bugday = getCrop('bugday');
    const arpa = getCrop('arpa');
    const result = checkFamilyRotationConflict(bugday, arpa);

    expect(result.hasConflict).toBe(true);
    expect(result.sameFamily).toBe(true);
    expect(result.riskLevel).toBe('high');
  });

  it('aynı ürün tekrarında monokültür uyarısı üretir', () => {
    const nohut = getCrop('nohut');
    const result = checkFamilyRotationConflict(nohut, nohut);

    expect(result.hasConflict).toBe(true);
    expect(result.sameCrop).toBe(true);
    expect(result.riskLevel).toBe('high');
  });

  it('farklı familyadan uygun geçişte düşük risk döner', () => {
    const bugday = getCrop('bugday');
    const nohut = getCrop('nohut');
    const result = checkFamilyRotationConflict(bugday, nohut);

    expect(result.hasConflict).toBe(false);
    expect(result.sameFamily).toBe(false);
    expect(result.riskLevel).toBe('low');
  });

  it('Buğday sonrası 3 yıllık münavebe planında ardışık familya tekrarı yapmaz', () => {
    const bugday = getCrop('bugday');
    const plan = generateThreeYearRotationPlan(bugday, CROPS, SAMPLE_PROFILE);

    expect(plan.steps).toHaveLength(3);
    expect(plan.steps[0].recommendedCrop.family).not.toBe(bugday.family);
    expect(plan.steps[1].recommendedCrop.family).not.toBe(plan.steps[0].recommendedCrop.family);
    expect(plan.steps[2].recommendedCrop.family).not.toBe(plan.steps[1].recommendedCrop.family);
    // Kısıtlı su + kireçli toprakta buğday sonrası ilk yıl baklagil (Nohut/Mercimek) önerilmeli
    expect(plan.steps[0].recommendedCrop.nitrogenEffect).toBe('Azot Bağlayıcı');
  });

  it('kardeş bitki analizinde iyi komşuları ve uzak tutulması gerekenleri ayırır', () => {
    const domates = getCrop('domates');
    const analysis = analyzeCompanionPlants(domates, CROPS);

    expect(analysis.goodCompanions.length).toBe(domates.companionPlants.length);
    expect(analysis.avoidCompanions.length).toBe(domates.avoidPlants.length);
    const patatesAvoid = analysis.avoidCompanions.find((item) => item.name === 'Patates');
    expect(patatesAvoid?.matchedCrop?.id).toBe('patates');
  });

  it('hasat sonrası toprak yapısına göre yeşil gübre önerilerini sıralar', () => {
    const bugday = getCrop('bugday');
    const recs = recommendGreenManures(SAMPLE_PROFILE, GREEN_MANURES, bugday);

    expect(recs.length).toBe(GREEN_MANURES.length);
    expect(recs[0].score).toBeGreaterThanOrEqual(recs[1].score);
    // Kireçli + Kısıtlı Su + Buğday sonrası Fiğ / Korunga / Fiğ+Yulaf üst sıralarda olmalı
    expect(['macar-figi', 'fig-yulaf-karisimi', 'korunga']).toContain(recs[0].plant.id);
  });
});
