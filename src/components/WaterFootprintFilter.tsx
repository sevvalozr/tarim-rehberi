import React, { useEffect, useMemo, useState } from 'react';
import { Droplets, ShieldCheck, Sprout, Thermometer, Waves } from 'lucide-react';
import type { Crop, DroughtToleranceLevel, WaterFootprintLevel } from '@/types/crop';
import type { WaterSource } from '@/types/field';
import {
  evaluateCropClimateCompatibility,
  type WeatherForecastData,
} from '@/services/weatherService';
import { EmptyState } from './EmptyState';
import { FilterPill } from './FilterPill';
import { RiskBadge, type RiskLevel } from './RiskBadge';

export type IrrigationMode = 'Tümü' | 'Kısıtlı Su' | 'Kuru Tarım' | 'Damla Sulama';

const IRRIGATION_MODES: IrrigationMode[] = [
  'Tümü',
  'Kısıtlı Su',
  'Kuru Tarım',
  'Damla Sulama',
];

interface WaterFootprintFilterProps {
  crops: Crop[];
  defaultWaterSource?: WaterSource;
  weather?: WeatherForecastData | null;
}

export function mapWaterSourceToIrrigationMode(waterSource?: WaterSource): IrrigationMode {
  if (waterSource === 'Kısıtlı Su') return 'Kısıtlı Su';
  if (waterSource === 'Yağmura Dayalı (Kuru)') return 'Kuru Tarım';
  if (waterSource === 'Damla Sulama') return 'Damla Sulama';
  return 'Tümü';
}

export function filterCropsByIrrigationMode(crops: Crop[], mode: IrrigationMode): Crop[] {
  if (mode === 'Tümü') return crops;

  if (mode === 'Kuru Tarım') {
    return crops.filter(
      (crop) =>
        crop.waterFootprint === 'Düşük' &&
        (crop.droughtTolerance === 'Yüksek' || crop.droughtTolerance === 'Orta-Yüksek')
    );
  }

  if (mode === 'Kısıtlı Su') {
    return crops.filter(
      (crop) =>
        crop.waterFootprint !== 'Yüksek' &&
        crop.droughtTolerance !== 'Düşük'
    );
  }

  // Damla Sulama: düşük ve orta su tüketenler ile kontrollü sulamaya uygun ürünler
  return crops.filter((crop) => crop.waterNeedM3PerDecare <= 550);
}

function getWaterRiskLevel(level: WaterFootprintLevel): RiskLevel {
  if (level === 'Düşük') return 'low';
  if (level === 'Orta') return 'medium';
  return 'high';
}

function getDroughtRiskLevel(tolerance: DroughtToleranceLevel): RiskLevel {
  if (tolerance === 'Yüksek' || tolerance === 'Orta-Yüksek') return 'low';
  if (tolerance === 'Orta') return 'medium';
  return 'high';
}

/**
 * Dekar başına su ihtiyacını (m³/da) ve ürün bazlı yaklaşık ton başına su ayak izini (m³/ton) hesaplar.
 */
function estimateM3PerTon(waterNeedM3PerDecare: number): number {
  // Ortalama 0.45 ton/dekar verim varsayımıyla karar destek amaçlı yaklaşık m³/ton göstergesi
  return Math.round(waterNeedM3PerDecare / 0.45);
}

export const WaterFootprintFilter: React.FC<WaterFootprintFilterProps> = ({
  crops,
  defaultWaterSource,
  weather,
}) => {
  const [selectedMode, setSelectedMode] = useState<IrrigationMode>(() =>
    mapWaterSourceToIrrigationMode(defaultWaterSource)
  );

  useEffect(() => {
    setSelectedMode(mapWaterSourceToIrrigationMode(defaultWaterSource));
  }, [defaultWaterSource]);

  const countsByMode = useMemo(() => {
    return {
      Tümü: crops.length,
      'Kısıtlı Su': filterCropsByIrrigationMode(crops, 'Kısıtlı Su').length,
      'Kuru Tarım': filterCropsByIrrigationMode(crops, 'Kuru Tarım').length,
      'Damla Sulama': filterCropsByIrrigationMode(crops, 'Damla Sulama').length,
    };
  }, [crops]);

  const filteredCrops = useMemo(
    () =>
      filterCropsByIrrigationMode(crops, selectedMode).sort(
        (a, b) => a.waterNeedM3PerDecare - b.waterNeedM3PerDecare
      ),
    [crops, selectedMode]
  );

  return (
    <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2 text-agro-700 dark:text-agro-400">
            <Waves className="h-5 w-5" />
            <h3 className="text-base font-bold text-stone-900 dark:text-stone-50">
              Su Ayak İzi & Kuraklık Dayanıklılığı Filtresi
            </h3>
          </div>
          <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
            Sulama imkanınıza göre ürünleri anlık filtreleyin; dekar ve ton başına su tüketimini karşılaştırın.
          </p>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Sulama modu filtresi">
          {IRRIGATION_MODES.map((mode) => (
            <FilterPill
              key={mode}
              label={mode}
              active={selectedMode === mode}
              count={countsByMode[mode]}
              onClick={() => setSelectedMode(mode)}
            />
          ))}
        </div>
      </div>

      {filteredCrops.length === 0 ? (
        <EmptyState
          icon={<Sprout className="h-7 w-7" />}
          title="Seçili sulama moduna uygun ürün bulunamadı"
          description="Tüm ürünleri görüntülemek için filtreyi sıfırlayabilirsiniz."
          actionLabel="Tüm Ürünleri Göster"
          onAction={() => setSelectedMode('Tümü')}
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filteredCrops.map((crop) => {
            const climateFit = weather
              ? evaluateCropClimateCompatibility(crop, weather)
              : null;
            const m3PerTon = estimateM3PerTon(crop.waterNeedM3PerDecare);

            return (
              <article
                key={crop.id}
                className="flex flex-col justify-between rounded-xl border border-stone-200 bg-stone-50/60 p-4 transition-colors hover:border-agro-400 dark:border-stone-800 dark:bg-stone-950/50"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-agro-700 dark:text-agro-400">
                        {crop.rotationGroup}
                      </span>
                      <h4 className="text-sm font-bold text-stone-900 dark:text-stone-50">
                        {crop.name}
                      </h4>
                    </div>
                    <RiskBadge
                      level={getWaterRiskLevel(crop.waterFootprint)}
                      label={`${crop.waterFootprint} Su`}
                      size="sm"
                    />
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-stone-600 dark:text-stone-400">
                    <div className="flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-2 dark:bg-stone-900">
                      <Droplets className="h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
                      <div>
                        <p className="font-semibold text-stone-800 dark:text-stone-200">
                          {m3PerTon} m³/ton
                        </p>
                        <p className="text-[11px] opacity-80">
                          ({crop.waterNeedM3PerDecare} m³/da)
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-2 dark:bg-stone-900">
                      <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <div>
                        <p className="font-semibold text-stone-800 dark:text-stone-200">
                          {crop.droughtTolerance}
                        </p>
                        <p className="text-[11px] opacity-80">Kuraklık Dayanımı</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-stone-200/80 pt-2.5 text-xs dark:border-stone-800">
                  <div className="flex items-center gap-1 text-stone-600 dark:text-stone-400">
                    <Thermometer className="h-3.5 w-3.5 text-agro-600" />
                    <span>
                      Min {crop.minTemp}°C / Max {crop.maxTemp}°C
                    </span>
                  </div>

                  {climateFit ? (
                    <RiskBadge
                      level={climateFit.riskLevel}
                      label={climateFit.frostSafe && climateFit.heatSafe ? 'İklime Uygun' : 'İklim Uyarısı'}
                      size="sm"
                    />
                  ) : (
                    <RiskBadge
                      level={getDroughtRiskLevel(crop.droughtTolerance)}
                      label={crop.sowingSeason.split(' ')[0]}
                      size="sm"
                    />
                  )}
                </div>

                {climateFit && (!climateFit.frostSafe || !climateFit.heatSafe) && (
                  <p className="mt-2 text-xs text-rose-700 dark:text-rose-300">
                    {climateFit.note}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
