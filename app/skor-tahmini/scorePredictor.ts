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
 * Skor formatla: "2-1" formatında string
 */
export function formatScore(score: ScorePrediction): string {
  const home = score.homeScore >= 6 ? '6+' : score.homeScore.toString();
  const away = score.awayScore >= 6 ? '6+' : score.awayScore.toString();
  return `${home}-${away}`;
}

/**
 * Olasılık formatla: "%25.3" formatında
 */
export function formatProbability(probability: number): string {
  return `${(probability * 100).toFixed(1)}`;
}
