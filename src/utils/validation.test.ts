import { describe, expect, it } from 'vitest';
import cropsData from '@/data/crops.json';
import { sanitizeText, validateFieldProfile } from './validation';

describe('sanitizeText', () => {
  it('HTML etiketlerini ve fazla boşlukları temizler', () => {
    expect(sanitizeText('  <script>alert(1)</script> Konya   Merkez  ')).toBe(
      'alert(1) Konya Merkez'
    );
  });
});

describe('validateFieldProfile', () => {
  it('geçerli tarla profilini başarıyla doğrular', () => {
    const result = validateFieldProfile({
      city: 'Konya',
      district: 'Karapınar',
      latitude: 37.7167,
      longitude: 33.55,
      areaDecares: 45,
      soilType: 'Kireçli',
      soilPh: 7.4,
      waterSource: 'Kısıtlı Su',
      previousCropId: 'bugday',
    });

    expect(result.success).toBe(true);
    expect(result.data?.city).toBe('Konya');
    expect(result.errors).toEqual({});
  });

  it('sınır dışı pH ve negatif dekar değerlerini reddeder', () => {
    const result = validateFieldProfile({
      city: 'A',
      district: 'Karapınar',
      areaDecares: -15,
      soilType: 'Kireçli',
      soilPh: 11,
      waterSource: 'Kısıtlı Su',
    });

    expect(result.success).toBe(false);
    expect(result.errors.city).toBeDefined();
    expect(result.errors.areaDecares).toBeDefined();
    expect(result.errors.soilPh).toBeDefined();
  });

  it('Türkiye koordinat sınırları ve alt/üst pH limitlerini denetler', () => {
    const outOfBounds = validateFieldProfile({
      city: 'Konya',
      district: 'Karapınar',
      latitude: 30.0,
      longitude: 50.0,
      areaDecares: 0.4,
      soilType: 'Kireçli',
      soilPh: 3.4,
      waterSource: 'Kısıtlı Su',
    });

    expect(outOfBounds.success).toBe(false);
    expect(outOfBounds.errors.latitude).toBeDefined();
    expect(outOfBounds.errors.longitude).toBeDefined();
    expect(outOfBounds.errors.areaDecares).toBeDefined();
    expect(outOfBounds.errors.soilPh).toBeDefined();

    const validBoundary = validateFieldProfile({
      city: 'Konya',
      district: 'Karapınar',
      latitude: 35.5,
      longitude: 45.0,
      areaDecares: 0.5,
      soilType: 'Tınlı',
      soilPh: 3.5,
      waterSource: 'Damla Sulama',
    });

    expect(validBoundary.success).toBe(true);
  });
});

describe('crops.json veri bütünlüğü', () => {
  it('tüm ürünlerde zorunlu sıcaklık, pH ve münavebe alanları bulunur', () => {
    expect(cropsData.length).toBeGreaterThanOrEqual(10);

    for (const crop of cropsData) {
      expect(crop.id).toBeTruthy();
      expect(crop.rotationGroup).toBeTruthy();
      expect(crop.minTemp).toBeLessThan(crop.maxTemp);
      expect(crop.phRange[0]).toBeLessThan(crop.phRange[1]);
      expect(crop.waterNeedM3PerDecare).toBeGreaterThan(0);
    }
  });
});
