import periodsData from '@/data/cropPeriods.json';

/**
 * Yıl 24 yarım aya bölünür: 0 = 1-15 Ocak, 1 = 16-31 Ocak ... 23 = 16-31 Aralık.
 * Fenoloji Atlası haritaları da yarım aylık dilimlerle yayımlanmıştır.
 */
export type HalfMonthRange = [from: number, to: number];

export interface PeriodSource {
  label: string;
  url: string;
}

interface CropPeriod {
  /** İl -> [ekim yarım ayı, hasat yarım ayı], il merkezi çevresindeki gözlem */
  observed?: Record<string, number[]>;
  /** Harita yerine metin kaynağından alınan ekim dönemi */
  sowing?: number[];
  /** Sonbaharda ekilip kışı tarlada geçirebilir */
  winter?: boolean;
  /** Çapalanmaz; yalnızca yabancı ot mücadelesi yapılır */
  weedOnly?: boolean;
  /** Gübrenin tamamı ekimde verilir */
  noTopDressing?: boolean;
  perennial?: boolean;
  /** İklimi uymayan illerde yetişmez; gözlem yapılan iller yetişebildiği illerdir */
  regional?: boolean;
  sources: PeriodSource[];
}

const CROP_PERIODS = periodsData.crops as Record<string, CropPeriod>;
const { early, normal, late } = periodsData.springCare;

const ALIASES: Record<string, string> = {
  icel: 'mersin',
  afyon: 'afyonkarahisar',
  maras: 'kahramanmaras',
  kmaras: 'kahramanmaras',
  urfa: 'sanliurfa',
  antep: 'gaziantep',
  antakya: 'hatay',
  izmit: 'kocaeli',
  adapazari: 'sakarya',
};

const normalized = new Map<string, string>();

function normalizeProvince(name: string): string {
  const known = normalized.get(name);
  if (known !== undefined) return known;
  const key = name
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[^a-z]/g, '');
  const province = ALIASES[key] ?? key;
  normalized.set(name, province);
  return province;
}

export const isIn = (provinces: string[], city: string) =>
  provinces.some((name) => normalizeProvince(name) === normalizeProvince(city));

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor((sorted.length - 1) / 2)];
}

export function getCropPeriod(cropId: string): CropPeriod {
  return CROP_PERIODS[cropId] ?? { sources: [] };
}

export interface ObservedPeriod {
  sowing: number;
  harvest: number;
  /** false ise ilde gözlem yoktur, gözlem yapılan illerin ortancası kullanılmıştır */
  local: boolean;
}

export function getObservedPeriod(cropId: string, city = ''): ObservedPeriod | null {
  const observed = getCropPeriod(cropId).observed;
  if (!observed) return null;
  const key = normalizeProvince(city);
  const match = Object.entries(observed).find(([name]) => normalizeProvince(name) === key);
  if (match) return { sowing: match[1][0], harvest: match[1][1], local: true };
  const all = Object.values(observed);
  return {
    sowing: median(all.map(([sowing]) => sowing)),
    harvest: median(all.map(([, harvest]) => harvest)),
    local: false,
  };
}

/** Pamuk gibi sıcak iklim ürünlerini, yetişmediği illerde elemek için kullanılır. */
export function growsInProvince(cropId: string, city: string): boolean {
  const { regional, observed } = getCropPeriod(cropId);
  if (!regional || !observed) return true;
  // Tanınmayan bir yer adında eleme yapılmaz.
  const known = isIn(Object.keys(CROP_PERIODS.bugday.observed ?? {}), city);
  return !known || isIn(Object.keys(observed), city);
}

/** Kışlık ekimin ilkbahar gübresi ve ot mücadelesi, ilin iklimine göre erkene ya da geçe kayar. */
export function getSpringCare(city = '') {
  if (isIn(early.provinces, city)) return early;
  return isIn(late.provinces, city) ? late : normal;
}

const toIso = (year: number, month: number, day: number) =>
  new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10);

const halfMonthStart = (year: number, half: number) =>
  toIso(year, Math.floor(half / 2), half % 2 === 0 ? 1 : 16);

const halfMonthEnd = (year: number, half: number) =>
  half % 2 === 0 ? toIso(year, Math.floor(half / 2), 15) : toIso(year, Math.floor(half / 2) + 1, 0);

/** Yarım ay aralığının, verilen günden sonra başlayan ilk tekrarı */
export function nextPeriod([from, to]: readonly number[], notBefore: string) {
  let year = Number(notBefore.slice(0, 4));
  if (halfMonthStart(year, from) < notBefore) year += 1;
  return { startDate: halfMonthStart(year, from), endDate: halfMonthEnd(year, to) };
}

/** Verilen günden sonra bitmeyen ilk dönem; dönem başlamışsa kalan kısmı döner. */
export function remainingPeriod([from, to]: readonly number[], notBefore: string) {
  let year = Number(notBefore.slice(0, 4));
  if (halfMonthEnd(year, to) <= notBefore) year += 1;
  const startDate = halfMonthStart(year, from);
  return {
    startDate: startDate < notBefore ? notBefore : startDate,
    endDate: halfMonthEnd(year, to),
  };
}

export function toHalfMonth(iso: string): number {
  const [, month, day] = iso.split('-').map(Number);
  return (month - 1) * 2 + (day > 15 ? 1 : 0);
}

/** Tarih aralığın kaç yarım ay dışında: içindeyse 0, erkense eksi, geçse artı */
export function halfMonthsOutside(half: number, [from, to]: readonly number[]): number {
  if (half >= from && half <= to) return 0;
  const before = (from - half + 24) % 24;
  const after = (half - to + 24) % 24;
  return before <= after ? -before : after;
}

const MONTHS = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
];

const WEEKDAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

/** "31 Aralık" ve "Perşembe" */
export function describeDay(iso: string): { date: string; weekday: string } {
  const [year, month, day] = iso.split('-').map(Number);
  return {
    date: `${day} ${MONTHS[month - 1]}`,
    weekday: WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()],
  };
}

/** "1–15 Temmuz 2027", "1 Mart – 15 Nisan 2027" */
export function formatDateRange(startIso: string, endIso: string): string {
  const read = (iso: string) => {
    const [year, month, day] = iso.split('-').map(Number);
    return {
      year,
      day,
      month: MONTHS[month - 1],
    };
  };
  const a = read(startIso);
  const b = read(endIso);
  if (a.year !== b.year) return `${a.day} ${a.month} ${a.year} – ${b.day} ${b.month} ${b.year}`;
  if (a.month !== b.month) return `${a.day} ${a.month} – ${b.day} ${b.month} ${b.year}`;
  return a.day === b.day
    ? `${a.day} ${a.month} ${a.year}`
    : `${a.day}–${b.day} ${a.month} ${a.year}`;
}
