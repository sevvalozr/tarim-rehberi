import { describe, expect, it } from 'vitest';
import cropsData from '@/data/crops.json';
import periodsData from '@/data/cropPeriods.json';
import type { Crop } from '@/types/crop';
import type { WeatherForecastData } from '@/services/weatherService';
import { addDays, daysBetween, generateCropCareSchedule } from './calendarDiseaseEngine';
import { formatDateRange, getCropPeriod, getObservedPeriod, halfMonthsOutside } from './cropPeriods';

const crops = cropsData as unknown as Crop[];
const plan = (cropId: string, date: string, city?: string) =>
  generateCropCareSchedule(crops.find((crop) => crop.id === cropId)!, date, null, false, city);
const stage = (schedule: ReturnType<typeof plan>, id: string) =>
  schedule.stages.find((item) => item.id === id);

describe('dönem verisi', () => {
  it('her ürün için kayıt ve geçerli yarım aylar içerir', () => {
    for (const crop of crops) expect(periodsData.crops).toHaveProperty(crop.id);
    for (const crop of crops) {
      for (const [city, pair] of Object.entries(getCropPeriod(crop.id).observed ?? {})) {
        expect(pair, `${crop.id} ${city}`).toHaveLength(2);
        expect(pair.every((n) => Number.isInteger(n) && n >= 0 && n <= 23)).toBe(true);
      }
    }
    expect(Object.keys(periodsData.crops.bugday.observed)).toHaveLength(81);
  });

  it('il adını yazım farkına rağmen bulur', () => {
    const urfa = getObservedPeriod('bugday', 'Şanlıurfa');
    expect(urfa?.local).toBe(true);
    for (const name of ['ŞANLIURFA', 'sanliurfa', ' Urfa ']) {
      expect(getObservedPeriod('bugday', name)).toEqual(urfa);
    }
    expect(getObservedPeriod('bugday', 'İçel')).toEqual(getObservedPeriod('bugday', 'Mersin'));
    expect(getObservedPeriod('bugday', 'IĞDIR')?.local).toBe(true);
    expect(getObservedPeriod('bugday', 'Paris')?.local).toBe(false);
    expect(getObservedPeriod('domates', 'Konya')).toBeNull();
  });

  it('dönem farkını ve tarih aralığını yıl sonunda doğru hesaplar', () => {
    expect(halfMonthsOutside(18, [17, 19])).toBe(0);
    expect(halfMonthsOutside(0, [22, 23])).toBe(1);
    expect(halfMonthsOutside(23, [1, 3])).toBe(-2);
    expect(formatDateRange('2027-07-01', '2027-07-15')).toBe('1–15 Temmuz 2027');
    expect(formatDateRange('2027-03-01', '2027-04-15')).toBe('1 Mart – 15 Nisan 2027');
    expect(formatDateRange('2026-12-30', '2027-01-04')).toBe('30 Aralık 2026 – 4 Ocak 2027');
  });
});

describe('kışlık ekim takvimi', () => {
  it('arpayı nisanda değil, ilin hasat döneminde biçtirir', () => {
    const konya = plan('arpa', '2026-10-01', 'Konya');
    expect(konya.estimatedHarvestDate).toBe('2027-07-01');
    expect(konya.harvestBasis).toBe('observed');
    expect(plan('arpa', '2026-10-20', 'Adana').estimatedHarvestDate).toBe('2027-05-16');
  });

  it('gübre ve ot mücadelesini ile göre ilkbahara koyar', () => {
    expect(stage(plan('bugday', '2026-10-10', 'Konya'), 'fertilization')?.startDate).toBe('2027-03-01');
    expect(stage(plan('bugday', '2026-11-05', 'Adana'), 'fertilization')?.startDate).toBe('2027-02-16');
    expect(stage(plan('bugday', '2026-09-20', 'Muş'), 'fertilization')?.startDate).toBe('2027-04-01');
  });

  it('mercimekte üst gübre göstermez, kanolada otu sonbaharda arar', () => {
    expect(stage(plan('mercimek', '2026-11-10', 'Şanlıurfa'), 'fertilization')).toBeUndefined();
    const canola = plan('kanola', '2026-09-20', 'Edirne');
    expect(canola.stages.map((item) => item.id)).toEqual(['sowing', 'germination', 'hoeing', 'fertilization', 'harvest']);
    expect(canola.estimatedHarvestDate).toBe('2027-06-01');
  });
});

describe('yazlık ekim takvimi', () => {
  it('döneminde ekilende gözlemi, ikinci üründe gün sayısını kullanır', () => {
    expect(plan('misir', '2026-04-20', 'Konya')).toMatchObject({ harvestBasis: 'observed', estimatedHarvestDate: '2026-09-16' });
    const second = plan('misir', '2026-06-25', 'Adana');
    expect(second.harvestBasis).toBe('days');
    expect(second.estimatedHarvestDate).toBe(addDays('2026-06-25', 135));
    expect(second.sowingNote).toContain('sonrasında');
  });

  it('dönemi dışındaki ekimi bildirir, dönemindekini bildirmez', () => {
    expect(plan('bugday', '2026-10-10', 'Konya').sowingNote).toBeNull();
    expect(plan('bugday', '2026-05-10', 'Konya').sowingNote).toContain('Konya için');
    expect(plan('arpa', '2027-03-05', 'Konya').sowingNote).toBeNull();
    expect(plan('domates', '2026-12-31', 'Konya').sowingNote).toContain('16 Nisan – 31 Mayıs');
  });
});

it('her ürün, il ve ay için aşamalar sıralı ve hasattan öncedir', () => {
  const cities = [...Object.keys(periodsData.crops.bugday.observed), 'Bilinmeyen'];
  for (const crop of crops) {
    for (const city of cities) {
      for (let month = 1; month <= 12; month += 1) {
        for (const day of ['01', '14', '28']) {
          const date = `2026-${String(month).padStart(2, '0')}-${day}`;
          const { stages, estimatedHarvestDate } = plan(crop.id, date, city);
          const label = `${crop.id} ${city} ${date}`;
          expect(stages[0].id, label).toBe('sowing');
          expect(stages[stages.length - 1].id, label).toBe('harvest');
          const length = daysBetween(date, estimatedHarvestDate);
          expect(length > 45 && length < 445, `${label} ${length}`).toBe(true);
          for (const item of stages) expect(item.startDate <= item.endDate, `${label} ${item.id}`).toBe(true);
        }
      }
    }
  }
});

it('aylar sonraki ekimi bu haftanın havasına göre ötelemez', () => {
  const frost = {
    minTemp7d: -5,
    totalPrecipitation7d: 0,
    daily: [{ date: '2026-12-31', minTemp: -5, maxTemp: 3, precipitationSum: 0, et0Evapotranspiration: 1 }],
  } as unknown as WeatherForecastData;
  const bugday = crops.find((crop) => crop.id === 'bugday')!;
  const schedule = generateCropCareSchedule(bugday, '2027-10-10', frost, true, 'Konya');
  expect(schedule.effectiveSowingDate).toBe('2027-10-10');
  expect(schedule.shift.reasonType).toBe('out-of-range');
});
