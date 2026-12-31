import type { Crop, NitrogenEffect, RotationGroup, WaterFootprintLevel } from './crop';
import type { SoilType } from './field';

export type AgronomyRiskLevel = 'low' | 'medium' | 'high';

export interface RotationYearStep {
  year: 1 | 2 | 3;
  label: string;
  recommendedCrop: Crop;
  alternativeCrops: Crop[];
  reason: string;
  nitrogenBalance: string;
  compatibilityScore: number;
  /** Önerilen ürün tarla şartlarına tam uymuyorsa nedeni */
  fieldWarning?: string;
}

export interface RotationPlan {
  previousCrop: Crop;
  steps: RotationYearStep[];
  summary: string;
  soilBalanceStatus: string;
}

export interface FamilyConflictCheck {
  hasConflict: boolean;
  riskLevel: AgronomyRiskLevel;
  title: string;
  message: string;
  sameCrop: boolean;
  sameFamily: boolean;
  sameRotationGroup: boolean;
}

export interface CompanionItem {
  name: string;
  matchedCrop?: Crop;
  benefitOrRisk: string;
}

export interface CompanionAnalysis {
  mainCrop: Crop;
  goodCompanions: CompanionItem[];
  avoidCompanions: CompanionItem[];
  summary: string;
}

export interface GreenManurePlant {
  id: string;
  name: string;
  family: string;
  category: string;
  nitrogenGainKgPerDecare: number;
  soilTypes: SoilType[];
  phRange: [number, number];
  waterFootprint: WaterFootprintLevel;
  sowingWindow: string;
  incorporationDays: number;
  benefits: string[];
  recommendedAfterEffects: NitrogenEffect[];
}

export interface GreenManureRecommendation {
  plant: GreenManurePlant;
  score: number;
  riskLevel: AgronomyRiskLevel;
  matchReasons: string[];
}

export const ROTATION_GROUP_ORDER: Record<RotationGroup, RotationGroup[]> = {
  Tahıl: ['Baklagil', 'Yağlı Tohum', 'Çapa Bitkisi', 'Yem Bitkisi', 'Endüstri Bitkisi'],
  Baklagil: ['Tahıl', 'Çapa Bitkisi', 'Yağlı Tohum', 'Endüstri Bitkisi', 'Yem Bitkisi'],
  'Çapa Bitkisi': ['Baklagil', 'Tahıl', 'Yem Bitkisi', 'Yağlı Tohum', 'Endüstri Bitkisi'],
  'Yağlı Tohum': ['Tahıl', 'Baklagil', 'Çapa Bitkisi', 'Yem Bitkisi', 'Endüstri Bitkisi'],
  'Endüstri Bitkisi': ['Baklagil', 'Tahıl', 'Yem Bitkisi', 'Yağlı Tohum', 'Çapa Bitkisi'],
  'Yem Bitkisi': ['Çapa Bitkisi', 'Tahıl', 'Yağlı Tohum', 'Endüstri Bitkisi', 'Baklagil'],
};
