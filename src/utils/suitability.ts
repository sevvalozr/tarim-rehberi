import type { Crop } from '@/types/crop';
import type { FieldProfile } from '@/types/field';
import { growsInProvince } from './cropPeriods';
import { filterCropsByIrrigationMode, mapWaterSourceToIrrigationMode } from './waterFilter';

/** Su kaynağı yetiyor ve ürün bu ilde yetişiyor; toprak uyumuna bakılmaz. */
export function isGrowable(crop: Crop, profile: FieldProfile): boolean {
  const mode = mapWaterSourceToIrrigationMode(profile.waterSource);
  return filterCropsByIrrigationMode([crop], mode).length > 0 && growsInProvince(crop.id, profile.city);
}

export function isSuitableForField(crop: Crop, profile: FieldProfile): boolean {
  return (
    profile.soilPh >= crop.phRange[0] &&
    profile.soilPh <= crop.phRange[1] &&
    crop.soilTypes.includes(profile.soilType) &&
    isGrowable(crop, profile)
  );
}
