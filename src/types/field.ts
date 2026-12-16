export const SOIL_TYPES = ['Killi', 'Tınlı', 'Kumlu', 'Kireçli', 'Organik'] as const;
export type SoilType = (typeof SOIL_TYPES)[number];

export const WATER_SOURCES = [
  'Yağmura Dayalı (Kuru)',
  'Kuyu / Sondaj',
  'Damla Sulama',
  'Kanal / Gölet',
  'Kısıtlı Su',
] as const;
export type WaterSource = (typeof WATER_SOURCES)[number];

export interface FieldProfile {
  city: string;
  district: string;
  latitude?: number;
  longitude?: number;
  areaDecares: number;
  soilType: SoilType;
  soilPh: number;
  waterSource: WaterSource;
  previousCropId?: string;
}

export interface ValidationResult<T> {
  success: boolean;
  data?: T;
  errors: Record<string, string>;
}
