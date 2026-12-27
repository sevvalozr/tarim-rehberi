import { z } from 'zod';
import type { CropEconomicsPreset } from '@/types/financeIrrigation';

/** Kullanıcının girdiği maliyet, verim ve fiyatlar; ürün kimliğiyle eşlenir. */
export type CustomEconomics = Record<string, CropEconomicsPreset>;

const amount = z.number().finite().min(0).max(1_000_000);

const presetSchema = z.object({
  cropId: z.string().regex(/^[a-z0-9-]{1,40}$/),
  costs: z.object({
    seedCostPerDecare: amount,
    fertilizerCostPerDecare: amount,
    pesticideCostPerDecare: amount,
    irrigationCostPerDecare: amount,
    laborCostPerDecare: amount,
  }),
  expectedYieldKgPerDecare: amount,
  marketPricePerKg: amount,
  costConfirmed: z.boolean().optional(),
});

/** Depodan veya yedekten gelen değerleri doğrular; bozuk kayıtları eler. */
export function parseCustomEconomics(input: unknown): CustomEconomics {
  if (typeof input !== 'object' || input === null) return {};
  const result: CustomEconomics = {};
  for (const value of Object.values(input).slice(0, 200)) {
    const parsed = presetSchema.safeParse(value);
    if (parsed.success) result[parsed.data.cropId] = parsed.data;
  }
  return result;
}
