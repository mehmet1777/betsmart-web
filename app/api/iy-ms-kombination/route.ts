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
}

interface IYMSPrediction {
  iy: '1' | 'X' | '2';
  ms: '1' | 'X' | '2';
  probability: number;
  iy_confidence: number;
  ms_confidence: number;
}

export async function POST(request: Request) {
  try {
    const { matches } = await request.json();
    
    if (!matches || matches.length !== 2) {
      return NextResponse.json(
        { error: 'Tam olarak 2 maç seçmelisiniz' },
        { status: 400 }
      );
    }

    const [match1, match2] = matches as Prediction[];

    // Her maç için İY/MS tahminleri üret
    const match1Predictions = generateIYMSPredictions(match1);
    const match2Predictions = generateIYMSPredictions(match2);

    // 20 kupon oluştur (10 benim, 10 ortak)
    const coupons = generateCoupons(match1, match2, match1Predictions, match2Predictions);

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
 * İY/MS tahminlerini üret - Mevcut skor tahmin sisteminin verilerini kullan
 */
function generateIYMSPredictions(match: Prediction): IYMSPrediction[] {
  const predictions: IYMSPrediction[] = [];
  
  // İlk Yarı tahmini
  const iy = predictFirstHalf(match);
  
  // Maç Sonucu tahmini
  const ms = predictFullTime(match);
  
  // Kombinasyonları oluştur ve olasılık hesapla
  for (const iyPred of iy) {
    for (const msPred of ms) {
      // Ortak olasılık (bağımsız olaylar çarpımı)
      const combinedProb = (iyPred.probability * msPred.probability) / 100;
      
      predictions.push({
        iy: iyPred.result,
        ms: msPred.result,
        probability: Math.round(combinedProb * 100) / 100,
        iy_confidence: iyPred.confidence,
        ms_confidence: msPred.confidence
      });
    }
  }
  
  // Olasılığa göre sırala (yüksekten düşüğe)
  return predictions.sort((a, b) => b.probability - a.probability);
}

/**
 * İlk Yarı tahmini üret
 */
function predictFirstHalf(match: Prediction) {
  const homeExpected = match.first_half_home_expected || 0;
  const awayExpected = match.first_half_away_expected || 0;
  const totalExpected = match.first_half_total_expected || 0;
  
  const diff = homeExpected - awayExpected;
  
  // Her zaman 3 sonuç üret (1, X, 2)
  let prob1 = 33, probX = 34, prob2 = 33;
  
  // Ev sahibi favori
  if (diff > 0.3) {
    const strength = Math.min(diff / 0.8, 1); // 0-1 arası normalize
    prob1 = 40 + strength * 30; // 40-70%
    probX = 30 - strength * 10; // 30-20%
    prob2 = 30 - strength * 20; // 30-10%
  }
  // Deplasman favori
  else if (diff < -0.3) {
    const strength = Math.min(Math.abs(diff) / 0.8, 1);
    prob1 = 30 - strength * 20; // 30-10%
    probX = 30 - strength * 10; // 30-20%
    prob2 = 40 + strength * 30; // 40-70%
  }
  // Dengeli
  else {
    prob1 = 30;
    probX = 40;
    prob2 = 30;
  }
  
  // Normalize (toplam 100 olsun)
  const total = prob1 + probX + prob2;
  prob1 = (prob1 / total) * 100;
  probX = (probX / total) * 100;
  prob2 = (prob2 / total) * 100;
  
  return [
    { result: '1' as const, probability: Math.round(prob1 * 100) / 100, confidence: Math.round(prob1) },
    { result: 'X' as const, probability: Math.round(probX * 100) / 100, confidence: Math.round(probX) },
    { result: '2' as const, probability: Math.round(prob2 * 100) / 100, confidence: Math.round(prob2) }
  ];
}

/**
 * Maç Sonucu tahmini üret
 */
function predictFullTime(match: Prediction) {
  const homeExpected = match.home_expected_goal || 0;
  const awayExpected = match.away_expected_goal || 0;
  const totalExpected = match.total_expected_goal || 0;
  
  const diff = homeExpected - awayExpected;
  
  // Her zaman 3 sonuç üret (1, X, 2)
  let prob1 = 33, probX = 34, prob2 = 33;
  
  // Ev sahibi favori
  if (diff > 0.4) {
    const strength = Math.min(diff / 1.2, 1); // 0-1 arası normalize
    prob1 = 35 + strength * 40; // 35-75%
    probX = 30 - strength * 10; // 30-20%
    prob2 = 35 - strength * 30; // 35-5%
  }
  // Deplasman favori
  else if (diff < -0.4) {
    const strength = Math.min(Math.abs(diff) / 1.2, 1);
    prob1 = 35 - strength * 30; // 35-5%
    probX = 30 - strength * 10; // 30-20%
    prob2 = 35 + strength * 40; // 35-75%
  }
  // Dengeli
  else {
    prob1 = 35;
    probX = 30;
    prob2 = 35;
  }
  
  // Normalize (toplam 100 olsun)
  const total = prob1 + probX + prob2;
  prob1 = (prob1 / total) * 100;
  probX = (probX / total) * 100;
  prob2 = (prob2 / total) * 100;
  
  return [
    { result: '1' as const, probability: Math.round(prob1 * 100) / 100, confidence: Math.round(prob1) },
    { result: 'X' as const, probability: Math.round(probX * 100) / 100, confidence: Math.round(probX) },
    { result: '2' as const, probability: Math.round(prob2 * 100) / 100, confidence: Math.round(prob2) }
  ];
}

/**
 * Mantıksal çelişki kontrolü
 */
function isLogicalConflict(iy: any, ms: any): boolean {
  // İY'de beraberse MS'de de beraberlik olasılığı daha yüksek (ama zorunlu değil)
  // İY'de bir taraf kazanıyorsa, MS'de diğer tarafın kazanması çok düşük olasılıklı
  
  // Şu an çok katı kontrol yapmıyoruz, kombinasyon çeşitliliği için
  return false;
}

/**
 * 20 kupon oluştur (10 benim, 10 ortak)
 */
function generateCoupons(
  match1: Prediction,
  match2: Prediction,
  match1Preds: IYMSPrediction[],
  match2Preds: IYMSPrediction[]
) {
  const allCombinations: any[] = [];
  
  // Tüm kombinasyonları üret ve olasılık hesapla
  for (const m1Pred of match1Preds) {
    for (const m2Pred of match2Preds) {
      const combinedProb = m1Pred.probability * m2Pred.probability;
      
      allCombinations.push({
        match1: {
          iy: m1Pred.iy,
          ms: m1Pred.ms,
          probability: m1Pred.probability
        },
        match2: {
          iy: m2Pred.iy,
          ms: m2Pred.ms,
          probability: m2Pred.probability
        },
        totalProbability: Math.round(combinedProb * 100) / 100,
        confidence: Math.round((m1Pred.iy_confidence + m1Pred.ms_confidence + m2Pred.iy_confidence + m2Pred.ms_confidence) / 4)
      });
    }
  }
  
  // Olasılığa göre sırala
  allCombinations.sort((a, b) => b.totalProbability - a.totalProbability);
  
  // En az 20 kombinasyon yoksa hata ver
  if (allCombinations.length < 20) {
    throw new Error(`Yeterli kombinasyon oluşturulamadı (${allCombinations.length}/20). Her maçta en az 3 farklı İY/MS tahmini olmalı.`);
  }
  
  // İlk 20'yi al ve dengeli dağıt
  const top20 = allCombinations.slice(0, 20);
  
  // Dengeli dağıtım: Çift indexler bana, tek indexler ortağa
  const mine = [];
  const partner = [];
  
  for (let i = 0; i < 20; i++) {
    if (i % 2 === 0) {
      mine.push({ ...top20[i], id: i + 1, owner: 'mine' });
    } else {
      partner.push({ ...top20[i], id: i + 1, owner: 'partner' });
    }
  }
  
  return {
    mine,
    partner,
    all: [...mine, ...partner].sort((a, b) => a.id - b.id)
  };
}
