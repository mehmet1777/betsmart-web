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

  // PARAGRAPH 1: Home expected goal + supporting data
  if (homeExpected > 0 && homeAttack > 0 && awayDefense > 0) {
    // Start with expected goal value (PRIMARY)
    let expectedDesc = '';
    if (homeExpected >= 1.5) {
      expectedDesc = 'yüksek gol beklentisi';
    } else if (homeExpected >= 1.0) {
      expectedDesc = 'orta seviyede gol beklentisi';
    } else {
      expectedDesc = 'düşük gol beklentisi';
    }
    
    // Compare attack vs defense (SUPPORTING)
    const diff = homeAttack - awayDefense;
    let supportingExplanation = '';
    
    if (diff >= 0.6) {
      // Strong advantage
      supportingExplanation = `${homeTeam} maç başına ${homeAttack.toFixed(1)} gol üretirken, ${awayTeam} deplasmanda ${awayDefense.toFixed(1)} gol yiyor. ` +
        `Ev sahibinin hücum hattı rakip savunmaya karşı net avantajlı.`;
    } else if (diff >= 0.3) {
      // Slight advantage
      supportingExplanation = `${homeTeam}'in hücum üretimi (${homeAttack.toFixed(1)} gol/maç) ${awayTeam}'nin savunmasına (${awayDefense.toFixed(1)} gol/maç) karşı hafif üstün.`;
    } else if (diff <= -0.3) {
      // Defense stronger
      const defenseQuality = awayDefense <= 1.0 ? 'az gol yiyor' : awayDefense <= 1.3 ? 'dengeli savunuyor' : 'gol yiyen bir savunması var';
      supportingExplanation = `${awayTeam} deplasmanda ${defenseQuality} (${awayDefense.toFixed(1)} gol/maç), ${homeTeam}'in hücum üretimi ise sınırlı (${homeAttack.toFixed(1)} gol/maç).`;
    } else {
      // Balanced
      supportingExplanation = `${homeTeam}'in hücum gücü (${homeAttack.toFixed(1)} gol/maç) ile ${awayTeam}'nin savunması (${awayDefense.toFixed(1)} gol/maç) birbirine yakın.`;
    }
    
    parts.push(`${homeTeam} ${homeExpected.toFixed(1)} gol beklentisiyle ${expectedDesc} taşıyor. ${supportingExplanation}`);
  }

  // PARAGRAPH 2: Away expected goal + supporting data
  if (awayExpected > 0 && awayAttack > 0 && homeDefense > 0) {
    // Start with expected goal value (PRIMARY)
    let expectedDesc = '';
    if (awayExpected >= 1.5) {
      expectedDesc = 'yüksek gol beklentisi';
    } else if (awayExpected >= 1.0) {
      expectedDesc = 'orta seviyede gol beklentisi';
    } else {
      expectedDesc = 'düşük gol beklentisi';
    }
    
    // Compare attack vs defense (SUPPORTING)
    const diff = awayAttack - homeDefense;
    let supportingExplanation = '';
    
    if (diff >= 0.6) {
      // Strong advantage
      supportingExplanation = `${awayTeam} deplasmanda ${awayAttack.toFixed(1)} gol ortalamasıyla etkili, ${homeTeam} ise evinde ${homeDefense.toFixed(1)} gol yiyor. ` +
        `Deplasman takımı gol bulma konusunda net avantajlı.`;
    } else if (diff >= 0.3) {
      // Slight advantage
      supportingExplanation = `${awayTeam}'nın hücum gücü (${awayAttack.toFixed(1)} gol/maç) ${homeTeam}'ün savunma yapısına (${homeDefense.toFixed(1)} gol/maç) karşı hafif üstün.`;
    } else if (diff <= -0.3) {
      // Defense stronger
      supportingExplanation = `${homeTeam} evinde az gol yiyor (${homeDefense.toFixed(1)} gol/maç), ${awayTeam}'nın hücum üretimi ise sınırlı (${awayAttack.toFixed(1)} gol/maç).`;
    } else {
      // Balanced
      supportingExplanation = `${awayTeam}'nın hücum gücü (${awayAttack.toFixed(1)} gol/maç) ile ${homeTeam}'ün savunması (${homeDefense.toFixed(1)} gol/maç) birbirine yakın.`;
    }
    
    parts.push(`${awayTeam} ${awayExpected.toFixed(1)} gol beklentisiyle ${expectedDesc} taşıyor. ${supportingExplanation}`);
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
