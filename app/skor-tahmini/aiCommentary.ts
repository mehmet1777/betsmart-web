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
  firstHalfHomeExpected?: number;  // NEW - for accurate comparison
  firstHalfAwayExpected?: number;  // NEW - for accurate comparison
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
    firstHalfHomeExpected,
    firstHalfAwayExpected,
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
    } else if (homeAttack < awayDefense) {
      const diff = awayDefense - homeAttack;
      parts.push(
        `${awayTeam} maç başına ${awayDefense.toFixed(1)} gol yiyor, ${homeTeam} ise ` +
        `sadece ${homeAttack.toFixed(1)} gol üretiyor. Deplasman savunması zayıf olsa da ` +
        `ev sahibinin hücumu ${diff.toFixed(1)} gol daha yetersiz.`
      );
    } else {
      parts.push(
        `${homeTeam}'in hücumu (${homeAttack.toFixed(1)} gol) ile ${awayTeam}'nin yediği gol ` +
        `(${awayDefense.toFixed(1)}) eşit.`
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
    } else if (awayAttack < homeDefense) {
      const diff = homeDefense - awayAttack;
      parts.push(
        `${homeTeam} maç başına ${homeDefense.toFixed(1)} gol yiyor, ${awayTeam} ise ` +
        `sadece ${awayAttack.toFixed(1)} gol atıyor. Ev sahibinin savunması zayıf olsa da ` +
        `deplasman hücumu ${diff.toFixed(1)} gol daha yetersiz.`
      );
    } else {
      parts.push(
        `${awayTeam}'nın hücumu (${awayAttack.toFixed(1)} gol) ile ${homeTeam}'ün yediği gol ` +
        `(${homeDefense.toFixed(1)}) eşit.`
      );
    }
  }

  // 3. EXPECTED GOALS - Clear expectation
  if (homeExpected > 0 || awayExpected > 0) {
    const goalDiff = Math.abs(homeExpected - awayExpected);
    
    // Anlamlı fark: >=0.3 gol
    if (goalDiff >= 0.3) {
      if (homeExpected > awayExpected) {
        parts.push(
          `Beklenen gol: ${homeTeam} ${homeExpected.toFixed(1)}, ${awayTeam} ${awayExpected.toFixed(1)}. ` +
          `Ev sahibi ${goalDiff.toFixed(1)} gol daha fazla bulması bekleniyor.`
        );
      } else {
        parts.push(
          `Beklenen gol: ${awayTeam} ${awayExpected.toFixed(1)}, ${homeTeam} ${homeExpected.toFixed(1)}. ` +
          `Deplasman ${goalDiff.toFixed(1)} gol daha fazla üretmesi bekleniyor.`
        );
      }
    } else {
      // Gerçekten dengeli (fark <0.3)
      parts.push(
        `Beklenen gol çok yakın: ${homeTeam} ${homeExpected.toFixed(1)}, ` +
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
    
    // İlk yarıda hangi takım daha etkili - BEKLENEN GOL ile karşılaştır
    if (firstHalfHomeExpected && firstHalfAwayExpected && firstHalfHomeExpected > 0 && firstHalfAwayExpected > 0) {
      const goalDiff = Math.abs(firstHalfHomeExpected - firstHalfAwayExpected);
      
      if (goalDiff >= 0.2) {  // Anlamlı fark
        if (firstHalfHomeExpected > firstHalfAwayExpected) {
          parts.push(
            `İlk yarıda ${homeTeam} daha etkili: ${firstHalfHomeExpected.toFixed(2)} gol bekleniyor, ` +
            `${awayTeam}'dan ${goalDiff.toFixed(2)} gol daha fazla.`
          );
        } else {
          parts.push(
            `İlk yarıda ${awayTeam} daha tehlikeli: ${firstHalfAwayExpected.toFixed(2)} gol bekleniyor, ` +
            `${homeTeam}'den ${goalDiff.toFixed(2)} gol daha fazla.`
          );
        }
      }
    }
  }

  return parts.join('\n\n');
}
