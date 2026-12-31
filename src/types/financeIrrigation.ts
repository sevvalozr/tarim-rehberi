export interface CostBreakdown {
  seedCostPerDecare: number;
  fertilizerCostPerDecare: number;
  pesticideCostPerDecare: number;
  irrigationCostPerDecare: number;
  laborCostPerDecare: number;
}

export interface CropEconomicsPreset {
  cropId: string;
  costs: CostBreakdown;
  expectedYieldKgPerDecare: number;
  marketPricePerKg: number;
  /** Kullanıcı kaynaksız maliyetleri kendi değerleri olarak onayladı. */
  costConfirmed?: boolean;
}

export interface DataSource {
  label: string;
  url: string;
}

/** null: kaynak bulunamadı, değer tahmindir. */
export interface EconomicsSources {
  yield: DataSource | null;
  price: DataSource | null;
  cost: DataSource | null;
}

export interface CostShareItem {
  key: keyof CostBreakdown;
  label: string;
  amountPerDecare: number;
  percent: number;
}

export type ProfitabilityStatus = 'profitable' | 'marginal' | 'loss';

export interface FinancialSimulationResult {
  cropId: string;
  cropName: string;
  areaDecares: number;
  totalCostPerDecare: number;
  totalCostForField: number;
  grossRevenuePerDecare: number;
  grossRevenueForField: number;
  netProfitPerDecare: number;
  netProfitForField: number;
  profitMarginPercent: number;
  breakEvenYieldKgPerDecare: number;
  breakEvenPricePerKg: number;
  roiPercent: number;
  profitabilityStatus: ProfitabilityStatus;
  costShares: CostShareItem[];
}

export type CropGrowthStage =
  | 'emergence'
  | 'vegetative'
  | 'flowering'
  | 'ripening';

export type IrrigationMethod = 'flood' | 'sprinkler' | 'drip';

export interface DailyIrrigationDay {
  date: string;
  minTemp: number;
  maxTemp: number;
  et0Mm: number;
  cropEtcMm: number;
  precipitationMm: number;
  effectiveRainMm: number;
  netWaterDeficitMm: number;
  suitabilityScore: number;
  recommended: boolean;
  reason: string;
}

export interface IrrigationRecommendation {
  cropId: string;
  cropName: string;
  areaDecares: number;
  /** null: ürün tarlada değil */
  growthStage: CropGrowthStage | null;
  kcFactor: number;
  bestDay: DailyIrrigationDay | null;
  shouldIrrigateNow: boolean;
  urgencyLevel: 'low' | 'medium' | 'high';
  status: 'irrigate' | 'wait' | 'rain-covers' | 'low-need' | 'rainfed' | 'not-in-field';
  title: string;
  summary: string;
  fiveDayEt0TotalMm: number;
  fiveDayRainTotalMm: number;
  fiveDayNetNeedMm: number;
  fiveDayTraditionalFloodM3: number;
  /** Seçilen yöntemle, hava tahminine göre sulama */
  fiveDaySmartM3: number;
  fiveDayWaterSavedM3: number;
  waterSavedPercent: number;
  seasonTraditionalFloodM3: number;
  seasonSmartM3: number;
  seasonWaterSavedM3: number;
  dailyPlan: DailyIrrigationDay[];
}
