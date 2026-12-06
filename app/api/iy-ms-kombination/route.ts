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
  
  // Olası kombinasyonları üret (en yüksek olasılıklıdan başla)
  const iyCombos = getTopPredictions(iy, 3); // İY için en iyi 3
  const msCombos = getTopPredictions(ms, 3); // MS için en iyi 3
  
  // Kombinasyonları oluştur ve olasılık hesapla
  for (const iyPred of iyCombos) {
    for (const msPred of msCombos) {
      // Mantıksal çelişki kontrolü
      if (isLogicalConflict(iyPred, msPred)) continue;
      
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
  
  const predictions: { result: '1' | 'X' | '2', probability: number, confidence: number }[] = [];
  
  // Fark hesapla
  const diff = homeExpected - awayExpected;
  
  // Ev sahibi favori (İY 1)
  if (diff > 0.3) {
    const confidence = Math.min(diff / 0.8, 1) * 100; // 0.3-1.1 arası normalize
    predictions.push({
      result: '1',
      probability: 40 + confidence * 0.3, // 40-70%
      confidence: Math.round(confidence)
    });
  }
  
  // Beraberlik (İY X)
  if (Math.abs(diff) < 0.5 || totalExpected < 1.5) {
    const confidence = totalExpected < 1.5 ? 80 : 60 - Math.abs(diff) * 40;
    predictions.push({
      result: 'X',
      probability: 25 + (1 - Math.abs(diff)) * 20, // 25-45%
      confidence: Math.round(confidence)
    });
  }
  
  // Deplasman favori (İY 2)
  if (diff < -0.3) {
    const confidence = Math.min(Math.abs(diff) / 0.8, 1) * 100;
    predictions.push({
      result: '2',
      probability: 40 + confidence * 0.3, // 40-70%
      confidence: Math.round(confidence)
    });
  }
  
  // Normalize et (toplam ~100 olsun)
  const total = predictions.reduce((sum, p) => sum + p.probability, 0);
  predictions.forEach(p => p.probability = (p.probability / total) * 100);
  
  return predictions;
}

/**
 * Maç Sonucu tahmini üret
 */
function predictFullTime(match: Prediction) {
  const homeExpected = match.home_expected_goal || 0;
  const awayExpected = match.away_expected_goal || 0;
  const totalExpected = match.total_expected_goal || 0;
  
  const predictions: { result: '1' | 'X' | '2', probability: number, confidence: number }[] = [];
  
  const diff = homeExpected - awayExpected;
  
  // Ev sahibi galibiyeti (MS 1)
  if (diff > 0.4) {
    const confidence = Math.min(diff / 1.2, 1) * 100;
    predictions.push({
      result: '1',
      probability: 35 + confidence * 0.4, // 35-75%
      confidence: Math.round(confidence)
    });
  }
  
  // Beraberlik (MS X)
  if (Math.abs(diff) < 0.6 || totalExpected <= 2.5) {
    const confidence = totalExpected <= 2.5 ? 70 : 50 - Math.abs(diff) * 30;
    predictions.push({
      result: 'X',
      probability: 20 + (1 - Math.abs(diff)) * 15, // 20-35%
      confidence: Math.round(confidence)
    });
  }
  
  // Deplasman galibiyeti (MS 2)
  if (diff < -0.4) {
    const confidence = Math.min(Math.abs(diff) / 1.2, 1) * 100;
    predictions.push({
      result: '2',
      probability: 35 + confidence * 0.4, // 35-75%
      confidence: Math.round(confidence)
    });
  }
  
  // Normalize
  const total = predictions.reduce((sum, p) => sum + p.probability, 0);
  predictions.forEach(p => p.probability = (p.probability / total) * 100);
  
  return predictions;
}

/**
 * En yüksek olasılıklı N tahmini al
 */
function getTopPredictions(predictions: any[], n: number) {
  return predictions
    .sort((a, b) => b.probability - a.probability)
    .slice(0, n);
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
  
  // Benzersizliği garanti et (aynı kombinasyon tekrarlamasın)
  const unique = Array.from(new Set(allCombinations.map(c => JSON.stringify({
    m1_iy: c.match1.iy,
    m1_ms: c.match1.ms,
    m2_iy: c.match2.iy,
    m2_ms: c.match2.ms
  })))).map(str => {
    const key = JSON.parse(str);
    return allCombinations.find(c =>
      c.match1.iy === key.m1_iy &&
      c.match1.ms === key.m1_ms &&
      c.match2.iy === key.m2_iy &&
      c.match2.ms === key.m2_ms
    );
  }).filter(Boolean);
  
  // En az 20 kombinasyon yoksa hata ver
  if (unique.length < 20) {
    throw new Error('Yeterli benzersiz kombinasyon oluşturulamadı');
  }
  
  // İlk 20'yi al ve dengeli dağıt
  const top20 = unique.slice(0, 20);
  
  // Dengeli dağıtım: Yüksek ve orta olasılıklıları karıştır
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
