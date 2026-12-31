import type { Crop, NitrogenEffect, RotationGroup } from '@/types/crop';
import type { FieldProfile, WaterSource } from '@/types/field';
import { getCropPeriod } from './cropPeriods';
import { isGrowable, isSuitableForField } from './suitability';
import {
  ROTATION_GROUP_ORDER,
  type AgronomyRiskLevel,
  type CompanionAnalysis,
  type CompanionItem,
  type FamilyConflictCheck,
  type GreenManurePlant,
  type GreenManureRecommendation,
  type RotationPlan,
  type RotationYearStep,
} from '@/types/agronomy';

/** Tarla uyumu, azot, grup ve çeşitlilik puanlarının ulaşabileceği en yüksek toplam (65 + 28 + 20 + 22) */
const MAX_ROTATION_SCORE = 135;

function normalizeTurkish(text: string): string {
  return text
    .toLocaleLowerCase('tr-TR')
    .replace(/\(.*?\)/g, '')
    .trim();
}

function isWaterConstrained(waterSource: WaterSource): boolean {
  return waterSource === 'Kısıtlı Su' || waterSource === 'Yağmura Dayalı (Kuru)';
}

export function scoreCropForField(crop: Crop, profile: FieldProfile): number {
  let score = 0;

  if (crop.soilTypes.includes(profile.soilType)) {
    score += 35;
  } else {
    score += 10;
  }

  const [minPh, maxPh] = crop.phRange;
  if (profile.soilPh >= minPh && profile.soilPh <= maxPh) {
    score += 35;
  } else if (profile.soilPh >= minPh - 0.5 && profile.soilPh <= maxPh + 0.5) {
    score += 15;
  }

  if (isWaterConstrained(profile.waterSource)) {
    if (crop.waterFootprint === 'Düşük') {
      score += 30;
    } else if (crop.waterFootprint === 'Orta') {
      score += 18;
    } else {
      score += 4;
    }
  } else if (profile.waterSource === 'Damla Sulama') {
    score += crop.waterFootprint === 'Yüksek' ? 22 : 28;
  } else {
    score += 26;
  }

  return Math.min(100, Math.max(0, score));
}

export function checkFamilyRotationConflict(
  previousCrop: Crop,
  candidateCrop: Crop
): FamilyConflictCheck {
  const sameCrop = previousCrop.id === candidateCrop.id;
  const sameFamily = previousCrop.family === candidateCrop.family;
  const sameRotationGroup = previousCrop.rotationGroup === candidateCrop.rotationGroup;

  if (sameCrop) {
    return {
      hasConflict: true,
      riskLevel: 'high',
      sameCrop: true,
      sameFamily: true,
      sameRotationGroup: true,
      title: 'Monokültür Riski (Aynı Ürün)',
      message: `${previousCrop.name} sonrası tekrar ${candidateCrop.name} ekimi toprak yorgunluğuna, kök hastalıklarına ve verim düşüşüne yol açar.`,
    };
  }

  if (sameFamily) {
    return {
      hasConflict: true,
      riskLevel: 'high',
      sameCrop: false,
      sameFamily: true,
      sameRotationGroup,
      title: `Aynı Familya Uyarısı (${candidateCrop.family})`,
      message: `${previousCrop.name} ve ${candidateCrop.name} aynı botanik familyadan (${candidateCrop.family}) olduğu için art arda ekilmemelidir; ortak zararlı ve hastalık döngüsü kırılmaz.`,
    };
  }

  if (sameRotationGroup) {
    return {
      hasConflict: true,
      riskLevel: 'medium',
      sameCrop: false,
      sameFamily: false,
      sameRotationGroup: true,
      title: `Aynı Münavebe Grubu (${candidateCrop.rotationGroup})`,
      message: `${previousCrop.name} ile ${candidateCrop.name} aynı münavebe grubunda (${candidateCrop.rotationGroup}) yer alır. Farklı gruptan bir ürün seçilmesi toprak dengesi için daha uygundur.`,
    };
  }

  if (
    previousCrop.nitrogenEffect === 'Yüksek Tüketici' &&
    candidateCrop.nitrogenEffect === 'Yüksek Tüketici'
  ) {
    return {
      hasConflict: false,
      riskLevel: 'medium',
      sameCrop: false,
      sameFamily: false,
      sameRotationGroup: false,
      title: 'Art Arda Yüksek Azot Tüketimi',
      message: `${previousCrop.name} ve ${candidateCrop.name} farklı familyadadır ancak her ikisi de yüksek azot tüketir. Öncesinde baklagil veya yeşil gübre önerilir.`,
    };
  }

  return {
    hasConflict: false,
    riskLevel: 'low',
    sameCrop: false,
    sameFamily: false,
    sameRotationGroup: false,
    title: 'Münavebeye Uygun Geçiş',
    message: `${previousCrop.name} (${previousCrop.family}) sonrası ${candidateCrop.name} (${candidateCrop.family}) ekimi hastalık döngüsünü kırar ve besin dengesini korur.`,
  };
}

function getNitrogenTransitionBonus(
  prevEffect: NitrogenEffect,
  nextEffect: NitrogenEffect
): number {
  if (prevEffect === 'Yüksek Tüketici') {
    if (nextEffect === 'Azot Bağlayıcı') return 28;
    if (nextEffect === 'Orta Tüketici') return 10;
    return -15;
  }
  if (prevEffect === 'Orta Tüketici') {
    if (nextEffect === 'Azot Bağlayıcı') return 22;
    if (nextEffect === 'Orta Tüketici') return 6;
    return 0;
  }
  // Önceki bitki azot bağlayıcıysa azot tüketen/orta ürünlerle değerlendirmek verimli olur
  if (nextEffect === 'Yüksek Tüketici') return 20;
  if (nextEffect === 'Orta Tüketici') return 18;
  return -10;
}

function describeNitrogenBalance(prev: Crop, next: Crop): string {
  if (next.nitrogenEffect === 'Azot Bağlayıcı') {
    return 'Toprağa doğal azot kazandırır ve sonraki sezon gübre ihtiyacını azaltır.';
  }
  if (prev.nitrogenEffect === 'Azot Bağlayıcı') {
    return `${prev.name} tarafından bağlanan azotu yüksek verime dönüştürür.`;
  }
  if (next.nitrogenEffect === 'Orta Tüketici') {
    return 'Dengeli besin tüketimi ile toprak yapısını yormadan üretim sağlar.';
  }
  return 'Yüksek besin ihtiyacı nedeniyle organik veya yeşil gübre desteği önerilir.';
}

function buildStepReason(prev: Crop, next: Crop, groupOrder: RotationGroup[]): string {
  const groupRank = groupOrder.indexOf(next.rotationGroup);
  const rotationNote =
    groupRank === 0
      ? `${prev.rotationGroup} sonrası en ideal münavebe grubu (${next.rotationGroup}).`
      : `${prev.family} familyasından farklı (${next.family}) olduğu için hastalık döngüsünü kırar.`;

  if (next.nitrogenEffect === 'Azot Bağlayıcı') {
    return `${rotationNote} Kök yumrucuklarıyla toprağı azotça zenginleştirir.`;
  }
  if (prev.nitrogenEffect === 'Azot Bağlayıcı') {
    return `${rotationNote} Önceki baklagilin bıraktığı azottan doğrudan faydalanır.`;
  }
  return rotationNote;
}

export function generateThreeYearRotationPlan(
  previousCrop: Crop,
  crops: Crop[],
  profile: FieldProfile
): RotationPlan {
  const usedIds = new Set<string>([previousCrop.id]);
  const usedGroups = new Set<RotationGroup>([previousCrop.rotationGroup]);
  const steps: RotationYearStep[] = [];
  let currentPrev = previousCrop;

  const yearLabels: Array<{ year: 1 | 2 | 3; label: string }> = [
    { year: 1, label: '1. Yıl (Gelecek Sezon)' },
    { year: 2, label: '2. Yıl' },
    { year: 3, label: '3. Yıl' },
  ];

  for (const { year, label } of yearLabels) {
    const preferredGroups = ROTATION_GROUP_ORDER[currentPrev.rotationGroup];

    const ranked = crops
      .filter(
        (candidate) =>
          candidate.family !== currentPrev.family &&
          candidate.id !== currentPrev.id &&
          // Yonca gibi çok yıllıklar bir yıllık adıma sığmaz.
          !getCropPeriod(candidate.id).perennial &&
          // Tahıl dışındaki ürünler üç yıl içinde aynı tarlaya dönmemeli (ör. şeker pancarı).
          (candidate.rotationGroup === 'Tahıl' || !usedIds.has(candidate.id))
      )
      .map((candidate) => {
        const fieldScore = scoreCropForField(candidate, profile);
        const nitrogenBonus = getNitrogenTransitionBonus(
          currentPrev.nitrogenEffect,
          candidate.nitrogenEffect
        );
        const groupIdx = preferredGroups.indexOf(candidate.rotationGroup);
        const groupBonus = groupIdx >= 0 ? Math.max(0, 20 - groupIdx * 4) : 0;
        const diversityBonus =
          (!usedIds.has(candidate.id) ? 14 : -18) +
          (!usedGroups.has(candidate.rotationGroup) ? 8 : -4);

        const totalScore = Math.min(
          100,
          Math.max(
            10,
            Math.round(
              ((fieldScore * 0.65 + nitrogenBonus + groupBonus + diversityBonus) / MAX_ROTATION_SCORE) * 100
            )
          )
        );

        // Önce tarlaya tam uyanlar, sonra suyu ve iklimi yetenler, en son diğerleri
        const fit = isSuitableForField(candidate, profile) ? 2 : isGrowable(candidate, profile) ? 1 : 0;
        return { candidate, totalScore, fit };
      })
      .sort((a, b) => b.fit - a.fit || b.totalScore - a.totalScore);

    const fallback = crops.find((c) => c.id !== currentPrev.id) ?? currentPrev;
    const best = ranked[0]?.candidate ?? fallback;
    const bestScore = ranked[0]?.totalScore ?? 60;
    const bestFit = ranked[0]?.fit ?? 0;
    const alternatives = ranked
      .slice(1)
      .filter((item) => item.fit > 0 && item.fit >= bestFit)
      .slice(0, 2)
      .map((item) => item.candidate);

    steps.push({
      year,
      label,
      recommendedCrop: best,
      alternativeCrops: alternatives,
      reason: buildStepReason(currentPrev, best, preferredGroups),
      nitrogenBalance: describeNitrogenBalance(currentPrev, best),
      compatibilityScore: bestScore,
      ...(bestFit < 2 && {
        fieldWarning:
          bestFit === 1
            ? 'Toprak tipi veya pH bu ürüne tam uymuyor; ekmeden önce toprak analizi yaptırın.'
            : 'Su kaynağınız veya iliniz bu ürüne tam uymuyor; ekmeden önce ziraat mühendisinize danışın.',
      }),
    });

    usedIds.add(best.id);
    usedGroups.add(best.rotationGroup);
    currentPrev = best;
  }

  const hasNitrogenFixer = steps.some(
    (step) => step.recommendedCrop.nitrogenEffect === 'Azot Bağlayıcı'
  );

  return {
    previousCrop,
    steps,
    summary: `${previousCrop.name} (${previousCrop.family}) sonrası ${profile.soilType.toLocaleLowerCase('tr-TR')} toprak ve ${profile.waterSource.toLocaleLowerCase('tr-TR')} koşullarına göre 3 yıllık dengeli ekim nöbeti planlandı.`,
    soilBalanceStatus: hasNitrogenFixer
      ? 'Azot Dengesi Korunuyor (Baklagil Destekli)'
      : 'Organik / Yeşil Gübre Takviyesi Önerilir',
  };
}

function findMatchingCropByName(name: string, crops: Crop[]): Crop | undefined {
  const target = normalizeTurkish(name);
  return crops.find((crop) => {
    const normalizedCrop = normalizeTurkish(crop.name);
    return normalizedCrop === target || normalizedCrop.includes(target) || target.includes(normalizedCrop);
  });
}

export function analyzeCompanionPlants(mainCrop: Crop, crops: Crop[]): CompanionAnalysis {
  const goodCompanions: CompanionItem[] = mainCrop.companionPlants.map((name) => {
    const matchedCrop = findMatchingCropByName(name, crops);
    let benefitOrRisk = 'Zararlı baskısını azaltır ve kök bölgesinde biyolojik çeşitliliği destekler.';

    if (matchedCrop) {
      if (matchedCrop.nitrogenEffect === 'Azot Bağlayıcı' && mainCrop.nitrogenEffect !== 'Azot Bağlayıcı') {
        benefitOrRisk = `${matchedCrop.name} toprağa azot bağlayarak ${mainCrop.name} gelişimini destekler.`;
      } else if (mainCrop.nitrogenEffect === 'Azot Bağlayıcı') {
        benefitOrRisk = `${mainCrop.name} tarafından sağlanan azottan yararlanır; gölgeleme ve yabancı ot kontrolü sağlar.`;
      } else {
        benefitOrRisk = `${matchedCrop.family} familyasından olup farklı kök derinliğiyle besin rekabetini azaltır.`;
      }
    }

    return { name, matchedCrop, benefitOrRisk };
  });

  const avoidCompanions: CompanionItem[] = mainCrop.avoidPlants.map((name) => {
    const matchedCrop = findMatchingCropByName(name, crops);
    let benefitOrRisk = 'Alelopatik (büyümeyi engelleyen) etki veya besin rekabeti nedeniyle birlikte ekilmemelidir.';

    if (matchedCrop) {
      if (matchedCrop.family === mainCrop.family) {
        benefitOrRisk = `Aynı familyadan (${matchedCrop.family}) olduğu için ortak hastalık ve zararlıları hızla yayar.`;
      } else if (
        matchedCrop.nitrogenEffect === 'Yüksek Tüketici' &&
        mainCrop.nitrogenEffect === 'Yüksek Tüketici'
      ) {
        benefitOrRisk = `Her iki bitki de yüksek su ve azot tükettiği için şiddetli rekabet oluşturur.`;
      }
    }

    return { name, matchedCrop, benefitOrRisk };
  });

  return {
    mainCrop,
    goodCompanions,
    avoidCompanions,
    summary: `${mainCrop.name} için ${goodCompanions.length} uyumlu komşu bitki ve ${avoidCompanions.length} uzak tutulması gereken tür belirlendi.`,
  };
}

export function recommendGreenManures(
  profile: FieldProfile,
  greenManures: GreenManurePlant[],
  harvestedCrop?: Crop
): GreenManureRecommendation[] {
  const constrainedWater = isWaterConstrained(profile.waterSource);

  return greenManures
    .map((plant) => {
      let score = 0;
      const matchReasons: string[] = [];

      if (plant.soilTypes.includes(profile.soilType)) {
        score += 35;
        matchReasons.push(`${profile.soilType} toprak yapısına tam uyumlu`);
      } else {
        score += 10;
      }

      const [minPh, maxPh] = plant.phRange;
      if (profile.soilPh >= minPh && profile.soilPh <= maxPh) {
        score += 30;
        matchReasons.push(`pH ${profile.soilPh.toFixed(1)} aralığına uygun`);
      } else if (profile.soilPh >= minPh - 0.4 && profile.soilPh <= maxPh + 0.4) {
        score += 14;
      }

      if (constrainedWater) {
        if (plant.waterFootprint === 'Düşük') {
          score += 20;
          matchReasons.push('Kısıtlı su / kuru tarım koşullarına dayanıklı');
        } else {
          score += 6;
        }
      } else {
        score += 18;
      }

      if (harvestedCrop) {
        if (plant.recommendedAfterEffects.includes(harvestedCrop.nitrogenEffect)) {
          score += 10;
        }
        if (harvestedCrop.nitrogenEffect === 'Yüksek Tüketici' && plant.nitrogenGainKgPerDecare >= 10) {
          score += 10;
          matchReasons.push(
            `${harvestedCrop.name} sonrası azot açığını kapatır (~${plant.nitrogenGainKgPerDecare} kg/da)`
          );
        }
        const normalizedAfter = normalizeTurkish(harvestedCrop.greenManureAfter);
        const plantKeywords = normalizeTurkish(plant.name).split(/\s+/);
        if (plantKeywords.some((kw) => kw.length >= 3 && normalizedAfter.includes(kw))) {
          score += 15;
          matchReasons.push(`${harvestedCrop.name} hasadı sonrası öncelikli öneri`);
        }
        if (harvestedCrop.family === plant.family) {
          score -= 15;
        }
      }

      const boundedScore = Math.min(100, Math.max(0, score));
      let riskLevel: AgronomyRiskLevel = 'high';
      if (boundedScore >= 75) riskLevel = 'low';
      else if (boundedScore >= 50) riskLevel = 'medium';

      return {
        plant,
        score: boundedScore,
        riskLevel,
        matchReasons:
          matchReasons.length > 0
            ? matchReasons
            : ['Genel toprak organik maddesi artırıcı örtü bitkisi'],
      };
    })
    .sort((a, b) => b.score - a.score);
}
