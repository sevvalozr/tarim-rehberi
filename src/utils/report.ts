import type { Crop } from '@/types/crop';
import type { FieldProfile } from '@/types/field';
import { filterCropsByIrrigationMode, mapWaterSourceToIrrigationMode } from './waterFilter';

/** Tarla profiline pH, toprak tipi ve su kaynağı açısından uyan ürünlerle karar raporu üretir. */
export function buildDecisionReport(profile: FieldProfile, crops: Crop[], now = new Date()) {
  const irrigationMode = mapWaterSourceToIrrigationMode(profile.waterSource);
  const compatibleCrops = filterCropsByIrrigationMode(crops, irrigationMode)
    .filter(
      (crop) =>
        profile.soilPh >= crop.phRange[0] &&
        profile.soilPh <= crop.phRange[1] &&
        crop.soilTypes.includes(profile.soilType)
    )
    .map((crop) => ({
      id: crop.id,
      name: crop.name,
      rotationGroup: crop.rotationGroup,
      waterFootprint: crop.waterFootprint,
      waterNeedM3PerDecare: crop.waterNeedM3PerDecare,
    }));

  return {
    generatedAt: now.toISOString(),
    app: 'TarımRehberi DSS',
    fieldProfile: profile,
    criteria: { soilPh: profile.soilPh, soilType: profile.soilType, irrigationMode },
    compatibleCropCount: compatibleCrops.length,
    compatibleCrops,
  };
}

/** Türkçe karakterleri sadeleştirerek güvenli bir dosya adı üretir. */
export function buildReportFileName({ city, district }: FieldProfile): string {
  const slug = `${city}-${district}`
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `tarla-karar-raporu-${slug}.json`;
}
