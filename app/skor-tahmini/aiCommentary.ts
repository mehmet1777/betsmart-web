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

  // PARAGRAPH 1: Home attack vs Away defense
  if (homeAttack > 0 && awayDefense > 0) {
    const ratio = homeAttack / awayDefense;
    
    if (ratio >= 1.5) {
      // Ev sahibi net avantajlı
      parts.push(
        `${homeTeam} maç başına ${homeAttack.toFixed(1)} gol üretirken, ${awayTeam} deplasmanda ${awayDefense.toFixed(1)} gol yiyor. ` +
        `Ev sahibinin hücum hattı rakip savunmaya karşı açık avantajlı görünüyor.`
      );
    } else if (ratio >= 1.2) {
      // Ev sahibi hafif avantajlı
      parts.push(
        `${homeTeam}'in hücum üretimi (${homeAttack.toFixed(1)} gol/maç) ${awayTeam}'nin savunmasına (${awayDefense.toFixed(1)} gol/maç) karşı dengeyi lehine çevirebilir.`
      );
    } else if (ratio <= 0.7) {
      // Deplasman savunması üstün
      parts.push(
        `${awayTeam} deplasmanda az gol yiyor (${awayDefense.toFixed(1)} gol/maç), ${homeTeam}'in hücum üretimi ise sınırlı (${homeAttack.toFixed(1)} gol/maç). ` +
        `Ev sahibi gol bulmakta zorlanabilir.`
      );
    } else {
      // Denge durumu
      parts.push(
        `${homeTeam}'in hücum gücü (${homeAttack.toFixed(1)} gol/maç) ile ${awayTeam}'nin savunması (${awayDefense.toFixed(1)} gol/maç) dengeli görünüyor.`
      );
    }
  }

  // PARAGRAPH 2: Away attack vs Home defense
  if (awayAttack > 0 && homeDefense > 0) {
    const ratio = awayAttack / homeDefense;
    
    if (ratio >= 1.5) {
      // Deplasman net avantajlı
      parts.push(
        `${awayTeam} deplasmanda ${awayAttack.toFixed(1)} gol ortalamasıyla etkili, ${homeTeam} ise evinde ${homeDefense.toFixed(1)} gol yiyor. ` +
        `Deplasman takımı gol bulma konusunda ciddi tehdit oluşturabilir.`
      );
    } else if (ratio >= 1.2) {
      // Deplasman hafif avantajlı
      parts.push(
        `${awayTeam}'nın hücum gücü (${awayAttack.toFixed(1)} gol/maç) ${homeTeam}'ün savunma yapısına (${homeDefense.toFixed(1)} gol/maç) karşı fırsat yaratabilir.`
      );
    } else if (ratio <= 0.7) {
      // Ev sahibi savunması üstün
      parts.push(
        `${homeTeam} evinde az gol yiyor (${homeDefense.toFixed(1)} gol/maç), ${awayTeam}'nın hücum üretimi de zayıf (${awayAttack.toFixed(1)} gol/maç). ` +
        `Deplasman gol atmakta zorlanabilir.`
      );
    } else {
      // Denge durumu
      parts.push(
        `${awayTeam}'nın hücum gücü (${awayAttack.toFixed(1)} gol/maç) ile ${homeTeam}'ün savunması (${homeDefense.toFixed(1)} gol/maç) birbirine yakın.`
      );
    }
  }

  // PARAGRAPH 3: Overall match assessment + goal risk
  const overallParts: string[] = [];

  // Expected goals comparison
  if (homeExpected > 0 || awayExpected > 0) {
    const diff = Math.abs(homeExpected - awayExpected);
    
    if (diff >= 0.5) {
      const leader = homeExpected > awayExpected ? homeTeam : awayTeam;
      const leaderExpected = Math.max(homeExpected, awayExpected);
      const otherExpected = Math.min(homeExpected, awayExpected);
      overallParts.push(
        `Genel değerlendirmede ${leader} hücumda öne çıkıyor (${leaderExpected.toFixed(1)} - ${otherExpected.toFixed(1)} beklenen gol).`
      );
    } else if (diff >= 0.3) {
      const leader = homeExpected > awayExpected ? homeTeam : awayTeam;
      overallParts.push(
        `İki takım da gol bulabilir ancak ${leader} hafif öne çıkıyor (${homeExpected.toFixed(1)} - ${awayExpected.toFixed(1)}).`
      );
    }
  }

  // Total expected + 0-3 goal criteria + 4+ goal risk
  if (totalExpected > 0) {
    if (totalExpected <= 2.3) {
      overallParts.push(
        `Toplam ${totalExpected.toFixed(1)} gol beklentisi düşük skorlu bir maça işaret ediyor. ` +
        `0-3 gol aralığında kalma olasılığı yüksek.`
      );
    } else if (totalExpected <= 2.8) {
      overallParts.push(
        `Toplam ${totalExpected.toFixed(1)} gol bekleniyor. ` +
        `3 golün altında kalma ihtimali var ancak maç açılırsa 4+ gol de mümkün.`
      );
    } else if (totalExpected <= 3.3) {
      overallParts.push(
        `Toplam ${totalExpected.toFixed(1)} gol beklentisi var. ` +
        `3 golün üzerine çıkma riski mevcut.`
      );
    } else {
      // 4+ goal risk - check if both defenses are weak
      if (homeDefense >= 1.3 && awayDefense >= 1.3) {
        overallParts.push(
          `Her iki takım da savunmada sorunlu (${homeTeam} ${homeDefense.toFixed(1)}, ${awayTeam} ${awayDefense.toFixed(1)} gol/maç yiyor). ` +
          `Karşılıklı gol ve yüksek skor (4+ gol) ihtimali var. Toplam ${totalExpected.toFixed(1)} gol bekleniyor.`
        );
      } else {
        overallParts.push(
          `Toplam ${totalExpected.toFixed(1)} gol tahminiyle yüksek skorlu bir maç olabilir. 4+ gol riski yüksek.`
        );
      }
    }
  }

  if (overallParts.length > 0) {
    parts.push(overallParts.join(' '));
  }

  // PARAGRAPH 4 (Optional): First half analysis
  if (firstHalfTotalExpected && firstHalfTotalExpected > 0 && totalExpected > 0) {
    const secondHalf = totalExpected - firstHalfTotalExpected;
    
    if (firstHalfTotalExpected < 1.0) {
      parts.push(
        `İlk yarı yavaş geçmeli (${firstHalfTotalExpected.toFixed(1)} gol). ` +
        `Asıl hareketlilik ikinci yarıda bekleniyor (${secondHalf.toFixed(1)} gol).`
      );
    } else if (firstHalfTotalExpected >= 1.5) {
      if (secondHalf < firstHalfTotalExpected) {
        parts.push(
          `İlk yarı hareketli başlayabilir (${firstHalfTotalExpected.toFixed(1)} gol), ` +
          `ikinci yarıda tempo düşebilir (${secondHalf.toFixed(1)} gol).`
        );
      } else {
        parts.push(
          `Maç baştan itibaren tempolu olabilir. İlk yarı ${firstHalfTotalExpected.toFixed(1)}, ` +
          `ikinci yarı ${secondHalf.toFixed(1)} gol bekleniyor.`
        );
      }
    }
    
    // Which team more effective in first half (only if significant difference)
    if (firstHalfHomeExpected && firstHalfAwayExpected && 
        firstHalfHomeExpected > 0 && firstHalfAwayExpected > 0) {
      const diff = Math.abs(firstHalfHomeExpected - firstHalfAwayExpected);
      
      if (diff >= 0.3) {
        const leader = firstHalfHomeExpected > firstHalfAwayExpected ? homeTeam : awayTeam;
        parts.push(`İlk yarıda ${leader} daha etkili olabilir.`);
      }
    }
  }

  return parts.join('\n\n');
}
