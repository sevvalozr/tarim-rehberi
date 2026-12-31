import { describe, expect, it } from 'vitest';
import cropsData from '@/data/crops.json';
import { calculateDroughtRisk, type DailyForecastPoint, type WeatherForecastData } from '@/services/weatherService';
import type { Crop } from '@/types/crop';
import type { FieldProfile } from '@/types/field';
import { generateThreeYearRotationPlan } from './agronomyEngine';
import { evaluateWeatherShift } from './calendarDiseaseEngine';
import { describeDay } from './cropPeriods';
import { getFieldStage } from './cropStage';
import { calculateSmartIrrigation } from './financeIrrigationEngine';
import { buildDecisionReport } from './report';

const CROPS = cropsData as unknown as Crop[];
const crop = (id: string) => CROPS.find((item) => item.id === id)!;

const day = (date: string, minTemp: number, maxTemp: number, rain: number, et0: number): DailyForecastPoint => ({
  date,
  minTemp,
  maxTemp,
  precipitationSum: rain,
  et0Evapotranspiration: et0,
});
const weather = (daily: DailyForecastPoint[]) =>
  ({
    daily,
    avgHumidity7d: 60,
    totalPrecipitation7d: daily.reduce((sum, item) => sum + item.precipitationSum, 0),
    minTemp7d: Math.min(...daily.map((item) => item.minTemp)),
    maxTemp7d: Math.max(...daily.map((item) => item.maxTemp)),
  }) as WeatherForecastData;
const field = (change: Partial<FieldProfile> = {}): FieldProfile => ({
  city: 'Konya',
  district: 'Merkez',
  areaDecares: 10,
  soilType: 'Tınlı',
  soilPh: 7,
  waterSource: 'Kanal / Gölet',
  ...change,
});

const HOT = ['2026-07-01', '2026-07-02', '2026-07-03', '2026-07-04', '2026-07-05', '2026-07-06'].map((date) =>
  day(date, 18, 31, 0, 6)
);

describe('günler', () => {
  it('tarihi ay ve gün adıyla yazar', () => {
    expect(describeDay('2026-12-31')).toEqual({ date: '31 Aralık', weekday: 'Perşembe' });
    expect(describeDay('2027-01-01')).toEqual({ date: '1 Ocak', weekday: 'Cuma' });
  });
});

describe('sulama önerisi', () => {
  it('donda ve soğukta su açığı olsa da sulama günü önermez', () => {
    const cold = HOT.map((item) => ({ ...item, minTemp: -3, maxTemp: 4 }));
    const result = calculateSmartIrrigation(crop('domates'), 10, 'flowering', cold);
    expect(result).toMatchObject({ bestDay: null, status: 'wait', shouldIrrigateNow: false, fiveDaySmartM3: 0 });
    expect(result.dailyPlan[0].reason).toContain('Don');
  });

  it('geçmiş günü atar, en uygun günü adıyla söyler', () => {
    const result = calculateSmartIrrigation(crop('domates'), 10, 'flowering', HOT, 'drip', { today: '2026-07-02' });
    expect(result.dailyPlan.map((item) => item.date)).toEqual(HOT.slice(1).map((item) => item.date));
    expect(result.title).toBe('En uygun sulama günü: 2 Temmuz Perşembe');
  });

  it('ihtiyaç düşükse yağış yeterli demez; yağış yeterliyse söyler', () => {
    const cool = HOT.map((item) => ({ ...item, maxTemp: 14, et0Evapotranspiration: 0.8 }));
    expect(calculateSmartIrrigation(crop('bugday'), 10, 'emergence', cool).status).toBe('low-need');
    const rainy = HOT.map((item, i) => ({ ...item, precipitationSum: i === 0 ? 60 : 0 }));
    // İlk günün fazla yağışı sonraki günlere kalır
    expect(calculateSmartIrrigation(crop('domates'), 10, 'flowering', rainy)).toMatchObject({
      status: 'rain-covers',
      fiveDayNetNeedMm: 0,
    });
  });

  it('kuru tarlada ve tarlada olmayan üründe gün önermez', () => {
    expect(calculateSmartIrrigation(crop('nohut'), 10, 'flowering', HOT, 'drip', { rainfed: true })).toMatchObject({ status: 'rainfed', bestDay: null });
    expect(calculateSmartIrrigation(crop('domates'), 10, null, HOT)).toMatchObject({ status: 'not-in-field', bestDay: null });
  });

  it('her ürün, ay ve ilde evre bulur; kışın yazlık ürün tarlada görünmez', () => {
    expect(getFieldStage(crop('domates'), undefined, '2026-12-31', 'Konya').stage).toBeNull();
    expect(getFieldStage(crop('domates'), undefined, '2026-07-15', 'Konya').stage).toBe('flowering');
    expect(getFieldStage(crop('bugday'), undefined, '2026-12-31', 'Konya').stage).toBe('emergence');
    expect(getFieldStage(crop('bugday'), undefined, '2026-09-01', 'Konya').stage).toBeNull();
    expect(getFieldStage(crop('yonca'), undefined, '2026-06-01', 'Konya').stage).toBe('vegetative');
    const planting = { cropId: 'domates', sowingDate: '2026-05-10' };
    expect(getFieldStage(crop('domates'), planting, '2026-05-20', 'Konya')).toMatchObject({ stage: 'emergence', fromRecord: true });
    expect(getFieldStage(crop('domates'), planting, '2026-05-01', 'Konya').stage).toBeNull();
    for (const item of CROPS) {
      const stages = Array.from({ length: 12 }, (_, m) =>
        getFieldStage(item, undefined, `2026-${String(m + 1).padStart(2, '0')}-15`, 'Ankara').stage
      );
      expect(stages.filter(Boolean).length, item.id).toBeGreaterThanOrEqual(3);
      if (item.id !== 'yonca') expect(stages, item.id).toContain(null);
    }
  });
});

describe('ürün seçimi', () => {
  it('ekim nöbeti tarlaya uyanları öne alır, yoncayı bir yıla sığdırmaz, uymayanı uyarır', () => {
    for (const water of ['Yağmura Dayalı (Kuru)', 'Kısıtlı Su', 'Kanal / Gölet'] as const) {
      for (const soilType of ['Killi', 'Tınlı', 'Kireçli', 'Kumlu'] as const) {
        const profile = field({ waterSource: water, soilType });
        const suitable = buildDecisionReport(profile, CROPS).compatibleCrops.map((item) => item.id);
        for (const previous of CROPS) {
          const { steps } = generateThreeYearRotationPlan(previous, CROPS, profile);
          const nonCereal = [previous, ...steps.map((step) => step.recommendedCrop)].filter((item) => item.rotationGroup !== 'Tahıl');
          expect(new Set(nonCereal).size).toBe(nonCereal.length);
          for (const step of steps) {
            expect(step.recommendedCrop.id).not.toBe('yonca');
            expect(step.fieldWarning === undefined).toBe(suitable.includes(step.recommendedCrop.id));
          }
        }
      }
    }
  });

  it('yetişmediği ilde pamuğu eler, damla sulamada çok su isteyen ürünleri elemez', () => {
    const ids = (city: string) =>
      buildDecisionReport(field({ city, waterSource: 'Damla Sulama' }), CROPS).compatibleCrops.map((item) => item.id);
    expect(ids('Erzurum')).not.toContain('pamuk');
    expect(ids('Adana')).toEqual(expect.arrayContaining(['pamuk', 'domates', 'misir']));
  });
});

describe('hava uyarıları', () => {
  it('dayanıklı kışlık üründe hafif don ekimi ertelemez, ekimden önceki don sayılmaz', () => {
    const mild = weather([day('2026-11-01', -1, 9, 0, 1), day('2026-11-02', 4, 12, 0, 1), day('2026-11-03', 4, 12, 0, 1)]);
    expect(evaluateWeatherShift('2026-11-01', crop('bugday'), mild).shouldShift).toBe(false);
    expect(evaluateWeatherShift('2026-11-01', crop('nohut'), mild).shouldShift).toBe(false);
    expect(evaluateWeatherShift('2026-11-01', crop('patates'), mild).shouldShift).toBe(true);
    const onion = { ...crop('patates'), minTemp: 3 };
    expect(evaluateWeatherShift('2026-11-02', onion, mild).shouldShift).toBe(false);
  });

  it('soğuk ve yağışsız haftada kuraklık alarmı vermez', () => {
    expect(calculateDroughtRisk(weather([day('2026-12-31', -3, 4, 0, 0.6)])).level).toBe('low');
  });
});
