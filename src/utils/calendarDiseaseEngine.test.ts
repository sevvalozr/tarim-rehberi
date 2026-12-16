import { describe, expect, it } from 'vitest';
import type { WeatherForecastData } from '@/services/weatherService';
import type { Crop } from '@/types/crop';
import {
  addDays,
  evaluateDiseaseWarnings,
  evaluateWeatherShift,
  generateCropCareSchedule,
} from './calendarDiseaseEngine';

const sampleTomato: Crop = {
  id: 'domates',
  name: 'Domates (Salçalık/Sofralık)',
  family: 'Solanaceae',
  rotationGroup: 'Çapa Bitkisi',
  waterFootprint: 'Yüksek',
  waterNeedM3PerDecare: 650,
  droughtTolerance: 'Düşük',
  minTemp: 5,
  maxTemp: 35,
  optimalTemp: [21, 29],
  phRange: [5.8, 7.0],
  soilTypes: ['Tınlı', 'Organik', 'Kumlu'],
  sowingSeason: 'İlkbahar (Nisan - Mayıs)',
  growthDays: 115,
  nitrogenEffect: 'Yüksek Tüketici',
  companionPlants: ['Fesleğen', 'Kadife Çiçeği'],
  avoidPlants: ['Patates'],
  greenManureAfter: 'Kışlık Bakla önerilir.',
};

function makeWeather(overrides: Partial<WeatherForecastData> = {}): WeatherForecastData {
  return {
    latitude: 37.72,
    longitude: 33.55,
    fetchedAt: Date.now(),
    fromCache: false,
    currentTemp: 21,
    currentHumidity: 58,
    currentPrecipitation: 0,
    avgHumidity7d: 55,
    totalPrecipitation7d: 4,
    minTemp7d: 11,
    maxTemp7d: 26,
    daily: [
      { date: '2026-04-10', minTemp: 12, maxTemp: 24, precipitationSum: 0, et0Evapotranspiration: 3.5 },
      { date: '2026-04-11', minTemp: 11, maxTemp: 25, precipitationSum: 2, et0Evapotranspiration: 3.6 },
      { date: '2026-04-12', minTemp: 13, maxTemp: 26, precipitationSum: 2, et0Evapotranspiration: 3.8 },
    ],
    ...overrides,
  };
}

describe('calendarDiseaseEngine', () => {
  it('generates 5 weekly care stages when weather is suitable', () => {
    const weather = makeWeather();
    const schedule = generateCropCareSchedule(sampleTomato, '2026-04-10', weather, true);

    expect(schedule.shift.shouldShift).toBe(false);
    expect(schedule.effectiveSowingDate).toBe('2026-04-10');
    expect(schedule.stages).toHaveLength(5);
    expect(schedule.stages.map((s) => s.id)).toEqual([
      'sowing',
      'germination',
      'fertilization',
      'hoeing',
      'harvest',
    ]);
    expect(schedule.stages[0].weekNumber).toBe(1);
    expect(schedule.estimatedHarvestDate).toBe(addDays('2026-04-10', 115));
  });

  it('auto-shifts sowing date when unexpected cold/frost is forecasted', () => {
    const coldWeather = makeWeather({
      minTemp7d: 1,
      daily: [
        { date: '2026-04-10', minTemp: 8, maxTemp: 18, precipitationSum: 0, et0Evapotranspiration: 2.5 },
        { date: '2026-04-11', minTemp: 1, maxTemp: 14, precipitationSum: 0, et0Evapotranspiration: 2.0 },
        { date: '2026-04-12', minTemp: 7, maxTemp: 19, precipitationSum: 0, et0Evapotranspiration: 2.8 },
      ],
    });

    const shift = evaluateWeatherShift('2026-04-10', sampleTomato, coldWeather);
    expect(shift.shouldShift).toBe(true);
    expect(shift.reasonType).toBe('frost');
    expect(shift.shiftDays).toBeGreaterThanOrEqual(3);
    expect(shift.recommendedDate).toBe(addDays('2026-04-10', shift.shiftDays));
  });

  it('auto-shifts both sowing and spraying when heavy rain is forecasted', () => {
    const rainyWeather = makeWeather({
      totalPrecipitation7d: 42,
      daily: [
        { date: '2026-04-10', minTemp: 12, maxTemp: 20, precipitationSum: 18, et0Evapotranspiration: 1.5 },
        { date: '2026-04-11', minTemp: 11, maxTemp: 19, precipitationSum: 16, et0Evapotranspiration: 1.4 },
      ],
    });

    const shift = evaluateWeatherShift('2026-04-10', sampleTomato, rainyWeather);
    expect(shift.shouldShift).toBe(true);
    expect(shift.reasonType).toBe('heavy-rain');
    expect(shift.affectedActions).toContain('İlaçlama');
    expect(shift.affectedActions).toContain('Ekim');
  });

  it('triggers high risk Mildiyö / Külleme warning when humidity > 80% and temp is 18-25°C', () => {
    const humidMildWeather = makeWeather({
      avgHumidity7d: 85,
      currentHumidity: 86,
      daily: [
        { date: '2026-04-10', minTemp: 16, maxTemp: 26, precipitationSum: 2, et0Evapotranspiration: 2.2 },
        { date: '2026-04-11', minTemp: 17, maxTemp: 25, precipitationSum: 1, et0Evapotranspiration: 2.3 },
      ],
    });

    const warnings = evaluateDiseaseWarnings(humidMildWeather, sampleTomato);
    const mildew = warnings.find((w) => w.id === 'mildew-powdery-high');

    expect(mildew).toBeDefined();
    expect(mildew?.riskLevel).toBe('high');
    expect(mildew?.biologicalAndCulturalControl.length).toBeGreaterThan(0);
  });

  it('triggers spider mite / aphid warning in hot and dry conditions', () => {
    const hotDryWeather = makeWeather({
      avgHumidity7d: 35,
      currentHumidity: 32,
      maxTemp7d: 35,
      daily: [
        { date: '2026-04-10', minTemp: 18, maxTemp: 35, precipitationSum: 0, et0Evapotranspiration: 6.5 },
      ],
    });

    const warnings = evaluateDiseaseWarnings(hotDryWeather, sampleTomato);
    expect(warnings.some((w) => w.id === 'spider-mite-aphid' && w.riskLevel === 'high')).toBe(true);
  });

  it('returns low disease pressure entry when no risk rules trigger', () => {
    const benignWeather = makeWeather();
    const warnings = evaluateDiseaseWarnings(benignWeather, sampleTomato);

    expect(warnings).toHaveLength(1);
    expect(warnings[0].riskLevel).toBe('low');
  });
});
