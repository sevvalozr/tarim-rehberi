import { z } from 'zod';

export interface FieldLocation {
  latitude: number;
  longitude: number;
  /** İlçe bulunamadıysa il merkezi döner. */
  precision: 'district' | 'province';
}

const responseSchema = z.object({
  results: z
    .array(
      z.object({
        name: z.string(),
        latitude: z.number(),
        longitude: z.number(),
        feature_code: z.string().optional(),
        admin1: z.string().optional(),
        admin2: z.string().optional(),
      })
    )
    .optional(),
});

type Place = NonNullable<z.infer<typeof responseSchema>['results']>[number];

/** Merkezinin adı ilden farklı olup il adıyla aranınca bulunamayan iller. */
const PROVINCE_CENTERS: Record<string, string> = { kocaeli: 'İzmit', sakarya: 'Adapazarı' };

const cache = new Map<string, FieldLocation>();

function normalize(value = ''): string {
  return value
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+ilcesi$/, '')
    .trim();
}

async function searchPlaces(name: string, fetchFn: typeof fetch): Promise<Place[]> {
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.searchParams.set('name', name);
  url.searchParams.set('count', '100');
  url.searchParams.set('language', 'tr');
  url.searchParams.set('format', 'json');
  url.searchParams.set('countryCode', 'TR');

  const response = await fetchFn(url.toString());
  if (!response.ok) throw new Error(`Konum servisi yanıt vermedi (HTTP ${response.status}).`);
  return responseSchema.parse(await response.json()).results ?? [];
}

/** İl/ilçe adından koordinat bulur; eşleşme yoksa null, servis hatasında istisna. */
export async function findFieldLocation(
  city: string,
  district: string,
  fetchFn: typeof fetch = (...args) => fetch(...args)
): Promise<FieldLocation | null> {
  const cityKey = normalize(city);
  const districtKey = normalize(district);
  const cacheKey = `${cityKey}|${districtKey}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  // Aynı ilde aynı adlı köyler olabilir; yalnızca ilçe merkezi ya da o ilçedeki kayıt kabul edilir.
  const districtMatches = (await searchPlaces(district, fetchFn)).filter(
    (p) => normalize(p.admin1) === cityKey && normalize(p.name) === districtKey
  );
  const districtPlace =
    districtMatches.find((p) => /^PPL(A2?|C)$/.test(p.feature_code ?? '')) ??
    districtMatches.find((p) => normalize(p.admin2) === districtKey);

  const place =
    districtPlace ??
    (await searchPlaces(PROVINCE_CENTERS[cityKey] ?? city, fetchFn)).find(
      (p) => normalize(p.admin1) === cityKey && /^PPL(A|C)$/.test(p.feature_code ?? '')
    );
  if (!place) return null;

  const location: FieldLocation = {
    latitude: Number(place.latitude.toFixed(4)),
    longitude: Number(place.longitude.toFixed(4)),
    precision: districtPlace ? 'district' : 'province',
  };
  cache.set(cacheKey, location);
  return location;
}
