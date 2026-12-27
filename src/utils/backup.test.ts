import { describe, expect, it } from 'vitest';
import type { FieldProfile } from '@/types/field';
import { parseBackup, serializeBackup } from './backup';
import { addField, createBook } from './fieldBook';
import { getCropEconomicsPreset } from './financeIrrigationEngine';

const PROFILE: FieldProfile = {
  city: 'Konya',
  district: 'Karapınar',
  areaDecares: 45,
  soilType: 'Kireçli',
  soilPh: 7.4,
  waterSource: 'Kısıtlı Su',
};

describe('yedekleme', () => {
  const data = {
    book: addField(createBook(PROFILE), PROFILE),
    economics: { nohut: { ...getCropEconomicsPreset('nohut'), marketPricePerKg: 50 } },
    isDark: true,
  };

  it('yedeklenen veriyi aynen geri okur', () => {
    expect(parseBackup(serializeBackup(data))).toEqual(data);
  });

  it('yabancı, bozuk ve boş dosyaları reddeder', () => {
    expect(() => parseBackup('{bozuk')).toThrow('yedeği değil');
    expect(() => parseBackup('null')).toThrow('yedeği değil');
    expect(() => parseBackup('{"app":"baska"}')).toThrow('yedeği değil');
    expect(() => parseBackup(serializeBackup({ ...data, book: { activeId: '', items: [] } }))).toThrow(
      'geçerli bir tarla'
    );
  });

  it('bozuk maliyetleri eler, tarlaları korur', () => {
    const text = serializeBackup({
      ...data,
      economics: { nohut: { ...data.economics.nohut, marketPricePerKg: -5 } },
    });
    expect(parseBackup(text)).toEqual({ ...data, economics: {} });
  });
});
