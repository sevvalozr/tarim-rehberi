import type { SoilType } from './field';

export type WaterFootprintLevel = 'Düşük' | 'Orta' | 'Yüksek';
export type DroughtToleranceLevel = 'Düşük' | 'Orta' | 'Orta-Yüksek' | 'Yüksek';
export type RotationGroup =
  | 'Baklagil'
  | 'Tahıl'
  | 'Çapa Bitkisi'
  | 'Yağlı Tohum'
  | 'Endüstri Bitkisi'
  | 'Yem Bitkisi';

export type NitrogenEffect = 'Azot Bağlayıcı' | 'Orta Tüketici' | 'Yüksek Tüketici';

export interface Crop {
  id: string;
  name: string;
  family: string;
  rotationGroup: RotationGroup;
  waterFootprint: WaterFootprintLevel;
  waterNeedM3PerDecare: number;
  droughtTolerance: DroughtToleranceLevel;
  minTemp: number;
  maxTemp: number;
  optimalTemp: [number, number];
  phRange: [number, number];
  soilTypes: SoilType[];
  sowingSeason: string;
  growthDays: number;
  nitrogenEffect: NitrogenEffect;
  companionPlants: string[];
  avoidPlants: string[];
  greenManureAfter: string;
}
