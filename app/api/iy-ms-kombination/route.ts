import { NextResponse } from 'next/server';

interface Prediction {
  match_uuid: string;
  home_team: string;
  away_team: string;
  league: string;
  datetime: string;
  home_expected_goal?: number;
  away_expected_goal?: number;
  total_expected_goal?: number;
  first_half_home_expected?: number;
  first_half_away_expected?: number;
  first_half_total_expected?: number;
  predicted_scores?: string[]; // Mevcut sistemden gelen skor tahminleri
}

interface ScoreCombination {
  iy_score: string; // "1-0"
  ms_score: string; // "2-1"
  probability: number;
}

export async function POST(request: Request) {
  try {
    const { matches, couponCount = 10 } = await request.json();
    
    if (!matches || matches.length !== 2) {
      return NextResponse.json(
        { error: 'Tam olarak 2 maç seçmelisiniz' },
        { status: 400 }
      );
    }

    // Kupon sayısı kontrolü
    if (![10, 15, 20].includes(couponCount)) {
      return NextResponse.json(
        { error: 'Geçersiz kupon sayısı' },
        { status: 400 }
      );
    }

    const totalCoupons = couponCount * 2; // Her kişi için eşit

    const [match1, match2] = matches as Prediction[];

    // Her maç için skor kombinasyonları üret
    const match1Combos = generateScoreCombinations(match1);
    const match2Combos = generateScoreCombinations(match2);

    // Kuponları oluştur
    const coupons = createCoupons(match1, match2, match1Combos, match2Combos, totalCoupons);

    return NextResponse.json({
      success: true,
      coupons,
      match1: {
        home: match1.home_team,
        away: match1.away_team,
        time: match1.datetime
      },
      match2: {
        home: match2.home_team,
        away: match2.away_team,
        time: match2.datetime
      }
    });

  } catch (error: any) {
    console.error('Kombinasyon API error:', error);
    return NextResponse.json(
      { error: error.message || 'Kombinasyon oluşturulamadı' },
      { status: 500 }
    );
  }
}

/**
 * Bir maç için İY/MS skor kombinasyonları üret
 * Öncelikli maç sonu skorları: 2-1, 1-2
 */
function generateScoreCombinations(match: Prediction): ScoreCombination[] {
  const homeExpected = Math.round(match.home_expected_goal || 1);
  const awayExpected = Math.round(match.away_expected_goal || 1);
  
  // İlk yarı beklenen goller (artık gerçek veriler geliyor)
  const iyHomeExpected = match.first_half_home_expected || (homeExpected * 0.45); // Fallback: MS'nin %45'i
  const iyAwayExpected = match.first_half_away_expected || (awayExpected * 0.45);
  
  const iyHomeRounded = Math.round(iyHomeExpected);
  const iyAwayRounded = Math.round(iyAwayExpected);
  
  const combinations: ScoreCombination[] = [];
  
  // Öncelikli maç sonu skorları
  const priorityScores = ['2-1', '1-2'];
  
  // Diğer muhtemel skorlar (mevcut tahminlere göre)
  const otherScores = [
    `${homeExpected}-${awayExpected}`,
    `${homeExpected + 1}-${awayExpected}`,
    `${homeExpected}-${awayExpected + 1}`,
    '1-0', '0-1', '2-0', '0-2', '1-1', '2-2', '3-1', '1-3'
  ];
  
  // Önce öncelikli skorlar
  for (const msScore of priorityScores) {
    const combos = generateIYForMS(msScore, iyHomeRounded, iyAwayRounded);
    combinations.push(...combos.map(c => ({ ...c, probability: c.probability * 1.2 }))); // Öncelikli olduğu için bonus
  }
  
  // Sonra diğer skorlar
  for (const msScore of otherScores) {
    if (!priorityScores.includes(msScore)) {
      const combos = generateIYForMS(msScore, iyHomeRounded, iyAwayRounded);
      combinations.push(...combos);
    }
  }
  
  // Olasılığa göre sırala ve normalize et
  combinations.sort((a, b) => b.probability - a.probability);
  
  // Tekrar edenleri temizle
  const unique = Array.from(new Map(
    combinations.map(c => [`${c.iy_score}-${c.ms_score}`, c])
  ).values());
  
  return unique.slice(0, 15); // Her maç için en iyi 15 kombinasyon
}

/**
 * Bir maç sonu skoru için uygun ilk yarı skorları üret
 */
function generateIYForMS(msScore: string, iyHomeExpected: number, iyAwayExpected: number): ScoreCombination[] {
  const [msHome, msAway] = msScore.split('-').map(Number);
  const combinations: ScoreCombination[] = [];
  
  // İlk yarı skoru maç sonundan büyük olamaz
  for (let iyHome = 0; iyHome <= msHome; iyHome++) {
    for (let iyAway = 0; iyAway <= msAway; iyAway++) {
      const iyScore = `${iyHome}-${iyAway}`;
      
      // Olasılık hesapla
      let probability = 100;
      
      // İY skorunun beklenen değere yakınlığı
      const iyHomeDiff = Math.abs(iyHome - iyHomeExpected);
      const iyAwayDiff = Math.abs(iyAway - iyAwayExpected);
      probability -= (iyHomeDiff + iyAwayDiff) * 10;
      
      // 0-0 ilk yarı her zaman olası
      if (iyScore === '0-0') {
        probability += 20;
      }
      
      // İlk yarı skorunun maç sonuna oranı
      const iyTotal = iyHome + iyAway;
      const msTotal = msHome + msAway;
      const ratio = msTotal > 0 ? iyTotal / msTotal : 0;
      
      // Mantıklı oran: 0.3-0.7 arası ideal
      if (ratio >= 0.3 && ratio <= 0.7) {
        probability += 20;
      } else if (ratio < 0.3) {
        probability += 10; // Düşük skorlu ilk yarı da olası
      }
      
      // İlk yarı = Maç sonu (erken bitmiş gibi)
      if (iyScore === msScore) {
        probability -= 30; // Daha az olası
      }
      
      combinations.push({
        iy_score: iyScore,
        ms_score: msScore,
        probability: Math.max(probability, 10) // Minimum 10
      });
    }
  }
  
  return combinations.sort((a, b) => b.probability - a.probability);
}

/**
 * Kupon oluştur (10+10, 15+15, veya 20+20)
 */
function createCoupons(
  match1: Prediction,
  match2: Prediction,
  match1Combos: ScoreCombination[],
  match2Combos: ScoreCombination[],
  totalCoupons: number
) {
  const allCoupons: any[] = [];
  
  // Tüm kombinasyonları üret
  for (const m1 of match1Combos) {
    for (const m2 of match2Combos) {
      const totalProb = (m1.probability * m2.probability) / 100;
      
      allCoupons.push({
        match1: {
          iy: m1.iy_score,
          ms: m1.ms_score,
          probability: m1.probability
        },
        match2: {
          iy: m2.iy_score,
          ms: m2.ms_score,
          probability: m2.probability
        },
        totalProbability: Math.round(totalProb * 100) / 100,
        confidence: Math.round(totalProb)
      });
    }
  }
  
  // Olasılığa göre sırala
  allCoupons.sort((a, b) => b.totalProbability - a.totalProbability);
  
  // Çeşitlilik için: Aynı MS skorlu kuponları grupla
  const diverseCoupons = [];
  const used = new Set();
  
  // Önce en yüksek olasılıklıları al
  for (const coupon of allCoupons) {
    if (diverseCoupons.length >= totalCoupons) break;
    
    const key = `${coupon.match1.ms}_${coupon.match2.ms}`;
    
    // Aynı MS skor kombinasyonundan max 3 tane
    const count = Array.from(used).filter(k => k === key).length;
    if (count < 3) {
      diverseCoupons.push(coupon);
      used.add(key);
    }
  }
  
  // Yeterli değilse kalan en iyilerden ekle
  if (diverseCoupons.length < totalCoupons) {
    for (const coupon of allCoupons) {
      if (diverseCoupons.length >= totalCoupons) break;
      if (!diverseCoupons.includes(coupon)) {
        diverseCoupons.push(coupon);
      }
    }
  }
  
  // İstenen sayıyı al (quality threshold: en az 10 confidence gerekli)
  const qualityCoupons = diverseCoupons.filter(c => c.confidence >= 10);
  const topCoupons = qualityCoupons.slice(0, totalCoupons);
  
  // Yeterli kaliteli kupon bulunamadıysa hata
  if (topCoupons.length < totalCoupons) {
    throw new Error(`Yeterli kaliteli kombinasyon oluşturulamadı. Sadece ${topCoupons.length} kaliteli kupon bulundu.`);
  }
  
  // Dengeli dağıt (her kişiye eşit)
  const mine = [];
  const partner = [];
  const perPerson = totalCoupons / 2;
  
  for (let i = 0; i < totalCoupons; i++) {
    if (i < perPerson) {
      mine.push({ ...topCoupons[i], id: i + 1, owner: 'mine' });
    } else {
      partner.push({ ...topCoupons[i], id: i + 1, owner: 'partner' });
    }
  }
  
  return {
    mine,
    partner,
    all: [...mine, ...partner].sort((a, b) => a.id - b.id)
  };
}
