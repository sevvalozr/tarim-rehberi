import type { RiskLevel } from '@/components/RiskBadge';

export type CareStageType =
  | 'sowing'
  | 'germination'
  | 'fertilization'
  | 'hoeing'
  | 'harvest';

export interface CareTimelineStage {
  id: CareStageType;
  title: string;
  description: string;
  weekNumber: number;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  statusNote: string;
}

export interface WeatherScheduleShift {
  shouldShift: boolean;
  shiftDays: number;
  /** past: ekim yapılmış, out-of-range: 7 günlük tahmin ekim gününü kapsamıyor */
  reasonType: 'none' | 'past' | 'out-of-range' | 'frost' | 'heavy-rain' | 'both';
  severity: Extract<RiskLevel, 'low' | 'medium' | 'high'>;
  title: string;
  message: string;
  affectedActions: Array<'Ekim' | 'İlaçlama'>;
  originalDate: string;
  recommendedDate: string;
  triggerDates: string[];
}

/**
 * Hasat tarihinin dayanağı.
 * observed: ildeki gözlem, other-provinces: gözlem yapılan diğer iller,
 * publication: araştırma enstitüsü yayını, days: yalnızca gün sayısı
 */
export type HarvestBasis = 'observed' | 'other-provinces' | 'publication' | 'days';

export interface CropCareSchedule {
  cropId: string;
  cropName: string;
  plannedSowingDate: string;
  effectiveSowingDate: string;
  /** Hasat döneminin ilk günü */
  estimatedHarvestDate: string;
  harvestBasis: HarvestBasis;
  harvestNote: string;
  /** Ekim tarihi ürünün bilinen ekim döneminin belirgin dışındaysa uyarı */
  sowingNote: string | null;
  totalWeeks: number;
  shift: WeatherScheduleShift;
  stages: CareTimelineStage[];
}

export interface DiseaseEarlyWarning {
  id: string;
  name: string;
  category: 'Mantar Hastalığı' | 'Zararlı' | 'Bakteriyel / Toprak';
  riskLevel: Extract<RiskLevel, 'low' | 'medium' | 'high'>;
  riskLabel: string;
  triggerSummary: string;
  description: string;
  earlyPrevention: string[];
  biologicalAndCulturalControl: string[];
  cropSpecificNote: string;
}
