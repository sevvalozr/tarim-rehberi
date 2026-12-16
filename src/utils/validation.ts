import { z } from 'zod';
import {
  SOIL_TYPES,
  WATER_SOURCES,
  type FieldProfile,
  type ValidationResult,
} from '@/types/field';

const SAFE_TEXT_PATTERN = /^[a-zA-ZçğıöşüÇĞİÖŞÜ0-9\s\-/.]+$/;

/** HTML etiketlerini ve kontrol karakterlerini temizleyerek XSS riskini önler. */
export function sanitizeText(value: string): string {
  return value
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const optionalCoordinate = (min: number, max: number, label: string) =>
  z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? undefined : Number(val)),
    z
      .number({ invalid_type_error: `${label} geçerli bir sayı olmalıdır.` })
      .min(min, `${label} en az ${min} olabilir.`)
      .max(max, `${label} en fazla ${max} olabilir.`)
      .optional()
  );

export const fieldProfileSchema = z.object({
  city: z
    .string()
    .transform(sanitizeText)
    .pipe(
      z
        .string()
        .min(2, 'İl adı en az 2 karakter olmalıdır.')
        .max(50, 'İl adı en fazla 50 karakter olabilir.')
        .regex(SAFE_TEXT_PATTERN, 'İl adı geçersiz karakter içeriyor.')
    ),
  district: z
    .string()
    .transform(sanitizeText)
    .pipe(
      z
        .string()
        .min(2, 'İlçe adı en az 2 karakter olmalıdır.')
        .max(60, 'İlçe adı en fazla 60 karakter olabilir.')
        .regex(SAFE_TEXT_PATTERN, 'İlçe adı geçersiz karakter içeriyor.')
    ),
  latitude: optionalCoordinate(35.5, 42.5, 'Enlem (Türkiye sınırı)'),
  longitude: optionalCoordinate(25.5, 45.0, 'Boylam (Türkiye sınırı)'),
  areaDecares: z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? NaN : Number(val)),
    z
      .number({ invalid_type_error: 'Tarla alanı geçerli bir sayı olmalıdır.' })
      .min(0.5, 'Tarla alanı en az 0.5 dekar olmalıdır.')
      .max(100000, 'Tarla alanı 100.000 dekardan büyük olamaz.')
      .refine((n) => Number.isFinite(n), 'Tarla alanı zorunludur.')
  ),
  soilType: z.enum(SOIL_TYPES, {
    errorMap: () => ({ message: 'Geçerli bir toprak tipi seçiniz.' }),
  }),
  soilPh: z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? NaN : Number(val)),
    z
      .number({ invalid_type_error: 'Toprak pH değeri sayı olmalıdır.' })
      .min(3.5, 'Toprak pH değeri 3.5 altında olamaz.')
      .max(9.5, 'Toprak pH değeri 9.5 üzerinde olamaz.')
      .refine((n) => Number.isFinite(n), 'Toprak pH değeri zorunludur.')
  ),
  waterSource: z.enum(WATER_SOURCES, {
    errorMap: () => ({ message: 'Geçerli bir su kaynağı seçiniz.' }),
  }),
  previousCropId: z
    .string()
    .transform(sanitizeText)
    .pipe(
      z
        .string()
        .max(40, 'Önceki ürün kodu çok uzun.')
        .regex(/^[a-z0-9-]*$/, 'Geçersiz ürün kimliği.')
    )
    .optional()
    .or(z.literal('')),
});

export function validateFieldProfile(input: unknown): ValidationResult<FieldProfile> {
  const parsed = fieldProfileSchema.safeParse(input);

  if (parsed.success) {
    return {
      success: true,
      data: {
        ...parsed.data,
        previousCropId:
          typeof parsed.data.previousCropId === 'string' &&
          parsed.data.previousCropId.length > 0
            ? parsed.data.previousCropId
            : undefined,
      },
      errors: {},
    };
  }

  const errors: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    const key = String(issue.path[0] ?? 'form');
    if (!errors[key]) {
      errors[key] = issue.message;
    }
  }

  return {
    success: false,
    errors,
  };
}
