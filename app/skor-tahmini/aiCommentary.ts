/**
 * AI Commentary Generator - Natural football analyst style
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
  firstHalfHomeExpected?: number;
  firstHalfAwayExpected?: number;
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
    firstHalfHomeExpected,
    firstHalfAwayExpected,
    firstHalfTotalExpected
  } = stats;

  const parts: string[] = [];

  // 1. HOME vs AWAY comparison - Natural football language
  if (homeAttack > 0 && awayDefense > 0 && awayAttack > 0 && homeDefense > 0) {
    // Home attack potential vs away defense
    if (homeAttack > awayDefense * 1.3) {
      parts.push(
        `${homeTeam}'in hücum gücü (${homeAttack.toFixed(1)} gol/maç) ${awayTeam}'nin ` +
        `savunmasından (${awayDefense.toFixed(1)} gol/maç) belirgin şekilde üstün. ` +
        `Ev sahibi gol bulmakta zorlanmayabilir.`
      );
    } else if (awayDefense > homeAttack * 1.3) {
      parts.push(
        `${awayTeam} savunmada sağlam (${awayDefense.toFixed(1)} gol/maç), ` +
        `${homeTeam}'in hücum üretimi ise sınırlı (${homeAttack.toFixed(1)} gol/maç). ` +
        `Ev sahibinin gol atması kolay olmayacak.`
      );
    }
    
    // Away attack potential vs home defense
    if (awayAttack > homeDefense * 1.3) {
      parts.push(
        `${awayTeam}'nın deplasmandaki gol üretimi (${awayAttack.toFixed(1)} gol/maç) ` +
        `${homeTeam}'ün savunmasına (${homeDefense.toFixed(1)} gol/maç) göre tehlikeli. ` +
        `Deplasman golü ihtimali yüksek.`
      );
    } else if (homeDefense > awayAttack * 1.3) {
      parts.push(
        `${homeTeam} evinde az gol yiyor (${homeDefense.toFixed(1)} gol/maç), ` +
        `${awayTeam}'nın hücumu da zayıf (${awayAttack.toFixed(1)} gol/maç). ` +
        `Deplasman gol bulmakta zorlanabilir.`
      );
    }
  }

  // 2. EXPECTED GOALS - Clear and natural
  if (homeExpected > 0 || awayExpected > 0) {
    const goalDiff = Math.abs(homeExpected - awayExpected);
    
    if (goalDiff >= 0.4) {
      if (homeExpected > awayExpected) {
        parts.push(
          `Veriler ${homeTeam}'i öne çıkarıyor: ${homeExpected.toFixed(1)} - ${awayExpected.toFixed(1)} ` +
          `beklenen gol oranıyla ev sahibi daha fazla şans yaratması bekleniyor.`
        );
      } else {
        parts.push(
          `İstatistikler ${awayTeam} lehine: ${awayExpected.toFixed(1)} - ${homeExpected.toFixed(1)} ` +
          `beklenen gol oranıyla deplasman daha etkili olabilir.`
        );
      }
    } else if (goalDiff >= 0.2) {
      // Hafif avantaj
      const winner = homeExpected > awayExpected ? homeTeam : awayTeam;
      parts.push(
        `Beklenen gol dağılımında ${winner} hafif öne çıkıyor ` +
        `(${homeExpected.toFixed(1)} - ${awayExpected.toFixed(1)}).`
      );
    }
  }

  // 3. TOTAL EXPECTED - 0-3 goal criteria with natural language
  if (totalExpected > 0) {
    if (totalExpected <= 2.3) {
      parts.push(
        `Maçtan toplam ${totalExpected.toFixed(1)} gol bekleniyor. ` +
        `Düşük skorlu bir karşılaşma olasılığı yüksek, 0-3 gol aralığına uygun.`
      );
    } else if (totalExpected <= 2.8) {
      parts.push(
        `Toplam beklenen gol ${totalExpected.toFixed(1)}. ` +
        `3 golün altında kalma ihtimali var ancak sınırda, maç açılırsa 4+ gol de mümkün.`
      );
    } else if (totalExpected <= 3.3) {
      parts.push(
        `Toplam ${totalExpected.toFixed(1)} gol beklentisi var. ` +
        `3 golün üzerine çıkma riski mevcut, dikkatli yaklaşılmalı.`
      );
    } else {
      parts.push(
        `Yüksek tempo bekleniyor: Toplam ${totalExpected.toFixed(1)} gol tahmini. ` +
        `Her iki takım da gol atabilir, 4+ gol riski yüksek.`
      );
    }
  }

  // 4. FIRST HALF vs SECOND HALF - Natural breakdown
  if (firstHalfTotalExpected && firstHalfTotalExpected > 0 && totalExpected > 0) {
    const secondHalfExpected = totalExpected - firstHalfTotalExpected;
    
    if (firstHalfTotalExpected < 1.0) {
      parts.push(
        `İlk yarının yavaş geçmesi bekleniyor (tahmini ${firstHalfTotalExpected.toFixed(1)} gol). ` +
        `Asıl hareketlilik ikinci yarıda olabilir (${secondHalfExpected.toFixed(1)} gol).`
      );
    } else if (firstHalfTotalExpected >= 1.5) {
      if (secondHalfExpected < firstHalfTotalExpected) {
        parts.push(
          `İlk yarı hareketli başlayabilir (${firstHalfTotalExpected.toFixed(1)} gol beklentisi). ` +
          `İkinci yarıda tempo düşebilir (${secondHalfExpected.toFixed(1)} gol).`
        );
      } else {
        parts.push(
          `Maç baştan itibaren tempolu gidebilir. ` +
          `İlk yarı ${firstHalfTotalExpected.toFixed(1)}, ikinci yarı ${secondHalfExpected.toFixed(1)} gol beklentisi var.`
        );
      }
    }
    
    // First half which team more effective - only if meaningful difference
    if (firstHalfHomeExpected && firstHalfAwayExpected && firstHalfHomeExpected > 0 && firstHalfAwayExpected > 0) {
      const goalDiff = Math.abs(firstHalfHomeExpected - firstHalfAwayExpected);
      
      if (goalDiff >= 0.25) {
        if (firstHalfHomeExpected > firstHalfAwayExpected) {
          parts.push(
            `İlk yarıda ${homeTeam} daha etkili olabilir ` +
            `(${firstHalfHomeExpected.toFixed(1)} - ${firstHalfAwayExpected.toFixed(1)}).`
          );
        } else {
          parts.push(
            `İlk yarıda ${awayTeam} öne geçme şansı daha yüksek ` +
            `(${firstHalfAwayExpected.toFixed(1)} - ${firstHalfHomeExpected.toFixed(1)}).`
          );
        }
      }
    }
  }

  return parts.join('\n\n');
}
