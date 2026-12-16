import type { WeatherForecastData } from '@/services/weatherService';
import type {
  CareTimelineStage,
  CropCareSchedule,
  DiseaseEarlyWarning,
  WeatherScheduleShift,
} from '@/types/calendar';
import type { Crop } from '@/types/crop';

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

  const frostDays = weather.daily.filter(
    (day) => day.minTemp < crop.minTemp || day.minTemp <= 2
  );
  const heavyRainDays = weather.daily.filter(
    (day) =>
      day.precipitationSum >= 15 ||
      (weather.totalPrecipitation7d >= 35 && day.precipitationSum >= 8)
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
      message: `Önümüzdeki 7 günde ${crop.name} için kritik soğuk (${crop.minTemp}°C altı) veya aşırı yağış beklenmiyor. Planlanan ${plannedSowingDate} tarihinde işlem yapılabilir.`,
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
  const firstForecastDate = weather.daily[0].date;
  const rawOffsetFromForecast = Math.max(
    3,
    daysBetween(firstForecastDate, lastBadDate) + 1
  );
  const shiftDays = clamp(rawOffsetFromForecast, 3, 7);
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
    message: `Tahmin penceresinde ${reasonParts.join(' ve ')} tespit edildi. Çimlenme kaybı ve ilaç yıkanmasını önlemek için ekim/ilaçlama tarihinin ${plannedSowingDate} yerine ${recommendedDate} tarihine ötelenmesi önerilir.`,
    affectedActions,
    originalDate: plannedSowingDate,
    recommendedDate,
    triggerDates,
  };
}

/**
 * Seçilen ürün için ekim, çimlenme, gübreleme, çapalama ve tahmini hasat
 * aşamalarını haftalık zaman çizelgesinde üretir.
 */
export function generateCropCareSchedule(
  crop: Crop,
  plannedSowingDate: string,
  weather: WeatherForecastData | null,
  applyAutoShift = true
): CropCareSchedule {
  const shift = evaluateWeatherShift(plannedSowingDate, crop, weather);
  const effectiveSowingDate =
    applyAutoShift && shift.shouldShift
      ? shift.recommendedDate
      : plannedSowingDate;

  const germinationOffset = clamp(Math.round(crop.growthDays * 0.09), 7, 18);
  const fertilizationOffset = clamp(Math.round(crop.growthDays * 0.28), 21, 65);
  const hoeingOffset = clamp(Math.round(crop.growthDays * 0.45), 32, 100);
  const harvestOffset = Math.max(crop.growthDays, hoeingOffset + 14);

  const fertilizationNote =
    crop.nitrogenEffect === 'Azot Bağlayıcı'
      ? 'Baklagil olduğu için azot yerine fosfor/potasyum ve kök nodül gelişimi desteklenir.'
      : crop.nitrogenEffect === 'Yüksek Tüketici'
        ? 'Yüksek azot ihtiyacı nedeniyle gübrelemeyi 2 bölünmüş dozda uygulayın.'
        : 'Toprak analizine göre dengeli taban ve üst gübreleme yapın.';

  const rawStages: Array<{
    id: CareTimelineStage['id'];
    title: string;
    description: string;
    startOffset: number;
    durationDays: number;
    statusNote: string;
  }> = [
    {
      id: 'sowing',
      title: 'Ekim / Dikim',
      description: `${crop.name} tohum yatağı hazırlığı ve ${crop.sowingSeason} ekimi.`,
      startOffset: 0,
      durationDays: 5,
      statusNote: shift.shouldShift
        ? applyAutoShift
          ? `Olumsuz hava nedeniyle +${shift.shiftDays} gün ötelendi`
          : `Dikkat: +${shift.shiftDays} gün öteleme öneriliyor`
        : 'Hava penceresi ekime uygun',
    },
    {
      id: 'germination',
      title: 'Çimlenme & Çıkış',
      description: `Toprak sıcaklığı ${crop.optimalTemp[0]}–${crop.optimalTemp[1]}°C bandında çıkış kontrolü.`,
      startOffset: germinationOffset,
      durationDays: 7,
      statusNote: 'Yüzey kaymak tabakası ve çıkış sıklığı izlenir',
    },
    {
      id: 'fertilization',
      title: 'Gübreleme (Üst Bakım)',
      description: `${crop.nitrogenEffect} sınıfı için dönemsel besin takviyesi.`,
      startOffset: fertilizationOffset,
      durationDays: 6,
      statusNote: fertilizationNote,
    },
    {
      id: 'hoeing',
      title: 'Çapalama & Yabancı Ot Kontrolü',
      description: 'Sıra arası havalandırma, boğaz doldurma ve mekanik ot mücadelesi.',
      startOffset: hoeingOffset,
      durationDays: 7,
      statusNote: 'Yağışsız ve tavında toprakta uygulanmalıdır',
    },
    {
      id: 'harvest',
      title: 'Tahmini Hasat',
      description: `${crop.growthDays} günlük yetişme süresi sonunda fizyolojik olgunluk ve hasat.`,
      startOffset: harvestOffset,
      durationDays: 7,
      statusNote: `Hasat sonrası öneri: ${crop.greenManureAfter}`,
    },
  ];

  const stages: CareTimelineStage[] = rawStages.map((stage) => {
    const startDate = addDays(effectiveSowingDate, stage.startOffset);
    const endDate = addDays(startDate, stage.durationDays);
    const weekNumber = Math.floor(stage.startOffset / 7) + 1;

    return {
      id: stage.id,
      title: stage.title,
      description: stage.description,
      weekNumber,
      startDate,
      endDate,
      shiftedStartDate: shift.shouldShift
        ? addDays(shift.recommendedDate, stage.startOffset)
        : undefined,
      shiftedEndDate: shift.shouldShift
        ? addDays(shift.recommendedDate, stage.startOffset + stage.durationDays)
        : undefined,
      statusNote: stage.statusNote,
    };
  });

  const estimatedHarvestDate = addDays(effectiveSowingDate, harvestOffset);
  const totalWeeks = Math.ceil(harvestOffset / 7);

  return {
    cropId: crop.id,
    cropName: crop.name,
    plannedSowingDate,
    effectiveSowingDate,
    estimatedHarvestDate,
    totalWeeks,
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
    const coldWet = weather.minTemp7d <= 15;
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
