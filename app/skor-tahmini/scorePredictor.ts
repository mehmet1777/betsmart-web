/**
 * BetSmart Matematiksel Skor Tahmin Motoru
 * 
 * Poisson dağılımı kullanarak matematiksel olarak en olası skorları hesaplar.
 * Rastgele tahmin yapmaz, tamamen istatistiksel veriye dayanır.
 */

/**
 * Poisson olasılık fonksiyonu
 * P(X = k) = (λ^k * e^(-λ)) / k!
 */
function poissonProbability(lambda: number, k: number): number {
  if (lambda <= 0) return k === 0 ? 1 : 0;
  
  // e^(-λ)
  const ePowerNegLambda = Math.exp(-lambda);
  
  // λ^k
  let lambdaPowerK = 1;
  for (let i = 0; i < k; i++) {
    lambdaPowerK *= lambda;
  }
  
  // k!
  let factorial = 1;
  for (let i = 2; i <= k; i++) {
    factorial *= i;
  }
  
  return (ePowerNegLambda * lambdaPowerK) / factorial;
}

/**
 * Tek bir takım için 0-5+ gol olasılıklarını hesapla
 */
function calculateGoalProbabilities(expectedGoals: number): number[] {
  const probabilities: number[] = [];
  
  // 0-5 gol olasılıkları
  for (let goals = 0; goals <= 5; goals++) {
    probabilities.push(poissonProbability(expectedGoals, goals));
  }
  
  // 6+ gol olasılığı (1 - (0'dan 5'e kadar toplam))
  const sumUpTo5 = probabilities.reduce((sum, p) => sum + p, 0);
  probabilities.push(1 - sumUpTo5);
  
  return probabilities;
}

/**
 * Skor tahmini sonucu
 */
export interface ScorePrediction {
  homeScore: number;
  awayScore: number;
  probability: number;
  totalGoals: number;
}

/**
 * İki takımın beklenen golüne göre tüm skor olasılıklarını hesapla
 */
export function calculateAllScoreProbabilities(
  homeExpected: number,
  awayExpected: number
): ScorePrediction[] {
  const homeProbabilities = calculateGoalProbabilities(homeExpected);
  const awayProbabilities = calculateGoalProbabilities(awayExpected);
  
  const allScores: ScorePrediction[] = [];
  
  // Tüm skor kombinasyonlarını hesapla
  for (let h = 0; h <= 6; h++) {
    for (let a = 0; a <= 6; a++) {
      const probability = homeProbabilities[h] * awayProbabilities[a];
      allScores.push({
        homeScore: h === 6 ? 6 : h,  // 6 means "6+"
        awayScore: a === 6 ? 6 : a,
        probability,
        totalGoals: (h === 6 ? 6 : h) + (a === 6 ? 6 : a)
      });
    }
  }
  
  // Olasılığa göre sırala (büyükten küçüğe)
  allScores.sort((a, b) => b.probability - a.probability);
  
  return allScores;
}

/**
 * 3.5 altı skorları filtrele (toplam gol 0-3)
 */
export function getUnder35Scores(allScores: ScorePrediction[]): ScorePrediction[] {
  return allScores.filter(score => score.totalGoals <= 3);
}

/**
 * 4+ gol riskini hesapla
 */
export function calculateOver35Risk(allScores: ScorePrediction[]): number {
  const over35Scores = allScores.filter(score => score.totalGoals >= 4);
  return over35Scores.reduce((sum, score) => sum + score.probability, 0);
}

/**
 * En olası N skoru getir (3.5 altı filtreli)
 */
export function getTopNScores(allScores: ScorePrediction[], n: number): ScorePrediction[] {
  const under35 = getUnder35Scores(allScores);
  return under35.slice(0, n);
}

/**
 * Skor tahmin sonuç objesi
 */
export interface ScorePredictionResult {
  topScores: ScorePrediction[];        // En olası 3 skor
  allUnder35Scores: ScorePrediction[]; // Tüm 3.5 altı skorlar
  over35Risk: number;                   // 4+ gol riski (%)
  homeExpected: number;                 // Ev sahibi beklenen gol
  awayExpected: number;                 // Deplasman beklenen gol
}

/**
 * Ana skor tahmin fonksiyonu
 */
export function predictMatchScores(
  homeExpected: number,
  awayExpected: number
): ScorePredictionResult {
  const allScores = calculateAllScoreProbabilities(homeExpected, awayExpected);
  const topScores = getTopNScores(allScores, 3);
  const allUnder35Scores = getUnder35Scores(allScores);
  const over35Risk = calculateOver35Risk(allScores);
  
  return {
    topScores,
    allUnder35Scores,
    over35Risk,
    homeExpected,
    awayExpected
  };
}

/**
 * İlk yarı skor tahmini (opsiyonel)
 * Yalnızca takım bazlı ilk yarı verileri varsa çalışır
 */
export function predictFirstHalfScores(
  firstHalfHomeExpected?: number,
  firstHalfAwayExpected?: number
): ScorePredictionResult | null {
  // Veri yoksa veya yetersizse null döner
  if (!firstHalfHomeExpected || !firstHalfAwayExpected) {
    return null;
  }
  
  if (firstHalfHomeExpected < 0.1 && firstHalfAwayExpected < 0.1) {
    return null;
  }
  
  return predictMatchScores(firstHalfHomeExpected, firstHalfAwayExpected);
}

/**
 * İkinci yarı beklenen gollerini hesapla
 * 
 * NOT: Bu değer doğrudan gözlemden değil, model varsayımından elde edilir.
 * Hesaplama: İkinci Yarı Beklenen = Maç Sonu Beklenen - İlk Yarı Beklenen
 * 
 * Bu yaklaşım, maç sonu beklentisinin iki yarıya bağımsız dağıldığını varsayar.
 */
export function calculateSecondHalfExpected(
  fullTimeExpected: number,
  firstHalfExpected: number
): number {
  const secondHalf = fullTimeExpected - firstHalfExpected;
  // Negatif olamaz, minimum 0
  return Math.max(0, secondHalf);
}

/**
 * İY/MS Skor Senaryosu
 */
export interface HalfTimeFullTimeScenario {
  htHome: number;           // İlk yarı ev sahibi
  htAway: number;           // İlk yarı deplasman
  ftHome: number;           // Maç sonu ev sahibi
  ftAway: number;           // Maç sonu deplasman
  htProbability: number;    // İlk yarı olasılığı
  ftProbability: number;    // Maç sonu olasılığı
  conditionalProbability: number; // Koşullu olasılık: P(FT | HT)
  combinedProbability: number;    // Birleşik olasılık: P(HT ∩ FT)
  secondHalfHomeGoals: number;    // İkinci yarı ev sahibi gol
  secondHalfAwayGoals: number;    // İkinci yarı deplasman gol
}

/**
 * İY/MS senaryolarını hesapla
 */
export function calculateHTFTScenarios(
  homeExpectedFT: number,
  awayExpectedFT: number,
  homeExpectedHT?: number,
  awayExpectedHT?: number
): {
  scenarios: HalfTimeFullTimeScenario[];
  hasSecondHalfData: boolean;
  dataQuality: 'full' | 'estimated' | 'insufficient';
} {
  // İlk yarı verileri yoksa
  if (!homeExpectedHT || !awayExpectedHT) {
    return {
      scenarios: [],
      hasSecondHalfData: false,
      dataQuality: 'insufficient'
    };
  }

  // İkinci yarı beklenen goller
  const homeExpectedSH = calculateSecondHalfExpected(homeExpectedFT, homeExpectedHT);
  const awayExpectedSH = calculateSecondHalfExpected(awayExpectedFT, awayExpectedHT);

  // İlk yarı skorları
  const htScores = calculateAllScoreProbabilities(homeExpectedHT, awayExpectedHT);
  
  // İkinci yarı skorları (sadece gol sayısı, kümülatif değil)
  const shScores = calculateAllScoreProbabilities(homeExpectedSH, awayExpectedSH);

  const scenarios: HalfTimeFullTimeScenario[] = [];

  // Her ilk yarı skoru için
  for (const htScore of htScores) {
    // 3.5 altı filtresi (ilk yarı)
    if (htScore.totalGoals > 3) continue;

    // Her ikinci yarı gol kombinasyonu için
    for (const shScore of shScores) {
      // Maç sonu skoru
      const ftHome = htScore.homeScore + shScore.homeScore;
      const ftAway = htScore.awayScore + shScore.awayScore;

      // 3.5 altı filtresi (maç sonu)
      if (ftHome + ftAway > 3) continue;

      // Koşullu olasılık: İkinci yarıda bu kadar gol atma olasılığı
      const conditionalProb = shScore.probability;

      // Birleşik olasılık: P(HT ∩ FT) = P(HT) × P(SH | HT)
      // Bu matematiksel olarak doğrudur çünkü:
      // 1. İkinci yarı gol beklentisi = FT beklentisi - HT beklentisi (koşullu)
      // 2. P(SH) zaten bu koşullu beklentiye göre hesaplanmış Poisson dağılımı
      // 3. Dolayısıyla P(SH) = P(SH | HT) ve P(HT ∩ FT) = P(HT) × P(SH | HT)
      const combinedProb = htScore.probability * shScore.probability;

      scenarios.push({
        htHome: htScore.homeScore,
        htAway: htScore.awayScore,
        ftHome,
        ftAway,
        htProbability: htScore.probability,
        ftProbability: combinedProb, // Bu aslında birleşik olasılık
        conditionalProbability: conditionalProb,
        combinedProbability: combinedProb,
        secondHalfHomeGoals: shScore.homeScore,
        secondHalfAwayGoals: shScore.awayScore
      });
    }
  }

  // Birleşik olasılığa göre sırala
  scenarios.sort((a, b) => b.combinedProbability - a.combinedProbability);

  return {
    scenarios,
    hasSecondHalfData: true,
    dataQuality: (homeExpectedSH > 0.1 || awayExpectedSH > 0.1) ? 'full' : 'estimated'
  };
}

/**
 * Skor formatla: "2-1" formatında string
 */
export function formatScore(score: ScorePrediction): string {
  const home = score.homeScore >= 6 ? '6+' : score.homeScore.toString();
  const away = score.awayScore >= 6 ? '6+' : score.awayScore.toString();
  return `${home}-${away}`;
}

/**
 * Senaryo skor formatla
 */
export function formatHTFTScenario(scenario: HalfTimeFullTimeScenario): string {
  return `${scenario.htHome}-${scenario.htAway} → ${scenario.ftHome}-${scenario.ftAway}`;
}

/**
 * Olasılık formatla: "%25.3" formatında
 */
export function formatProbability(probability: number): string {
  return `${(probability * 100).toFixed(1)}`;
}
