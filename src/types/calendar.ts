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
  shiftedStartDate?: string;
  shiftedEndDate?: string;
  statusNote: string;
}

export interface WeatherScheduleShift {
  shouldShift: boolean;
  shiftDays: number;
  reasonType: 'none' | 'frost' | 'heavy-rain' | 'both';
  severity: Extract<RiskLevel, 'low' | 'medium' | 'high'>;
  title: string;
  message: string;
  affectedActions: Array<'Ekim' | 'İlaçlama'>;
  originalDate: string;
  recommendedDate: string;
  triggerDates: string[];
}

export interface CropCareSchedule {
  cropId: string;
  cropName: string;
  plannedSowingDate: string;
  effectiveSowingDate: string;
  estimatedHarvestDate: string;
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
