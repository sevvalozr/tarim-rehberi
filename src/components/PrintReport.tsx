import React, { useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import greenManuresData from '@/data/greenManures.json';
import type { GreenManurePlant } from '@/types/agronomy';
import type { Crop } from '@/types/crop';
import type { FieldProfile } from '@/types/field';
import { generateThreeYearRotationPlan, recommendGreenManures } from '@/utils/agronomyEngine';
import { CROP_ECONOMICS_NOTE, compareCropsProfitability, needsCostInput } from '@/utils/financeIrrigationEngine';
import type { CustomEconomics } from '@/utils/customEconomics';
import { buildDecisionReport } from '@/utils/report';

interface PrintReportProps {
  fieldName: string;
  profile: FieldProfile;
  crops: Crop[];
  customEconomics: CustomEconomics;
  onDone: () => void;
}

const GREEN_MANURES = greenManuresData as unknown as GreenManurePlant[];
const formatNumber = (value: number) => Math.round(value).toLocaleString('tr-TR');

/** Yalnızca baskıda görünen rapor; kullanıcı yazdırma penceresinden PDF olarak kaydedebilir. */
export const PrintReport: React.FC<PrintReportProps> = ({
  fieldName,
  profile,
  crops,
  customEconomics,
  onDone,
}) => {
  const report = useMemo(() => buildDecisionReport(profile, crops), [profile, crops]);
  const previousCrop = crops.find((crop) => crop.id === profile.previousCropId);
  const plan = useMemo(
    () => (previousCrop ? generateThreeYearRotationPlan(previousCrop, crops, profile) : null),
    [previousCrop, crops, profile]
  );
  const greenManures = useMemo(
    () => recommendGreenManures(profile, GREEN_MANURES, previousCrop).slice(0, 3),
    [profile, previousCrop]
  );
  const profits = useMemo(
    () =>
      new Map(
        compareCropsProfitability(crops, profile.areaDecares, customEconomics).map((r) => [
          r.cropId,
          r,
        ])
      ),
    [crops, profile.areaDecares, customEconomics]
  );

  // StrictMode etkileri iki kez çalıştırır; yazdırma penceresi bir kez açılmalı.
  const printed = useRef(false);

  useEffect(() => {
    window.addEventListener('afterprint', onDone);
    if (!printed.current) {
      printed.current = true;
      window.print();
    }
    return () => window.removeEventListener('afterprint', onDone);
  }, [onDone]);

  return createPortal(
    <article className="print-report" aria-label="Yazdırılabilir karar raporu">
      <h1>Tarla Karar Raporu: {fieldName}</h1>
      <p>TarımRehberi • {new Date(report.generatedAt).toLocaleDateString('tr-TR')}</p>

      <h2>Tarla Bilgileri</h2>
      <table>
        <tbody>
          <tr><th>Konum</th><td>{profile.city} / {profile.district}</td></tr>
          <tr><th>Alan</th><td>{profile.areaDecares} dekar</td></tr>
          <tr><th>Toprak</th><td>{profile.soilType}, pH {profile.soilPh}</td></tr>
          <tr><th>Su kaynağı</th><td>{profile.waterSource}</td></tr>
          <tr><th>Önceki ürün</th><td>{previousCrop?.name ?? 'Seçilmedi / Nadas'}</td></tr>
        </tbody>
      </table>

      <h2>Uygun Ürünler ({report.compatibleCropCount})</h2>
      {report.compatibleCropCount === 0 ? (
        <p>pH, toprak tipi, su kaynağı ve il iklimine birden uyan ürün bulunamadı.</p>
      ) : (
        <table>
          <thead>
            <tr><th>Ürün</th><th>Grup</th><th>Su (m³/da)</th><th>Tahmini net kâr (₺/da)</th></tr>
          </thead>
          <tbody>
            {report.compatibleCrops.map((crop) => (
              <tr key={crop.id}>
                <td>{crop.name}</td>
                <td>{crop.rotationGroup}</td>
                <td>{crop.waterNeedM3PerDecare}</td>
                <td>
                  {needsCostInput(crop.id, customEconomics)
                    ? 'Maliyet girilmedi'
                    : formatNumber(profits.get(crop.id)?.netProfitPerDecare ?? 0)}
                  {crop.id in customEconomics && ' *'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {plan && (
        <>
          <h2>3 Yıllık Ekim Nöbeti</h2>
          <table>
            <tbody>
              {plan.steps.map((step) => (
                <tr key={step.year}>
                  <th>{step.label}</th>
                  <td>{step.recommendedCrop.name}: {step.reason} {step.fieldWarning}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <h2>Yeşil Gübre Önerileri</h2>
      <ul>
        {greenManures.map(({ plant, score }) => (
          <li key={plant.id}>{plant.name} (%{score} uyum, ekim: {plant.sowingWindow})</li>
        ))}
      </ul>

      <p className="print-note">
        {report.compatibleCrops.some((crop) => crop.id in customEconomics) &&
          '* Sizin girdiğiniz maliyet, verim ve fiyatla hesaplandı. Diğer kâr değerleri: '}
        {CROP_ECONOMICS_NOTE} Bu rapor karar desteği içindir; toprak analizi ve uzman görüşünün yerini
        tutmaz.
      </p>
    </article>,
    document.body
  );
};
