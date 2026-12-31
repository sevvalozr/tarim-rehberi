import type { DailyForecastPoint, WeatherForecastData } from '@/services/weatherService';
import type { CareTimelineStage } from '@/types/calendar';
import type { Crop } from '@/types/crop';
import { daysBetween, generateCropCareSchedule } from './calendarDiseaseEngine';

export interface TodayNotice {
  id: 'frost' | 'rain' | 'heat' | 'calm';
  level: 'low' | 'medium' | 'high';
  title: string;
  detail: string;
}

export interface FieldTask {
  state: 'now' | 'next' | 'done';
  stage: CareTimelineStage;
  /** Aşama başlayana kadar kalan gün (`next`) */
  daysLeft: number;
  /** Kışa denk geldiği için gösterilmeyen gübreleme ya da çapa varsa true */
  winterCare: boolean;
}

const RAIN_MM = 5;
const HEAVY_RAIN_MM = 15;
const HEAT_C = 35;
/** Günün en düşük sıcaklığı genellikle sabaha karşı görülür; bu saatten sonra bugünün donu geçmiştir. */
const FROST_HOUR = 9;

const formatDegree = (value: number) => `${value.toLocaleString('tr-TR')}°C`;

/** Yerel takvime göre YYYY-AA-GG; toISOString gece yarısından sonra dünü verebilir. */
export function toLocalIsoDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function dayName(iso: string, today: string): string {
  const distance = daysBetween(today, iso);
  if (distance === 0) return 'Bugün';
  if (distance === 1) return 'Yarın';
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('tr-TR', { weekday: 'long' });
}

export function getTodayForecast(
  weather: WeatherForecastData,
  now: Date
): DailyForecastPoint | undefined {
  const today = toLocalIsoDate(now);
  return weather.daily.find((day) => day.date === today);
}

/** Tahminden, bugün bilinmesi gereken don, yağış ve sıcak uyarılarını önem sırasıyla çıkarır. */
export function buildTodayNotices(
  weather: WeatherForecastData,
  now: Date,
  crop?: Crop
): TodayNotice[] {
  const today = toLocalIsoDate(now);
  const days = weather.daily.filter((day) => day.date >= today);
  const notices: TodayNotice[] = [];

  const cold = days.filter(
    (day) => day.minTemp <= 2 && (day.date !== today || now.getHours() < FROST_HOUR)
  );
  if (cold.length > 0) {
    const first = cold[0];
    const lowest = Math.min(...cold.map((day) => day.minTemp));
    const frost = lowest <= 0;
    const belowCropLimit = crop !== undefined && lowest < crop.minTemp;
    const nights = cold.length > 1 ? ` Bu hafta ${cold.length} gece 2°C ve altında.` : '';
    notices.push({
      id: 'frost',
      level: frost || belowCropLimit ? 'high' : 'medium',
      title: `${frost ? 'Don bekleniyor' : 'Kırağı olabilir'}: en düşük ${formatDegree(lowest)}`,
      detail: `İlk soğuk ${dayName(first.date, today).toLocaleLowerCase('tr-TR')} sabaha karşı, ${formatDegree(first.minTemp)}.${nights}${
        belowCropLimit
          ? ` ${crop.name} için sınır ${formatDegree(crop.minTemp)}; ürünü koruyun.`
          : ' Hassas fideleri örtün.'
      }`,
    });
  }

  const rainy = days.find((day) => day.precipitationSum >= RAIN_MM);
  if (rainy) {
    const heavy = rainy.precipitationSum >= HEAVY_RAIN_MM;
    notices.push({
      id: 'rain',
      level: heavy ? 'high' : 'medium',
      title: `${dayName(rainy.date, today)} ${heavy ? 'kuvvetli yağış' : 'yağış'}: ${rainy.precipitationSum.toLocaleString('tr-TR')} mm`,
      detail: 'İlaçlama ve gübrelemeyi yağış sonrasına bırakın, sulama yapmadan önce toprağı kontrol edin.',
    });
  }

  const hot = days.find((day) => day.maxTemp >= HEAT_C);
  if (hot) {
    notices.push({
      id: 'heat',
      level: 'medium',
      title: `${dayName(hot.date, today)} sıcak: ${formatDegree(hot.maxTemp)}`,
      detail: 'Sulamayı ve ilaçlamayı öğle sıcağında değil, sabah erken ya da akşam yapın.',
    });
  }

  if (notices.length === 0) {
    notices.push({
      id: 'calm',
      level: 'low',
      title: 'Hava tarla işine uygun',
      detail: 'Önümüzdeki günlerde don, belirgin yağış veya aşırı sıcak görünmüyor.',
    });
  }

  const order = { high: 0, medium: 1, low: 2 };
  return notices.sort((a, b) => order[a.level] - order[b.level]);
}

/** Ekim tarihine göre şu anki ya da sıradaki bakım işini bulur. */
export function getFieldTask(crop: Crop, sowingDate: string, now: Date): FieldTask {
  const today = toLocalIsoDate(now);
  // Ekim yapıldığı için hava ötelemesi uygulanmaz.
  const all = generateCropCareSchedule(crop, sowingDate, null, false).stages;
  // Takvim yalnızca gün sayar, kış duraklamasını bilmez; aralık-şubata düşen gübre ve çapa yanıltır.
  const stages = all.filter(
    (stage) =>
      !(['fertilization', 'hoeing'].includes(stage.id) && /-(12|01|02)-/.test(stage.startDate))
  );
  const winterCare = stages.length < all.length;
  const current = stages.find((stage) => stage.startDate <= today && today <= stage.endDate);
  if (current) return { state: 'now', stage: current, daysLeft: 0, winterCare };
  const next = stages.find((stage) => stage.startDate > today);
  if (next) {
    return { state: 'next', stage: next, daysLeft: daysBetween(today, next.startDate), winterCare };
  }
  return { state: 'done', stage: stages[stages.length - 1], daysLeft: 0, winterCare };
}
