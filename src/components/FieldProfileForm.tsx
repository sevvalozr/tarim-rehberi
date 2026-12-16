import React, { useEffect, useState } from 'react';
import { MapPin, Droplets, Ruler, FlaskConical, Save, RotateCcw } from 'lucide-react';
import { SOIL_TYPES, WATER_SOURCES, type FieldProfile } from '@/types/field';
import type { Crop } from '@/types/crop';
import { validateFieldProfile } from '@/utils/validation';
import { StatusAlert } from './StatusAlert';

interface FieldProfileFormProps {
  initialProfile: FieldProfile;
  crops: Pick<Crop, 'id' | 'name'>[];
  onSave: (profile: FieldProfile) => void;
}

interface FormState {
  city: string;
  district: string;
  latitude: string;
  longitude: string;
  areaDecares: string;
  soilType: FieldProfile['soilType'];
  soilPh: string;
  waterSource: FieldProfile['waterSource'];
  previousCropId: string;
}

function toFormState(profile: FieldProfile): FormState {
  return {
    city: profile.city,
    district: profile.district,
    latitude: profile.latitude !== undefined ? String(profile.latitude) : '',
    longitude: profile.longitude !== undefined ? String(profile.longitude) : '',
    areaDecares: String(profile.areaDecares),
    soilType: profile.soilType,
    soilPh: String(profile.soilPh),
    waterSource: profile.waterSource,
    previousCropId: profile.previousCropId ?? '',
  };
}

export const FieldProfileForm: React.FC<FieldProfileFormProps> = ({
  initialProfile,
  crops,
  onSave,
}) => {
  const [form, setForm] = useState<FormState>(() => toFormState(initialProfile));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setForm(toFormState(initialProfile));
    setErrors({});
  }, [initialProfile]);

  const handleChange = <K extends keyof FormState>(field: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setSavedNotice(false);
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const result = validateFieldProfile(form);

    if (!result.success || !result.data) {
      setErrors(result.errors);
      setSavedNotice(false);
      return;
    }

    setErrors({});
    setSavedNotice(true);
    onSave(result.data);
  };

  const handleReset = () => {
    setForm(toFormState(initialProfile));
    setErrors({});
    setSavedNotice(false);
  };

  const inputBase =
    'mt-1.5 min-h-[44px] w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-stone-900 transition-colors dark:bg-stone-950 dark:text-stone-100';

  const fieldBorder = (name: string) =>
    errors[name]
      ? 'border-rose-500 dark:border-rose-500'
      : 'border-stone-300 dark:border-stone-700';

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-6 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900 sm:p-6"
    >
      <div>
        <h2 className="text-lg font-bold text-stone-900 dark:text-stone-50">
          Tarla Profili ve Güvenli Girdi Doğrulama
        </h2>
        <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
          Konum, toprak özellikleri ve su kaynağınızı girin. Tüm girdiler Zod şeması ile doğrulanır.
        </p>
      </div>

      {Object.keys(errors).length > 0 && (
        <StatusAlert
          variant="error"
          title="Lütfen form alanlarını kontrol edin"
          message="Hatalı veya eksik tarla bilgileri var. Kırmızı ile işaretlenen alanları düzeltin."
        />
      )}

      {savedNotice && (
        <StatusAlert
          variant="success"
          title="Tarla profili doğrulandı ve güncellendi"
          message={`${form.city} / ${form.district} için ${form.areaDecares} dekar tarla bilgileri kaydedildi.`}
          onDismiss={() => setSavedNotice(false)}
        />
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="field-city"
            className="flex items-center gap-1.5 text-sm font-medium text-stone-700 dark:text-stone-300"
          >
            <MapPin className="h-4 w-4 text-agro-600" />
            İl
          </label>
          <input
            id="field-city"
            type="text"
            value={form.city}
            onChange={(e) => handleChange('city', e.target.value)}
            placeholder="Örn: Konya"
            className={`${inputBase} ${fieldBorder('city')}`}
          />
          {errors.city && <p className="mt-1 text-xs text-rose-600">{errors.city}</p>}
        </div>

        <div>
          <label
            htmlFor="field-district"
            className="flex items-center gap-1.5 text-sm font-medium text-stone-700 dark:text-stone-300"
          >
            <MapPin className="h-4 w-4 text-agro-600" />
            İlçe
          </label>
          <input
            id="field-district"
            type="text"
            value={form.district}
            onChange={(e) => handleChange('district', e.target.value)}
            placeholder="Örn: Karapınar"
            className={`${inputBase} ${fieldBorder('district')}`}
          />
          {errors.district && <p className="mt-1 text-xs text-rose-600">{errors.district}</p>}
        </div>

        <div>
          <label
            htmlFor="field-area"
            className="flex items-center gap-1.5 text-sm font-medium text-stone-700 dark:text-stone-300"
          >
            <Ruler className="h-4 w-4 text-agro-600" />
            Arazi Alanı (Dekar)
          </label>
          <input
            id="field-area"
            type="number"
            step="0.5"
            min="0.5"
            value={form.areaDecares}
            onChange={(e) => handleChange('areaDecares', e.target.value)}
            className={`${inputBase} ${fieldBorder('areaDecares')}`}
          />
          {errors.areaDecares && (
            <p className="mt-1 text-xs text-rose-600">{errors.areaDecares}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="field-ph"
            className="flex items-center gap-1.5 text-sm font-medium text-stone-700 dark:text-stone-300"
          >
            <FlaskConical className="h-4 w-4 text-agro-600" />
            Toprak pH (3.5 - 9.5)
          </label>
          <input
            id="field-ph"
            type="number"
            step="0.1"
            min="3.5"
            max="9.5"
            value={form.soilPh}
            onChange={(e) => handleChange('soilPh', e.target.value)}
            className={`${inputBase} ${fieldBorder('soilPh')}`}
          />
          {errors.soilPh && <p className="mt-1 text-xs text-rose-600">{errors.soilPh}</p>}
        </div>

        <div>
          <label
            htmlFor="field-soil-type"
            className="block text-sm font-medium text-stone-700 dark:text-stone-300"
          >
            Toprak Tipi
          </label>
          <select
            id="field-soil-type"
            value={form.soilType}
            onChange={(e) => handleChange('soilType', e.target.value as FieldProfile['soilType'])}
            className={`${inputBase} ${fieldBorder('soilType')}`}
          >
            {SOIL_TYPES.map((soil) => (
              <option key={soil} value={soil}>
                {soil}
              </option>
            ))}
          </select>
          {errors.soilType && <p className="mt-1 text-xs text-rose-600">{errors.soilType}</p>}
        </div>

        <div>
          <label
            htmlFor="field-water-source"
            className="flex items-center gap-1.5 text-sm font-medium text-stone-700 dark:text-stone-300"
          >
            <Droplets className="h-4 w-4 text-agro-600" />
            Su Kaynağı / Sulama İmkânı
          </label>
          <select
            id="field-water-source"
            value={form.waterSource}
            onChange={(e) =>
              handleChange('waterSource', e.target.value as FieldProfile['waterSource'])
            }
            className={`${inputBase} ${fieldBorder('waterSource')}`}
          >
            {WATER_SOURCES.map((source) => (
              <option key={source} value={source}>
                {source}
              </option>
            ))}
          </select>
          {errors.waterSource && (
            <p className="mt-1 text-xs text-rose-600">{errors.waterSource}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="field-lat"
            className="block text-sm font-medium text-stone-700 dark:text-stone-300"
          >
            Enlem (Opsiyonel)
          </label>
          <input
            id="field-lat"
            type="number"
            step="0.0001"
            value={form.latitude}
            onChange={(e) => handleChange('latitude', e.target.value)}
            placeholder="37.7167"
            className={`${inputBase} ${fieldBorder('latitude')}`}
          />
          {errors.latitude && <p className="mt-1 text-xs text-rose-600">{errors.latitude}</p>}
        </div>

        <div>
          <label
            htmlFor="field-lon"
            className="block text-sm font-medium text-stone-700 dark:text-stone-300"
          >
            Boylam (Opsiyonel)
          </label>
          <input
            id="field-lon"
            type="number"
            step="0.0001"
            value={form.longitude}
            onChange={(e) => handleChange('longitude', e.target.value)}
            placeholder="33.5500"
            className={`${inputBase} ${fieldBorder('longitude')}`}
          />
          {errors.longitude && <p className="mt-1 text-xs text-rose-600">{errors.longitude}</p>}
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="field-prev-crop"
            className="block text-sm font-medium text-stone-700 dark:text-stone-300"
          >
            Önceki Yıl Ekilen Ürün (Opsiyonel)
          </label>
          <select
            id="field-prev-crop"
            value={form.previousCropId}
            onChange={(e) => handleChange('previousCropId', e.target.value)}
            className={`${inputBase} ${fieldBorder('previousCropId')}`}
          >
            <option value="">Seçilmedi / Nadas</option>
            {crops.map((crop) => (
              <option key={crop.id} value={crop.id}>
                {crop.name}
              </option>
            ))}
          </select>
          {errors.previousCropId && (
            <p className="mt-1 text-xs text-rose-600">{errors.previousCropId}</p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
        >
          <RotateCcw className="h-4 w-4" />
          Sıfırla
        </button>
        <button
          type="submit"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-agro-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-agro-700 active:bg-agro-800"
        >
          <Save className="h-4 w-4" />
          Tarla Profilini Kaydet
        </button>
      </div>
    </form>
  );
};
