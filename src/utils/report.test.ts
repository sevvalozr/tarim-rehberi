import { describe, expect, it } from 'vitest';
import cropsData from '@/data/crops.json';
import type { Crop } from '@/types/crop';
import type { FieldProfile } from '@/types/field';
import { buildDecisionReport, buildReportFileName } from './report';

const CROPS = cropsData as unknown as Crop[];

const PROFILE: FieldProfile = {
  city: 'İzmir',
  district: 'Ödemiş',
  areaDecares: 45,
  soilType: 'Kireçli',
  soilPh: 7.4,
  waterSource: 'Yağmura Dayalı (Kuru)',
};

describe('karar raporu', () => {
  it('yalnızca pH, toprak tipi ve su kaynağına uyan ürünleri listeler', () => {
    const report = buildDecisionReport(PROFILE, CROPS);

    expect(report.compatibleCropCount).toBeGreaterThan(0);
    expect(report.compatibleCropCount).toBe(report.compatibleCrops.length);
    for (const { id } of report.compatibleCrops) {
      const crop = CROPS.find((c) => c.id === id)!;
      expect(crop.soilTypes).toContain('Kireçli');
      expect(crop.waterFootprint).toBe('Düşük');
      expect(crop.phRange[0]).toBeLessThanOrEqual(7.4);
      expect(crop.phRange[1]).toBeGreaterThanOrEqual(7.4);
    }
  });

  it('Türkçe karakterlerden güvenli dosya adı üretir', () => {
    expect(buildReportFileName(PROFILE)).toBe('tarla-karar-raporu-izmir-odemis.json');
  });
});
