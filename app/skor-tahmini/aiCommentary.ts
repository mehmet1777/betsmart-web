/**
 * AI Commentary Generator - Natural football analyst style
 */

/**
 * Poisson probability mass function
 */
function poissonPMF(k: number, lambda: number): number {
  if (lambda <= 0) return 0;
  let result = Math.exp(-lambda);
  for (let i = 1; i <= k; i++) {
    result *= lambda / i;
  }
  return result;
}

/**
 * Calculate probability of 0-3 goals using Poisson distribution
 */
function probabilityOf0to3Goals(lambda: number): number {
  return poissonPMF(0, lambda) + poissonPMF(1, lambda) + poissonPMF(2, lambda) + poissonPMF(3, lambda);
}

/**
 * Calculate probability of 4+ goals using Poisson distribution
 */
function probabilityOf4PlusGoals(lambda: number): number {
  return 1 - probabilityOf0to3Goals(lambda);
}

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

  // Total expected + 0-3 goal criteria + 4+ goal risk (with Poisson probabilities)
  if (totalExpected > 0) {
    const prob0to3 = probabilityOf0to3Goals(totalExpected);
    const prob4plus = probabilityOf4PlusGoals(totalExpected);
    
    overallParts.push(
      `Toplam ${totalExpected.toFixed(1)} gol bekleniyor. ` +
      `0-3 gol olasılığı %${(prob0to3 * 100).toFixed(0)}, 4+ gol riski %${(prob4plus * 100).toFixed(0)}.`
    );
    
    // Additional context if both defenses are weak
    if (totalExpected > 3.3 && homeDefense >= 1.3 && awayDefense >= 1.3) {
      overallParts.push(
        `Her iki takım da savunmada sorunlu (${homeTeam} ${homeDefense.toFixed(1)}, ${awayTeam} ${awayDefense.toFixed(1)} gol/maç yiyor).`
      );
    }
  }

  if (overallParts.length > 0) {
    parts.push(overallParts.join(' '));
  }

  // PARAGRAPH 4 (Optional): First half analysis
  if (firstHalfTotalExpected && firstHalfTotalExpected > 0 && totalExpected > 0) {
    const secondHalf = totalExpected - firstHalfTotalExpected;
    
    parts.push(
      `İlk yarı ${firstHalfTotalExpected.toFixed(1)} gol, ikinci yarıya kalan beklenti ${secondHalf.toFixed(1)} gol.`
    );
    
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
