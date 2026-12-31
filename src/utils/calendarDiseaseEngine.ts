import type { WeatherForecastData } from '@/services/weatherService';
import type {
  CareTimelineStage,
  CropCareSchedule,
  DiseaseEarlyWarning,
  HarvestBasis,
  WeatherScheduleShift,
} from '@/types/calendar';
import type { Crop } from '@/types/crop';
import {
  formatDateRange,
  getCropPeriod,
  getObservedPeriod,
  getSpringCare,
  halfMonthsOutside,
  isIn,
  nextPeriod,
  remainingPeriod,
  toHalfMonth,
} from './cropPeriods';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function addDays(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const utc = Date.UTC(year, (month || 1) - 1, (day || 1) + days);
  return new Date(utc).toISOString().slice(0, 10);
}

export function daysBetween(startIso: string, endIso: string): number {
  const [sy, sm, sd] = startIso.split('-').map(Number);
  const [ey, em, ed] = endIso.split('-').map(Number);
  const startUtc = Date.UTC(sy, (sm || 1) - 1, sd || 1);
  const endUtc = Date.UTC(ey, (em || 1) - 1, ed || 1);
  return Math.round((endUtc - startUtc) / MS_PER_DAY);
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function getAverageForecastTemp(weather: WeatherForecastData): number {
  if (weather.daily.length === 0) {
    return weather.currentTemp;
  }
  const sum = weather.daily.reduce(
    (acc, day) => acc + (day.minTemp + day.maxTemp) / 2,
    0
  );
  return Number((sum / weather.daily.length).toFixed(1));
}

/**
 * Faz 2 meteoroloji çıktısına göre beklenmeyen soğuk veya aşırı yağış
 * durumunda ekim ve ilaçlama tarihlerini otomatik öteleme önerisi üretir.
 */
export function evaluateWeatherShift(
  plannedSowingDate: string,
  crop: Crop,
  weather: WeatherForecastData | null
): WeatherScheduleShift {
  if (!weather || weather.daily.length === 0) {
    return {
      shouldShift: false,
      shiftDays: 0,
      reasonType: 'none',
      severity: 'low',
      title: 'Planlanan Tarih Uygun',
      message:
        'Meteoroloji tahmini henüz yüklenmediği için planlanan tarih esas alındı.',
      affectedActions: [],
      originalDate: plannedSowingDate,
      recommendedDate: plannedSowingDate,
      triggerDates: [],
    };
  }

  const lastForecastDate = weather.daily[weather.daily.length - 1].date;
  const past = plannedSowingDate < weather.daily[0].date;
  if (past || plannedSowingDate > lastForecastDate) {
    return {
      shouldShift: false,
      shiftDays: 0,
      reasonType: past ? 'past' : 'out-of-range',
      severity: 'low',
      title: past ? 'Ekim Tarihi Geçmişte' : 'Hava Tahmini Ekim Gününü Kapsamıyor',
      message:
        past
          ? 'Ekim yapıldığı için hava ötelemesi önerilmez. Takvim ekim gününüze göre hesaplandı.'
          : 'Tahmin yalnızca önümüzdeki 7 günü gösterir. Ekime bir hafta kala yeniden bakın.',
      affectedActions: [],
      originalDate: plannedSowingDate,
      recommendedDate: plannedSowingDate,
      triggerDates: [],
    };
  }

  // Ekimden önceki soğuk ekimi etkilemez; yağışta toprağın tava gelmesi için iki gün pay bırakılır.
  const frostDays = weather.daily.filter(
    (day) =>
      day.date >= plannedSowingDate &&
      // Buğday, arpa gibi soğuğa dayanıklı ürünlerde sınır ürünün kendi eşiğidir.
      (day.minTemp < crop.minTemp || (crop.minTemp >= 0 && day.minTemp <= 2))
  );
  const heavyRainDays = weather.daily.filter(
    (day) =>
      day.date >= addDays(plannedSowingDate, -2) &&
      (day.precipitationSum >= 15 ||
      (weather.totalPrecipitation7d >= 35 && day.precipitationSum >= 8))
  );

  const hasFrost = frostDays.length > 0;
  const hasHeavyRain = heavyRainDays.length > 0;

  if (!hasFrost && !hasHeavyRain) {
    return {
      shouldShift: false,
      shiftDays: 0,
      reasonType: 'none',
      severity: 'low',
      title: 'Hava Koşulları Ekim ve Bakım İçin Uygun',
      message: `Önümüzdeki 7 günde ${crop.name} için kritik soğuk (${crop.minTemp}°C altı) veya aşırı yağış beklenmiyor. Planlanan ${formatDateRange(plannedSowingDate, plannedSowingDate)} tarihinde işlem yapılabilir.`,
      affectedActions: [],
      originalDate: plannedSowingDate,
      recommendedDate: plannedSowingDate,
      triggerDates: [],
    };
  }

  const triggerDates = Array.from(
    new Set([...frostDays.map((d) => d.date), ...heavyRainDays.map((d) => d.date)])
  ).sort();

  const lastBadDate = triggerDates[triggerDates.length - 1];
  const shiftDays = clamp(daysBetween(plannedSowingDate, lastBadDate) + 1, 3, 7);
  const recommendedDate = addDays(plannedSowingDate, shiftDays);

  let reasonType: WeatherScheduleShift['reasonType'] = 'frost';
  if (hasFrost && hasHeavyRain) {
    reasonType = 'both';
  } else if (hasHeavyRain) {
    reasonType = 'heavy-rain';
  }

  const affectedActions: Array<'Ekim' | 'İlaçlama'> = hasHeavyRain
    ? ['Ekim', 'İlaçlama']
    : ['Ekim'];

  const reasonParts: string[] = [];
  if (hasFrost) {
    reasonParts.push(
      `minimum sıcaklığın ${weather.minTemp7d.toFixed(1)}°C'ye düşmesi (ürün eşiği: ${crop.minTemp}°C)`
    );
  }
  if (hasHeavyRain) {
    reasonParts.push(
      `7 günlük toplam ${weather.totalPrecipitation7d.toFixed(1)} mm yağış / sağanak riski`
    );
  }

  return {
    shouldShift: true,
    shiftDays,
    reasonType,
    severity: hasFrost && hasHeavyRain ? 'high' : hasFrost ? 'high' : 'medium',
    title: `Akıllı Tarih Öteleme: +${shiftDays} Gün Öneriliyor`,
    message: `Tahmin penceresinde ${reasonParts.join(' ve ')} tespit edildi. Çimlenme kaybı ve ilaç yıkanmasını önlemek için ekim/ilaçlama işinin ${shiftDays} gün ertelenip ${formatDateRange(recommendedDate, recommendedDate)} tarihine alınması önerilir.`,
    affectedActions,
    originalDate: plannedSowingDate,
    recommendedDate,
    triggerDates,
  };
}

/** Akdeniz kıyısında kanola yaklaşık bir ay erken hasat edilir. */
const EARLY_CANOLA = ['Adana', 'Antalya', 'Hatay', 'Mersin', 'Osmaniye'];

interface HarvestEstimate {
  startDate: string;
  endDate: string;
  basis: HarvestBasis;
  note: string;
}

/** Ağustos ortasından ocak sonuna kadar yapılan ekim kışı tarlada geçirir. */
function isAutumnSowing(sowingDate: string): boolean {
  const monthDay = sowingDate.slice(5);
  return monthDay >= '08-15' || monthDay <= '01-31';
}

function estimateHarvest(crop: Crop, sowingDate: string, city: string): HarvestEstimate {
  const period = getCropPeriod(crop.id);
  const observed = getObservedPeriod(crop.id, city);
  const autumn = isAutumnSowing(sowingDate);

  if (period.perennial) {
    const note =
      'İlk biçim için resmî bir tarih bulunamadı, bu tarih tahmindir. Biçim zamanı, çiçeklerin yaklaşık %10\'unun açtığı dönemdir.';
    if (autumn) {
      return { ...nextPeriod([8, 9], addDays(sowingDate, 75)), basis: 'days', note };
    }
    const startDate = addDays(sowingDate, 70);
    return { startDate, endDate: addDays(startDate, 14), basis: 'days', note };
  }

  if (crop.id === 'kanola') {
    const coastal = isIn(EARLY_CANOLA, city);
    return {
      ...nextPeriod(coastal ? [8, 9] : [10, 11], addDays(sowingDate, 75)),
      basis: 'publication',
      note: coastal
        ? 'Akdeniz\'de hasat 10 Mayıs\'tan itibaren yapılabiliyor.'
        : 'Trakya\'da hasat 10-20 Haziran civarında başlıyor. İliniz için ayrı bir gözlem bulunamadı.',
    };
  }

  if (observed) {
    const harvest = [observed.harvest, observed.harvest];
    const usable = period.winter
      ? nextPeriod(harvest, addDays(sowingDate, 75))
      : nextPeriod(harvest, sowingDate);
    // İkinci ürün gibi mevsim dışı yazlık ekimde ilin olağan hasat dönemi geçerli olmaz.
    const inSeason =
      period.winter ||
      (Math.abs(halfMonthsOutside(toHalfMonth(sowingDate), [observed.sowing, observed.sowing])) <= 2 &&
        daysBetween(sowingDate, usable.startDate) >= crop.growthDays * 0.6);
    if (inSeason) {
      const source = observed.local
        ? `${city} için Meteoroloji gözlemlerine göre olağan hasat dönemi.`
        : 'Bu ürün için ilinizde gözlem yok; gözlem yapılan illerin ortasındaki dönem gösteriliyor.';
      return {
        ...usable,
        basis: observed.local ? 'observed' : 'other-provinces',
        note:
          period.winter && !autumn
            ? `${source} Gözlemler kışlık ekime ait, yazlık ekimde hasat daha geç olabilir.`
            : source,
      };
    }
  }

  const startDate = addDays(sowingDate, crop.growthDays);
  return {
    startDate,
    endDate: addDays(startDate, 14),
    basis: 'days',
    note: `Ekimden ${crop.growthDays} gün sonrası. Gün sayısına göre tahmindir, havaya ve çeşide göre değişir.`,
  };
}

function describeSowing(crop: Crop, sowingDate: string, city: string): string | null {
  const period = getCropPeriod(crop.id);
  const observed = getObservedPeriod(crop.id, city);
  const window = period.sowing ?? (observed && [observed.sowing, observed.sowing]);
  if (!window) return null;
  // Arpa, yulaf ve mercimek ilkbaharda da ekilir.
  const month = Number(sowingDate.slice(5, 7));
  if (period.winter && /İlkbahar/.test(crop.sowingSeason) && month >= 2 && month <= 4) return null;

  const outside = halfMonthsOutside(toHalfMonth(sowingDate), window);
  // Yarım ay sapma gözlemin doğal payıdır.
  if (Math.abs(outside) <= 1) return null;
  const usual = nextPeriod(window, '2027-01-01');
  const range = formatDateRange(usual.startDate, usual.endDate).replace(/ \d{4}$/, '');
  const where = !period.sowing && observed?.local ? `${city} için ` : '';
  return `${where}${crop.name} olağan ekim dönemi: ${range}. Girdiğiniz tarih bunun ${outside < 0 ? 'öncesinde' : 'sonrasında'}.`;
}

/**
 * Seçilen ürün için ekim, çıkış, gübreleme, ot mücadelesi ve hasat dönemlerini üretir.
 * Kışlık ekimde bakım ve hasat gün sayılarak değil, ertesi yılın bilinen dönemlerinden bulunur;
 * çünkü bitki kışın gelişmeyi durdurur.
 */
export function generateCropCareSchedule(
  crop: Crop,
  plannedSowingDate: string,
  weather: WeatherForecastData | null,
  applyAutoShift = true,
  city = ''
): CropCareSchedule {
  const shift = evaluateWeatherShift(plannedSowingDate, crop, weather);
  const effectiveSowingDate =
    applyAutoShift && shift.shouldShift
      ? shift.recommendedDate
      : plannedSowingDate;

  const period = getCropPeriod(crop.id);
  const harvest = estimateHarvest(crop, effectiveSowingDate, city);
  const overwinters = Boolean(period.winter) && isAutumnSowing(effectiveSowingDate);
  const seasonDays = daysBetween(effectiveSowingDate, harvest.startDate);
  const after = (days: number, duration: number) => ({
    startDate: addDays(effectiveSowingDate, days),
    endDate: addDays(effectiveSowingDate, days + duration),
  });

  const springCare = getSpringCare(city);
  const earliestCare = addDays(effectiveSowingDate, 30);
  let topDressing = after(clamp(Math.round(seasonDays * 0.28), 21, 65), 6);
  let weeding = after(clamp(Math.round(seasonDays * 0.45), 32, 100), 7);
  if (overwinters) {
    const isCanola = crop.id === 'kanola';
    topDressing = remainingPeriod(isCanola ? [2, 5] : springCare.topDressing, earliestCare);
    // Kanolada ot mücadelesi, sonbahardaki ilk gelişme döneminde yapılır.
    weeding = isCanola ? after(21, 21) : remainingPeriod(springCare.weeding, earliestCare);
  }

  const fertilizationNote = overwinters
    ? crop.id === 'kanola'
      ? 'Azotun ikinci kısmı şubatta, üçüncü kısmı martta verilir. Miktarı toprak analizine göre belirleyin.'
      : 'Azotun kalan kısmı kardeşlenme ile sapa kalkma arasında verilir. Miktarı toprak analizine göre belirleyin.'
    : crop.nitrogenEffect === 'Azot Bağlayıcı'
      ? 'Baklagil olduğu için azot yerine fosfor/potasyum ve kök nodül gelişimi desteklenir.'
      : crop.nitrogenEffect === 'Yüksek Tüketici'
        ? 'Yüksek azot ihtiyacı nedeniyle gübrelemeyi 2 bölünmüş dozda uygulayın.'
        : 'Toprak analizine göre dengeli taban ve üst gübreleme yapın.';

  const stages: CareTimelineStage[] = [
    {
      id: 'sowing' as const,
      title: 'Ekim / Dikim',
      description: `${crop.name} için tohum yatağını hazırlayın ve ekimi yapın. Genel ekim dönemi: ${crop.sowingSeason}.`,
      ...after(0, 5),
      statusNote: shift.shouldShift
        ? applyAutoShift
          ? `Olumsuz hava nedeniyle +${shift.shiftDays} gün ötelendi`
          : `Dikkat: +${shift.shiftDays} gün öteleme öneriliyor`
        : shift.reasonType === 'none' && weather
          ? 'Hava penceresi ekime uygun'
          : shift.reasonType === 'past'
            ? 'Ekim tarihi geçmişte'
            : 'Ekimden önceki hafta hava tahminine bakın',
    },
    {
      id: 'germination' as const,
      title: 'Çimlenme & Çıkış',
      description: `Toprak sıcaklığı ${crop.optimalTemp[0]}–${crop.optimalTemp[1]}°C bandında çıkış kontrolü.`,
      ...after(clamp(Math.round(crop.growthDays * 0.09), 7, 18), 7),
      statusNote: 'Yüzey kaymak tabakası ve çıkış sıklığı izlenir',
    },
    ...(period.noTopDressing
      ? []
      : [
          {
            id: 'fertilization' as const,
            title: 'Üst Gübreleme',
            description: overwinters
              ? 'Kış durgunluğundan sonra, bitki yeniden büyümeye başlayınca yapılır.'
              : `${crop.nitrogenEffect} sınıfı için dönemsel besin takviyesi.`,
            ...topDressing,
            statusNote: fertilizationNote,
          },
        ]),
    {
      id: 'hoeing' as const,
      title: period.weedOnly ? 'Yabancı Ot Mücadelesi' : 'Çapalama & Yabancı Ot Kontrolü',
      description: period.weedOnly
        ? 'Bu ürün çapalanmaz. Tarladaki otları kontrol edin, gerekiyorsa mücadele yapın.'
        : 'Sıra arası havalandırma, boğaz doldurma ve mekanik ot mücadelesi.',
      ...weeding,
      statusNote: period.weedOnly
        ? 'İlaç seçimi için ziraat mühendisinize danışın'
        : 'Yağışsız ve tavında toprakta uygulanmalıdır',
    },
    {
      id: 'harvest' as const,
      title: period.perennial ? 'İlk Biçim' : 'Tahmini Hasat',
      description: harvest.note,
      startDate: harvest.startDate,
      endDate: harvest.endDate,
      statusNote: period.perennial
        ? 'Yonca çok yıllıktır; sonraki biçimler çiçeklenmeye göre yapılır'
        : `Hasat sonrası öneri: ${crop.greenManureAfter}`,
    },
  ]
    .map((stage) => ({
      ...stage,
      weekNumber: Math.floor(daysBetween(effectiveSowingDate, stage.startDate) / 7) + 1,
    }))
    .sort((a, b) => a.startDate.localeCompare(b.startDate));

  return {
    cropId: crop.id,
    cropName: crop.name,
    plannedSowingDate,
    effectiveSowingDate,
    estimatedHarvestDate: harvest.startDate,
    harvestBasis: harvest.basis,
    harvestNote: harvest.note,
    sowingNote: describeSowing(crop, effectiveSowingDate, city),
    totalWeeks: Math.ceil(seasonDays / 7),
    shift,
    stages,
  };
}

/**
 * Faz 2 meteoroloji çıktısını doğrudan girdi olarak kullanarak
 * kural matrisiyle hastalık ve zararlı erken uyarıları üretir.
 */
export function evaluateDiseaseWarnings(
  weather: WeatherForecastData,
  crop: Crop
): DiseaseEarlyWarning[] {
  const warnings: DiseaseEarlyWarning[] = [];
  const avgTemp = getAverageForecastTemp(weather);
  const peakHumidity = Math.max(weather.avgHumidity7d, weather.currentHumidity);
  const maxDailyRain = weather.daily.reduce(
    (max, day) => Math.max(max, day.precipitationSum),
    0
  );

  // Kural 1: Mildiyö / Külleme (Nem > %80 ve Sıcaklık 18-25°C -> Yüksek Risk)
  if (peakHumidity > 80 && avgTemp >= 18 && avgTemp <= 25) {
    warnings.push({
      id: 'mildew-powdery-high',
      name: 'Mildiyö / Külleme Yüksek Risk',
      category: 'Mantar Hastalığı',
      riskLevel: 'high',
      riskLabel: 'Yüksek Risk',
      triggerSummary: `Nem %${Math.round(peakHumidity)} (>%80) • Ort. Sıcaklık ${avgTemp}°C (18–25°C)`,
      description:
        'Yüksek bağıl nem ve ılıman sıcaklık kombinasyonu mantar sporlarının çimlenmesi ve yaprak yüzeyinde hızla yayılması için ideal ortam oluşturuyor.',
      earlyPrevention: [
        'Sabah erken saatlerde yaprak ıslaklığı kurumadan tarla içi mekanik işlem yapmayın.',
        'Sık ekim alanlarında sıra arası hava sirkülasyonunu artırmak için yabancı otları temizleyin.',
        'Yağmurlama yerine damla sulama tercih ederek yaprakların ıslanmasını önleyin.',
      ],
      biologicalAndCulturalControl: [
        'Biyolojik mücadele: Bacillus subtilis veya Trichoderma harzianum içerikli koruyucu biyofungisitler uygulayın.',
        'Kültürel mücadele: Hastalıklı alt yaprakları budayıp tarla dışına çıkarın; aşırı azotlu gübrelemeden kaçının.',
        'Doğal destek: Akşam serinliğinde kükürt veya potasyum bikarbonat bazlı organik önleyici sprey planlayın.',
      ],
      cropSpecificNote: `${crop.name} (${crop.family}) için alt yapraklarda beyazımsı/sarımsı lekeler günlük kontrol edilmelidir.`,
    });
  } else if (peakHumidity >= 70 && avgTemp >= 15 && avgTemp <= 28) {
    warnings.push({
      id: 'mildew-powdery-medium',
      name: 'Mildiyö / Külleme Orta Risk',
      category: 'Mantar Hastalığı',
      riskLevel: 'medium',
      riskLabel: 'Orta Risk',
      triggerSummary: `Nem %${Math.round(peakHumidity)} • Ort. Sıcaklık ${avgTemp}°C`,
      description:
        'Nem oranının yükselmesiyle özellikle sık bitki dokusunda mantari hastalık başlangıcı görülebilir.',
      earlyPrevention: [
        'Sulamayı gece yerine sabah saatlerinde yaparak yaprakların gün içinde kurumasını sağlayın.',
        'Nem biriken gölge ve çukur tarla kesimlerini öncelikli gözlemleyin.',
      ],
      biologicalAndCulturalControl: [
        'Kültürel mücadele: Dengeli potasyum gübrelemesi ile bitki hücre duvarını güçlendirin.',
        'Biyolojik mücadele: Risk artışında koruyucu Bacillus amyloliquefaciens uygulaması planlayın.',
      ],
      cropSpecificNote: `${crop.name} yaprak alt yüzeyleri 2–3 günde bir mercek ile incelenmelidir.`,
    });
  }

  // Kural 2: Pas ve Septoria Yaprak Lekesi (Serin-Nemli + Yağışlı)
  if (
    peakHumidity >= 75 &&
    avgTemp >= 12 &&
    avgTemp <= 22 &&
    weather.totalPrecipitation7d >= 10
  ) {
    const isCereal = crop.rotationGroup === 'Tahıl' || crop.family === 'Poaceae';
    warnings.push({
      id: 'rust-septoria',
      name: 'Pas & Septoria Yaprak Lekesi Riski',
      category: 'Mantar Hastalığı',
      riskLevel: isCereal ? 'high' : 'medium',
      riskLabel: isCereal ? 'Yüksek Risk' : 'Orta Risk',
      triggerSummary: `Nem %${Math.round(peakHumidity)} • Yağış ${weather.totalPrecipitation7d.toFixed(1)} mm • ${avgTemp}°C`,
      description:
        'Yağış damlacıkları ile sıçrayan sporlar serin ve nemli koşullarda yaprak lekesi ve pas enfeksiyonunu hızlandırır.',
      earlyPrevention: [
        'Yağış sonrası tarlaya erken girerek spor taşınımını artırmayın.',
        'Önceki yıldan kalan anız/bitki artıklarının toprakla örtüldüğünden emin olun.',
      ],
      biologicalAndCulturalControl: [
        'Kültürel mücadele: Dayanıklı çeşit kullanımı ve aynı familya münavebesinden kaçınma en etkili önlemdir.',
        'Biyolojik mücadele: Erken belirtide Trichoderma veya bakır/kükürt bazlı organik uyumlu preparatlar değerlendirilebilir.',
      ],
      cropSpecificNote: isCereal
        ? `${crop.name} bir tahıl/Poaceae türü olduğu için pas ve septoria açısından öncelikli risk altındadır.`
        : `${crop.name} için yaprak lekelenmelerine karşı koruyucu gözlem önerilir.`,
    });
  }

  // Kural 3: Kök Çürüklüğü / Çökerten (Aşırı Yağış & Soğuk Toprak)
  if (weather.totalPrecipitation7d >= 30 || maxDailyRain >= 15) {
    // 5°C altında bitki ve etmenler durgundur; asıl tehlike su göllenmesidir.
    const coldWet = weather.minTemp7d <= 15 && avgTemp >= 5;
    warnings.push({
      id: 'root-rot-damping-off',
      name: 'Kök Çürüklüğü / Çökerten Riski',
      category: 'Bakteriyel / Toprak',
      riskLevel: coldWet ? 'high' : 'medium',
      riskLabel: coldWet ? 'Yüksek Risk' : 'Orta Risk',
      triggerSummary: `7g Yağış ${weather.totalPrecipitation7d.toFixed(1)} mm • En Düşük ${weather.minTemp7d.toFixed(1)}°C`,
      description:
        'Aşırı yağış sonucu toprakta oksijen azalması, kök boğazı çürüklüğü ve genç fidelerde çökerten (Pythium/Fusarium) riskini artırır.',
      earlyPrevention: [
        'Tarla kenarındaki drenaj kanallarını açarak su birikmesini engelleyin.',
        'Toprak tava gelmeden ekim veya ara çapa yapmayın.',
      ],
      biologicalAndCulturalControl: [
        'Biyolojik mücadele: Tohum/fide bandında Trichoderma harzianum veya Pseudomonas fluorescens uygulamaları kökleri korur.',
        'Kültürel mücadele: Yükseltilmiş sırt/karık sistemi ve organik madde artırımı ile toprak drenajını iyileştirin.',
      ],
      cropSpecificNote: `${crop.name} için kök boğazında kararma veya solgunluk görülen fideler erken aşamada izlenmelidir.`,
    });
  }

  // Kural 4: Kırmızı Örümcek & Yaprak Biti (Sıcak ve Kuru Hava)
  if (weather.maxTemp7d >= 30 && peakHumidity < 50) {
    const extremeHeat = weather.maxTemp7d >= 34;
    warnings.push({
      id: 'spider-mite-aphid',
      name: 'Kırmızı Örümcek & Yaprak Biti Riski',
      category: 'Zararlı',
      riskLevel: extremeHeat ? 'high' : 'medium',
      riskLabel: extremeHeat ? 'Yüksek Risk' : 'Orta Risk',
      triggerSummary: `Maks. Sıcaklık ${weather.maxTemp7d.toFixed(1)}°C • Nem %${Math.round(peakHumidity)}`,
      description:
        'Yüksek sıcaklık ve düşük nem koşulları kırmızı örümcek, yaprak biti ve thrips popülasyonlarının hızlı üremesini tetikler.',
      earlyPrevention: [
        'Bitkileri su stresine sokmayacak şekilde düzenli ve sabah/akşam sulama yapın.',
        'Tarla kenarındaki tozlanmayı azaltın ve konukçu yabancı otları temizleyin.',
      ],
      biologicalAndCulturalControl: [
        'Biyolojik mücadele: Uğur böceği (Coccinella), Chrysoperla ve avcı akar (Phytoseiulus persimilis) popülasyonunu koruyun.',
        'Kültürel / Organik mücadele: Yaprak altına gelecek şekilde neem yağı (Azadirachtin) veya potasyum sabunu uygulayın.',
      ],
      cropSpecificNote: `${crop.name} sürgün uçları ve yaprak altları ağlanma veya kıvrılma belirtileri için kontrol edilmelidir.`,
    });
  }

  // Kural 5: Sıcak ve Nemli Bakteriyel Yanıklık / Antraknoz
  if (avgTemp >= 24 && peakHumidity >= 75 && weather.totalPrecipitation7d >= 15) {
    warnings.push({
      id: 'bacterial-blight-anthracnose',
      name: 'Bakteriyel Yanıklık & Antraknoz Riski',
      category: 'Bakteriyel / Toprak',
      riskLevel: peakHumidity > 82 ? 'high' : 'medium',
      riskLabel: peakHumidity > 82 ? 'Yüksek Risk' : 'Orta Risk',
      triggerSummary: `Ort. ${avgTemp}°C • Nem %${Math.round(peakHumidity)} • Yağış ${weather.totalPrecipitation7d.toFixed(1)} mm`,
      description:
        'Sıcak, nemli ve yağışlı hava bakteriyel leke ve antraknoz etmenlerinin gözeneklerden bitkiye girişini kolaylaştırır.',
      earlyPrevention: [
        'Bitkiler ıslakken hasat, budama veya çapalama yapmaktan kaçının.',
        'Sertifikalı ve hastalıktan ari tohum/fide kullanımını sürdürün.',
      ],
      biologicalAndCulturalControl: [
        'Kültürel mücadele: En az 2–3 yıllık münavebe uygulayın ve enfekteli bitki artıklarını uzaklaştırın.',
        'Biyolojik mücadele: Faydalı bakteri/antagonist mikroorganizma preparatları ile yaprak yüzeyini koruyun.',
      ],
      cropSpecificNote: `${crop.name} için suyla ıslanmış görünümlü yaprak lekeleri yakından takip edilmelidir.`,
    });
  }

  if (warnings.length === 0) {
    warnings.push({
      id: 'low-disease-pressure',
      name: 'Düşük Hastalık & Zararlı Baskısı',
      category: 'Mantar Hastalığı',
      riskLevel: 'low',
      riskLabel: 'Düşük Risk',
      triggerSummary: `Nem %${Math.round(peakHumidity)} • Ort. Sıcaklık ${avgTemp}°C • Yağış ${weather.totalPrecipitation7d.toFixed(1)} mm`,
      description:
        'Mevcut 7 günlük meteoroloji verileri kritik bir hastalık veya zararlı salgın eşiğinin altında seyrediyor.',
      earlyPrevention: [
        'Haftada en az 2 kez tarla içi rastgele yaprak ve kök boğazı gözlemi yapın.',
        'Sulama ve gübreleme dengesini koruyarak bitkinin doğal direncini yüksek tutun.',
      ],
      biologicalAndCulturalControl: [
        'Biyolojik çeşitlilik: Tarla kenarlarında faydalı böcekleri çeken çiçekli şeritler (ör. kadife çiçeği, rezene) koruyun.',
        'Kültürel önlem: Yabancı ot kontrolünü zamanında yaparak olası konukçuları azaltın.',
      ],
      cropSpecificNote: `${crop.name} için rutin izleme yeterlidir; gereksiz ilaçlamadan kaçının.`,
    });
  }

  const order: Record<'high' | 'medium' | 'low', number> = {
    high: 0,
    medium: 1,
    low: 2,
  };

  return warnings.sort((a, b) => order[a.riskLevel] - order[b.riskLevel]);
}
