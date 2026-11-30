/**
 * AI Commentary Generator - Concrete data-driven analysis
 * Compares actual numbers and provides specific insights
 */

interface MatchStats {
  homeTeam: string;
  awayTeam: string;
  homeAttack: number;
  homeDefense: number;
  awayAttack: number;
  awayDefense: number;
  homeExpected: number;
  awayExpected: number;
  totalExpected: number;
  firstHalfHomeAttack?: number;
  firstHalfHomeDefense?: number;
  firstHalfAwayAttack?: number;
  firstHalfAwayDefense?: number;
  firstHalfTotalExpected?: number;
}

export function generateAICommentary(stats: MatchStats): string {
  const {
    homeTeam,
    awayTeam,
    homeAttack,
    homeDefense,
    awayAttack,
    awayDefense,
    homeExpected,
    awayExpected,
    totalExpected,
    firstHalfHomeAttack,
    firstHalfHomeDefense,
    firstHalfAwayAttack,
    firstHalfAwayDefense,
    firstHalfTotalExpected
  } = stats;

  const parts: string[] = [];

  // 1. HOME ATTACK vs AWAY DEFENSE - Concrete comparison
  if (homeAttack > 0 && awayDefense > 0) {
    if (homeAttack > awayDefense) {
      const diff = homeAttack - awayDefense;
      parts.push(
        `${homeTeam} maç başına ${homeAttack.toFixed(1)} gol atarken, ${awayTeam} ` +
        `${awayDefense.toFixed(1)} gol yiyor. Ev sahibinin ${diff.toFixed(1)} gollük hücum üstünlüğü var.`
      );
    } else if (awayDefense > homeAttack) {
      const diff = awayDefense - homeAttack;
      parts.push(
        `${awayTeam}'nin savunması maç başına ${awayDefense.toFixed(1)} gol yerken, ` +
        `${homeTeam} sadece ${homeAttack.toFixed(1)} gol üretiyor. Deplasman savunması ` +
        `${diff.toFixed(1)} golle daha güçlü.`
      );
    } else {
      parts.push(
        `${homeTeam}'in hücumu (${homeAttack.toFixed(1)} gol) ile ${awayTeam}'nin savunması ` +
        `(${awayDefense.toFixed(1)} gol) birebir denk.`
      );
    }
  }

  // 2. AWAY ATTACK vs HOME DEFENSE - Concrete comparison
  if (awayAttack > 0 && homeDefense > 0) {
    if (awayAttack > homeDefense) {
      const diff = awayAttack - homeDefense;
      parts.push(
        `${awayTeam} deplasmanda maç başına ${awayAttack.toFixed(1)} gol atıyor, ` +
        `${homeTeam} ise ${homeDefense.toFixed(1)} gol yiyor. Deplasman takımının ` +
        `${diff.toFixed(1)} gollük hücum avantajı kritik.`
      );
    } else if (homeDefense > awayAttack) {
      const diff = homeDefense - awayAttack;
      parts.push(
        `${homeTeam}'ün savunması maç başına ${homeDefense.toFixed(1)} gol yerken, ` +
        `${awayTeam} sadece ${awayAttack.toFixed(1)} gol üretiyor. Ev sahibinin savunması ` +
        `${diff.toFixed(1)} golle üstün.`
      );
    } else {
      parts.push(
        `${awayTeam}'nın hücumu (${awayAttack.toFixed(1)} gol) ile ${homeTeam}'ün savunması ` +
        `(${homeDefense.toFixed(1)} gol) eşit seviyede.`
      );
    }
  }

  // 3. EXPECTED GOALS - Clear expectation
  if (homeExpected > 0 || awayExpected > 0) {
    const goalDiff = Math.abs(homeExpected - awayExpected);
    
    if (goalDiff > 0.5) {
      if (homeExpected > awayExpected) {
        parts.push(
          `Beklenen gol dağılımı ${homeTeam} lehine: Ev sahibi ${homeExpected.toFixed(1)}, ` +
          `deplasman ${awayExpected.toFixed(1)}. ${homeTeam} ${goalDiff.toFixed(1)} gol daha fazla ` +
          `bulması bekleniyor.`
        );
      } else {
        parts.push(
          `Beklenen gol dağılımı ${awayTeam} lehine: Deplasman ${awayExpected.toFixed(1)}, ` +
          `ev sahibi ${homeExpected.toFixed(1)}. ${awayTeam} ${goalDiff.toFixed(1)} gol daha fazla ` +
          `üretmesi bekleniyor.`
        );
      }
    } else {
      parts.push(
        `Beklenen gol dağılımı dengeli: ${homeTeam} ${homeExpected.toFixed(1)}, ` +
        `${awayTeam} ${awayExpected.toFixed(1)}. İki takım da benzer oranda gol bulabilir.`
      );
    }
  }

  // 4. TOTAL EXPECTED - 0-3 goal success criteria
  if (totalExpected > 0) {
    if (totalExpected <= 2.5) {
      parts.push(
        `Toplam beklenen gol ${totalExpected.toFixed(1)} - bu oran 0-3 gol kriterimize ` +
        `güçlü şekilde uyuyor. Düşük skorlu maç olasılığı yüksek.`
      );
    } else if (totalExpected <= 3.0) {
      const risk = totalExpected - 2.5;
      parts.push(
        `Toplam beklenen gol ${totalExpected.toFixed(1)} - 3 golün sınırında. ` +
        `Kritik eşiğe ${risk.toFixed(1)} gol yakınız, maç kontrolden çıkarsa 4+ gol riski var.`
      );
    } else if (totalExpected <= 3.5) {
      parts.push(
        `Toplam beklenen gol ${totalExpected.toFixed(1)} - bu oran 4+ gol riskini artırıyor. ` +
        `Veriler düşük skor beklentimizi desteklemiyor.`
      );
    } else {
      parts.push(
        `Toplam beklenen gol ${totalExpected.toFixed(1)} - bu çok yüksek bir oran. ` +
        `Her iki takım da gol atabilir, 0-3 gol kriterimiz için riskli bir karşılaşma.`
      );
    }
  }

  // 5. FIRST HALF - Only if data exists and meaningful
  if (firstHalfTotalExpected && firstHalfTotalExpected > 0 && totalExpected > 0) {
    const fullMatchSecondHalf = totalExpected - firstHalfTotalExpected;
    
    if (firstHalfTotalExpected >= 1.5) {
      parts.push(
        `İlk yarı verileri aktif bir başlangıç işaret ediyor: Beklenen ${firstHalfTotalExpected.toFixed(1)} gol. ` +
        `İkinci yarıda ise ${fullMatchSecondHalf.toFixed(1)} gol daha bekleniyor.`
      );
    } else if (firstHalfTotalExpected < 1.0) {
      parts.push(
        `İlk yarı yavaş geçmeli: Sadece ${firstHalfTotalExpected.toFixed(1)} gol bekleniyor. ` +
        `Asıl gol trafiği ikinci yarıda (${fullMatchSecondHalf.toFixed(1)} gol) gerçekleşebilir.`
      );
    }
    
    // Which team is more effective in first half
    if (firstHalfHomeAttack && firstHalfAwayAttack && firstHalfHomeAttack > 0 && firstHalfAwayAttack > 0) {
      if (firstHalfHomeAttack > firstHalfAwayAttack * 1.3) {
        parts.push(
          `İlk yarıda ${homeTeam} (${firstHalfHomeAttack.toFixed(2)} gol) ` +
          `${awayTeam}'dan (${firstHalfAwayAttack.toFixed(2)} gol) daha etkili başlıyor.`
        );
      } else if (firstHalfAwayAttack > firstHalfHomeAttack * 1.3) {
        parts.push(
          `İlk yarıda ${awayTeam} (${firstHalfAwayAttack.toFixed(2)} gol) ` +
          `${homeTeam}'den (${firstHalfHomeAttack.toFixed(2)} gol) daha tehlikeli.`
        );
      }
    }
  }

  return parts.join('\n\n');
}
