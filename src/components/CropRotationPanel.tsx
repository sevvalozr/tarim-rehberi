import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  FlaskConical,
  Leaf,
  RefreshCw,
  ShieldCheck,
  Sprout,
  Users,
} from 'lucide-react';
import greenManuresData from '@/data/greenManures.json';
import type { Crop } from '@/types/crop';
import type { FieldProfile } from '@/types/field';
import type { GreenManurePlant } from '@/types/agronomy';
import {
  analyzeCompanionPlants,
  checkFamilyRotationConflict,
  generateThreeYearRotationPlan,
  recommendGreenManures,
} from '@/utils/agronomyEngine';
import { CropArt } from './CropArt';
import { FilterPill } from './FilterPill';
import { MetricCard } from './MetricCard';
import { RiskBadge } from './RiskBadge';
import { StatusAlert, type AlertVariant } from './StatusAlert';

const GREEN_MANURES = greenManuresData as unknown as GreenManurePlant[];

type Phase3SubTab = 'rotation' | 'companion' | 'green-manure';

interface CropRotationPanelProps {
  profile: FieldProfile;
  crops: Crop[];
}

function getConflictAlertVariant(riskLevel: 'low' | 'medium' | 'high'): AlertVariant {
  if (riskLevel === 'high') return 'error';
  if (riskLevel === 'medium') return 'warning';
  return 'success';
}

export const CropRotationPanel: React.FC<CropRotationPanelProps> = ({
  profile,
  crops,
}) => {
  const defaultPrevId = profile.previousCropId && crops.some((c) => c.id === profile.previousCropId)
    ? profile.previousCropId
    : crops[0]?.id ?? 'bugday';

  const [subTab, setSubTab] = useState<Phase3SubTab>('rotation');
  const [previousCropId, setPreviousCropId] = useState<string>(defaultPrevId);
  const [candidateCropId, setCandidateCropId] = useState<string>('arpa');
  const [companionCropId, setCompanionCropId] = useState<string>('domates');

  useEffect(() => {
    setPreviousCropId(defaultPrevId);
  }, [defaultPrevId]);

  const previousCrop = useMemo(
    () => crops.find((c) => c.id === previousCropId) ?? crops[0],
    [crops, previousCropId]
  );

  const candidateCrop = useMemo(
    () => crops.find((c) => c.id === candidateCropId) ?? crops[0],
    [crops, candidateCropId]
  );

  const companionMainCrop = useMemo(
    () => crops.find((c) => c.id === companionCropId) ?? crops[0],
    [crops, companionCropId]
  );

  const rotationPlan = useMemo(
    () => generateThreeYearRotationPlan(previousCrop, crops, profile),
    [previousCrop, crops, profile]
  );

  const conflictCheck = useMemo(
    () => checkFamilyRotationConflict(previousCrop, candidateCrop),
    [previousCrop, candidateCrop]
  );

  const companionAnalysis = useMemo(
    () => analyzeCompanionPlants(companionMainCrop, crops),
    [companionMainCrop, crops]
  );

  const greenManureRecommendations = useMemo(
    () => recommendGreenManures(profile, GREEN_MANURES, previousCrop),
    [profile, previousCrop]
  );

  const topGreenManure = greenManureRecommendations[0];

  return (
    <div className="space-y-6">
      <div className="module-head flex flex-wrap items-center justify-between gap-3 bg-module-rotation">
        <div>
          <h2 className="text-lg font-bold text-stone-900 dark:text-stone-50">
            Münavebe, Kardeş Bitki &amp; Yeşil Gübre Asistanı
          </h2>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            {profile.soilType} toprak (pH {profile.soilPh.toFixed(1)}) ve {profile.waterSource} için
            kural tabanlı agronomi motoru.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <FilterPill
            label="3 Yıllık Münavebe"
            active={subTab === 'rotation'}
            onClick={() => setSubTab('rotation')}
          />
          <FilterPill
            label="Kardeş Bitkiler"
            active={subTab === 'companion'}
            onClick={() => setSubTab('companion')}
          />
          <FilterPill
            label="Yeşil Gübre"
            active={subTab === 'green-manure'}
            onClick={() => setSubTab('green-manure')}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard
          title="Geçen Yıl Ürünü"
          value={previousCrop.name}
          subtitle={
            profile.previousCropId
              ? `${previousCrop.family} • ${previousCrop.nitrogenEffect}`
              : 'Profilde önceki ürün seçili değil, bu bir örnek'
          }
          icon={<RefreshCw className="h-5 w-5" />}
        />
        <MetricCard
          title="1. Yıl Önerisi"
          value={rotationPlan.steps[0]?.recommendedCrop.name ?? '-'}
          subtitle={`Uyum Skoru: %${rotationPlan.steps[0]?.compatibilityScore ?? 0}`}
          icon={<Sprout className="h-5 w-5" />}
          riskLevel="low"
          riskLabel={rotationPlan.steps[0]?.recommendedCrop.rotationGroup ?? 'Dengeli'}
        />
        <MetricCard
          title="En Uygun Yeşil Gübre"
          value={topGreenManure?.plant.name ?? '-'}
          subtitle={
            topGreenManure
              ? `+${topGreenManure.plant.nitrogenGainKgPerDecare} kg/da azot kazancı`
              : ''
          }
          icon={<Leaf className="h-5 w-5" />}
          riskLevel={topGreenManure?.riskLevel ?? 'low'}
          riskLabel={`%${topGreenManure?.score ?? 0} Uyum`}
        />
      </div>

      {subTab === 'rotation' && (
        <div className="space-y-6">
          <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label
                  htmlFor="previous-crop-select"
                  className="mb-1.5 block text-sm font-semibold text-stone-800 dark:text-stone-200"
                >
                  Geçen Yıl Ekilen Ürün
                </label>
                <select
                  id="previous-crop-select"
                  value={previousCropId}
                  onChange={(e) => setPreviousCropId(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-agro-600 focus:outline-none focus:ring-2 focus:ring-agro-600/20 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
                >
                  {crops.map((crop) => (
                    <option key={crop.id} value={crop.id}>
                      {crop.name} ({crop.family} • {crop.rotationGroup})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="candidate-crop-select"
                  className="mb-1.5 block text-sm font-semibold text-stone-800 dark:text-stone-200"
                >
                  Aynı Familya / Münavebe Risk Kontrolü
                </label>
                <select
                  id="candidate-crop-select"
                  value={candidateCropId}
                  onChange={(e) => setCandidateCropId(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-agro-600 focus:outline-none focus:ring-2 focus:ring-agro-600/20 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
                >
                  {crops.map((crop) => (
                    <option key={crop.id} value={crop.id}>
                      {crop.name} ({crop.family} • {crop.rotationGroup})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-4">
              <StatusAlert
                variant={getConflictAlertVariant(conflictCheck.riskLevel)}
                title={conflictCheck.title}
                message={conflictCheck.message}
              />
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-stone-900 dark:text-stone-50">
                  3 Yıllık Önerilen Ekim Nöbeti Planı
                </h3>
                <p className="text-xs text-stone-600 dark:text-stone-400">
                  {rotationPlan.summary}
                </p>
              </div>
              <RiskBadge level="low" label={rotationPlan.soilBalanceStatus} size="sm" />
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {rotationPlan.steps.map((step) => (
                <article
                  key={step.year}
                  className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-agro-700 dark:text-agro-400">
                        <CalendarClock className="h-4 w-4" />
                        {step.label}
                      </span>
                      <RiskBadge
                        level={
                          step.compatibilityScore >= 75
                            ? 'low'
                            : step.compatibilityScore >= 55
                              ? 'medium'
                              : 'high'
                        }
                        label={`%${step.compatibilityScore} Uyum`}
                        size="sm"
                      />
                    </div>

                    <CropArt cropId={step.recommendedCrop.id} className="mt-4 h-20 w-20 rounded-2xl" />
                    <h4 className="mt-3 text-lg font-bold text-stone-900 dark:text-stone-50">
                      {step.recommendedCrop.name}
                    </h4>
                    <p className="mt-0.5 text-xs font-medium text-stone-500 dark:text-stone-400">
                      {step.recommendedCrop.rotationGroup} • {step.recommendedCrop.family} •{' '}
                      {step.recommendedCrop.nitrogenEffect}
                    </p>

                    <p className="mt-3 text-xs leading-relaxed text-stone-700 dark:text-stone-300">
                      {step.reason}
                    </p>
                    {step.fieldWarning && (
                      <p className="mt-2 rounded-lg bg-amber-100 px-3 py-2 text-xs text-amber-950 dark:bg-amber-950 dark:text-amber-50">
                        {step.fieldWarning}
                      </p>
                    )}
                    <p className="mt-2 rounded-lg bg-agro-50 px-3 py-2 text-xs text-agro-900 dark:bg-agro-950/40 dark:text-agro-200">
                      <strong>Besin Dengesi:</strong> {step.nitrogenBalance}
                    </p>
                  </div>

                  {step.alternativeCrops.length > 0 && (
                    <div className="mt-4 border-t border-stone-100 pt-3 dark:border-stone-800">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-stone-500 dark:text-stone-400">
                        Alternatifler
                      </span>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {step.alternativeCrops.map((alt) => (
                          <span
                            key={alt.id}
                            className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-medium text-stone-700 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300"
                          >
                            <ArrowRight className="h-3 w-3 text-agro-600" />
                            {alt.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
        </div>
      )}

      {subTab === 'companion' && (
        <div className="space-y-6">
          <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900">
            <label
              htmlFor="companion-crop-select"
              className="mb-1.5 block text-sm font-semibold text-stone-800 dark:text-stone-200"
            >
              Ana Bitki Seçimi
            </label>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <select
                id="companion-crop-select"
                value={companionCropId}
                onChange={(e) => setCompanionCropId(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-agro-600 focus:outline-none focus:ring-2 focus:ring-agro-600/20 sm:max-w-md dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
              >
                {crops.map((crop) => (
                  <option key={crop.id} value={crop.id}>
                    {crop.name} ({crop.family} • {crop.sowingSeason})
                  </option>
                ))}
              </select>
              <p className="text-xs text-stone-600 dark:text-stone-400">
                {companionAnalysis.summary}
              </p>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <section className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5 dark:border-emerald-900/60 dark:bg-emerald-950/20">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
                  <h3 className="text-base font-bold text-emerald-950 dark:text-emerald-100">
                    İyi Komşular (Verim &amp; Koruma)
                  </h3>
                </div>
                <RiskBadge
                  level="low"
                  label={`${companionAnalysis.goodCompanions.length} Tür`}
                  size="sm"
                />
              </div>

              <ul className="mt-4 space-y-3">
                {companionAnalysis.goodCompanions.map((item) => (
                  <li
                    key={item.name}
                    className="rounded-xl border border-emerald-200/80 bg-white p-3.5 shadow-sm dark:border-emerald-900/50 dark:bg-stone-900"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-stone-900 dark:text-stone-100">
                        {item.name}
                      </span>
                      {item.matchedCrop && (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                          {item.matchedCrop.nitrogenEffect}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
                      {item.benefitOrRisk}
                    </p>
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-2xl border border-rose-200 bg-rose-50/50 p-5 dark:border-rose-900/60 dark:bg-rose-950/20">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-rose-700 dark:text-rose-400" />
                  <h3 className="text-base font-bold text-rose-950 dark:text-rose-100">
                    Uzak Tutulması Gerekenler
                  </h3>
                </div>
                <RiskBadge
                  level="high"
                  label={`${companionAnalysis.avoidCompanions.length} Tür`}
                  size="sm"
                />
              </div>

              <ul className="mt-4 space-y-3">
                {companionAnalysis.avoidCompanions.map((item) => (
                  <li
                    key={item.name}
                    className="rounded-xl border border-rose-200/80 bg-white p-3.5 shadow-sm dark:border-rose-900/50 dark:bg-stone-900"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-stone-900 dark:text-stone-100">
                        {item.name}
                      </span>
                      {item.matchedCrop && (
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-medium text-rose-800 dark:bg-rose-900/60 dark:text-rose-300">
                          {item.matchedCrop.family}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
                      {item.benefitOrRisk}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      )}

      {subTab === 'green-manure' && (
        <div className="space-y-5">
          <StatusAlert
            variant="info"
            title={`${previousCrop.name} Hasadı Sonrası Toprak İyileştirme`}
            message={`${previousCrop.greenManureAfter} Aşağıdaki örtü bitkileri ${profile.soilType} toprak (pH ${profile.soilPh.toFixed(1)}) ve ${profile.waterSource} koşullarına göre sıralanmıştır.`}
          />

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {greenManureRecommendations.map(({ plant, score, riskLevel, matchReasons }) => (
              <article
                key={plant.id}
                className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wide text-agro-700 dark:text-agro-400">
                      {plant.category}
                    </span>
                    <h3 className="mt-1 text-base font-bold text-stone-900 dark:text-stone-50">
                      {plant.name}
                    </h3>
                  </div>
                  <RiskBadge level={riskLevel} label={`%${score} Uyum`} size="sm" />
                </div>

                <dl className="mt-3 grid grid-cols-2 gap-2 text-xs text-stone-600 dark:text-stone-400">
                  <div className="flex items-center gap-1.5">
                    <FlaskConical className="h-4 w-4 text-agro-600" />
                    <span>Azot Kazancı: +{plant.nitrogenGainKgPerDecare} kg/da</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Users className="h-4 w-4 text-agro-600" />
                    <span>Gömme: ~{plant.incorporationDays} gün</span>
                  </div>
                  <div className="col-span-2">
                    <span>
                      <strong>Ekim Zamanı:</strong> {plant.sowingWindow}
                    </span>
                  </div>
                </dl>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {matchReasons.map((reason) => (
                    <span
                      key={reason}
                      className="rounded-full bg-agro-50 px-2.5 py-1 text-[11px] font-medium text-agro-800 dark:bg-agro-950/50 dark:text-agro-300"
                    >
                      {reason}
                    </span>
                  ))}
                </div>

                <ul className="mt-3 list-disc space-y-1 pl-4 text-xs text-stone-600 dark:text-stone-400">
                  {plant.benefits.map((benefit) => (
                    <li key={benefit}>{benefit}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
