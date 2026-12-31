import type { Crop } from '@/types/crop';
import type { CropGrowthStage } from '@/types/financeIrrigation';
import type { Planting } from './fieldBook';
import { addDays, daysBetween, generateCropCareSchedule } from './calendarDiseaseEngine';
import {
  describeDay,
  formatDateRange,
  getCropPeriod,
  getObservedPeriod,
  getSpringCare,
  nextPeriod,
} from './cropPeriods';

export interface FieldStage {
  /** null: ürün bu tarihte tarlada değil */
  stage: CropGrowthStage | null;
  /** Ekim kaydından mı, olağan takvimden mi bulundu */
  fromRecord: boolean;
  note: string;
}

/** Bakım kaynağı olmayan ürünlerde ilkbahar ekimi: 1 Nisan - 31 Mayıs */
const DEFAULT_SOWING = [6, 9];

function usualWindow(crop: Crop, city: string): number[] {
  const observed = getObservedPeriod(crop.id, city);
  return getCropPeriod(crop.id).sowing ?? (observed ? [observed.sowing, observed.sowing] : DEFAULT_SOWING);
}

/** Ürünün verilen günde tarlada olup olmadığını ve yaklaşık gelişim evresini bulur. */
export function getFieldStage(
  crop: Crop,
  planting: Planting | undefined,
  today: string,
  city = ''
): FieldStage {
  const record = planting?.cropId === crop.id ? planting : undefined;
  const fromRecord = record !== undefined;
  const window = usualWindow(crop, city);
  const middle = Math.round((window[0] + window[1]) / 2);
  // Kayıt yoksa son bir yıl içindeki olağan ekim tarihi varsayılır.
  const sowingDate =
    record?.sowingDate ?? nextPeriod([middle, middle], addDays(today, -364)).startDate;
  const period = getCropPeriod(crop.id);

  if (sowingDate > today) {
    const { date } = describeDay(sowingDate);
    return { stage: null, fromRecord, note: `${crop.name} için ekim tarihiniz ${date}, ürün henüz tarlada değil.` };
  }

  if (period.perennial) {
    const month = Number(today.slice(5, 7));
    const resting = month === 12 || month <= 2;
    return {
      stage: resting ? 'emergence' : 'vegetative',
      fromRecord,
      note: resting ? `${crop.name} kışın dinlenir, az su tüketir.` : `${crop.name} çok yıllıktır, biçimler arasında yeniden büyür.`,
    };
  }

  const { stages, estimatedHarvestDate } = generateCropCareSchedule(crop, sowingDate, null, false, city);
  const harvestEnd = stages.find((stage) => stage.id === 'harvest')!.endDate;
  if (today > harvestEnd) {
    const usual = nextPeriod(window, today);
    return {
      stage: null,
      fromRecord,
      note: fromRecord
        ? `Ekim kaydınıza göre ${crop.name} hasat dönemi geçti.`
        : `${crop.name} bu tarihte tarlada olmaz. Olağan ekim dönemi: ${formatDateRange(usual.startDate, usual.endDate)}.`,
    };
  }

  const basis = fromRecord ? 'Ekim kaydınıza göre' : 'Olağan ekim takvimine göre';
  const monthDay = Number(sowingDate.slice(5, 7));
  const overwinters = Boolean(period.winter) && (monthDay >= 8 || monthDay === 1);
  if (overwinters) {
    const spring = nextPeriod(getSpringCare(city).topDressing, sowingDate).startDate;
    if (today < spring) {
      return { stage: 'emergence', fromRecord, note: `${basis} kış öncesi ve kış durgunluğu dönemi, bitki az su tüketir.` };
    }
    const progress = daysBetween(spring, today) / Math.max(1, daysBetween(spring, estimatedHarvestDate));
    return { stage: progress < 0.4 ? 'vegetative' : progress < 0.75 ? 'flowering' : 'ripening', fromRecord, note: `${basis} hesaplandı.` };
  }

  const progress = daysBetween(sowingDate, today) / Math.max(1, daysBetween(sowingDate, estimatedHarvestDate));
  const stage =
    progress < 0.2 ? 'emergence' : progress < 0.45 ? 'vegetative' : progress < 0.8 ? 'flowering' : 'ripening';
  return { stage, fromRecord, note: `${basis} hesaplandı.` };
}
