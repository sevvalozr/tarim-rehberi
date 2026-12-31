import type { Crop } from '@/types/crop';
import type { WaterSource } from '@/types/field';

export type IrrigationMode = 'Tümü' | 'Kısıtlı Su' | 'Kuru Tarım';

export function mapWaterSourceToIrrigationMode(waterSource?: WaterSource): IrrigationMode {
  if (waterSource === 'Kısıtlı Su') return 'Kısıtlı Su';
  if (waterSource === 'Yağmura Dayalı (Kuru)') return 'Kuru Tarım';
  return 'Tümü';
}

/** Damla sulama ürün elemez: domates, mısır ve pamuk gibi çok su isteyenler de damlayla yetiştirilir. */
export function filterCropsByIrrigationMode(crops: Crop[], mode: IrrigationMode): Crop[] {
  if (mode === 'Tümü') return crops;

  if (mode === 'Kuru Tarım') {
    return crops.filter(
      (crop) =>
        crop.waterFootprint === 'Düşük' &&
        (crop.droughtTolerance === 'Yüksek' || crop.droughtTolerance === 'Orta-Yüksek')
    );
  }

  return crops.filter(
    (crop) => crop.waterFootprint !== 'Yüksek' && crop.droughtTolerance !== 'Düşük'
  );
}
