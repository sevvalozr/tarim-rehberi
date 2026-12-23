import type { Crop } from '@/types/crop';
import type { WaterSource } from '@/types/field';

export type IrrigationMode = 'Tümü' | 'Kısıtlı Su' | 'Kuru Tarım' | 'Damla Sulama';

export function mapWaterSourceToIrrigationMode(waterSource?: WaterSource): IrrigationMode {
  if (waterSource === 'Kısıtlı Su') return 'Kısıtlı Su';
  if (waterSource === 'Yağmura Dayalı (Kuru)') return 'Kuru Tarım';
  if (waterSource === 'Damla Sulama') return 'Damla Sulama';
  return 'Tümü';
}

export function filterCropsByIrrigationMode(crops: Crop[], mode: IrrigationMode): Crop[] {
  if (mode === 'Tümü') return crops;

  if (mode === 'Kuru Tarım') {
    return crops.filter(
      (crop) =>
        crop.waterFootprint === 'Düşük' &&
        (crop.droughtTolerance === 'Yüksek' || crop.droughtTolerance === 'Orta-Yüksek')
    );
  }

  if (mode === 'Kısıtlı Su') {
    return crops.filter(
      (crop) =>
        crop.waterFootprint !== 'Yüksek' &&
        crop.droughtTolerance !== 'Düşük'
    );
  }

  // Damla Sulama: düşük ve orta su tüketenler ile kontrollü sulamaya uygun ürünler
  return crops.filter((crop) => crop.waterNeedM3PerDecare <= 550);
}
