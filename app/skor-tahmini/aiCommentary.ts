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

/**
 * Generate score predictions based on expected goals
 */
function generateScorePredictions(homeExpected: number, awayExpected: number): string {
  // Round to nearest realistic score
  const homeRounded = Math.round(homeExpected);
  const awayRounded = Math.round(awayExpected);
  
  const scores: string[] = [];
  
  // Main prediction
  scores.push(`${homeRounded}-${awayRounded}`);
  
  // Add variations based on expected values
  if (homeExpected >= 1.3 && awayExpected < 0.7) {
    // Home strong, away weak - add clean sheet variation
    if (homeRounded === 1) scores.push('2-0');
    else if (homeRounded >= 2) scores.push(`${homeRounded + 1}-0`);
  } else if (awayExpected >= 1.3 && homeExpected < 0.7) {
    // Away strong, home weak
    if (awayRounded === 1) scores.push('0-2');
    else if (awayRounded >= 2) scores.push(`0-${awayRounded + 1}`);
  } else if (homeExpected >= 1.0 && awayExpected >= 1.0) {
    // Both can score - add alternative
    if (homeExpected > awayExpected) {
      scores.push(`${homeRounded + 1}-${awayRounded}`);
    } else {
      scores.push(`${homeRounded}-${awayRounded + 1}`);
    }
  } else if (homeExpected < 1.0 && awayExpected < 1.0) {
    // Low scoring - add 0-0 or 1-0 alternatives
    if (homeExpected > awayExpected) {
      scores.push('1-0');
    } else {
      scores.push('0-1');
    }
  }
  
  // Add one more alternative if match is close
  const diff = Math.abs(homeExpected - awayExpected);
  if (diff < 0.5 && scores.length < 3) {
    if (homeExpected >= 0.8 && awayExpected >= 0.8) {
      scores.push(`${homeRounded}-${awayRounded === 0 ? 1 : awayRounded - 1}`);
    }
  }
  
  // Format output
  if (scores.length === 1) {
    return scores[0];
  } else if (scores.length === 2) {
    return `${scores[0]} veya ${scores[1]}`;
  } else {
    return `${scores[0]} veya ${scores[1]}. Alternatif: ${scores[2]}`;
  }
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

  // STORY PART 1: Home team's goal-scoring potential
  if (homeExpected > 0 && homeAttack > 0 && awayDefense > 0) {
    const diff = homeAttack - awayDefense;
    
    if (homeExpected >= 1.3) {
      // High home expected - explain WHY they will score
      if (diff >= 0.5) {
        parts.push(
          `**${homeTeam}'un gol bulması oldukça olası görünüyor.** ` +
          `Ev sahibi maç başına ${homeAttack.toFixed(1)} gol üretirken, ${awayTeam} deplasmanda ${awayDefense.toFixed(1)} gol yiyor. ` +
          `${awayTeam}'nin savunma yapısı, ${homeTeam}'un hücum gücüne karşı yeterli direnci gösteremeyebilir.`
        );
      } else {
        parts.push(
          `**${homeTeam}'un gol bulma ihtimali yüksek.** ` +
          `${homeAttack.toFixed(1)} gol ortalamasıyla ev avantajını kullanabilir. ` +
          `${awayTeam} deplasmanda ${awayDefense.toFixed(1)} gol yese de ${homeTeam}'un hücum hattı baskı kurabilir.`
        );
      }
    } else if (homeExpected >= 0.8) {
      // Medium home expected
      if (diff >= 0.3) {
        parts.push(
          `**${homeTeam} gol arayışında olacak.** ` +
          `Maç başına ${homeAttack.toFixed(1)} gol üreten ev sahibi, ${awayDefense.toFixed(1)} gol yiyen ${awayTeam} savunmasına karşı pozisyonlar yakalayabilir.`
        );
      } else if (diff <= -0.3) {
        parts.push(
          `**${homeTeam}'un gol bulması kolay olmayabilir.** ` +
          `${awayTeam} deplasmanda sadece ${awayDefense.toFixed(1)} gol yiyor. ` +
          `${homeTeam}'in ${homeAttack.toFixed(1)} gol ortalaması bu savunmayı zorlamak için yeterli mi soru işareti.`
        );
      } else {
        parts.push(
          `**${homeTeam}'un gol bulup bulamayacağı kritik.** ` +
          `${homeAttack.toFixed(1)} gol ortalamasıyla orta düzeyde hücum gücüne sahip. ` +
          `${awayTeam}'nin ${awayDefense.toFixed(1)} gol yeme ortalaması da dengeli bir savunma yapısı gösteriyor.`
        );
      }
    } else {
      // Low home expected
      parts.push(
        `**${homeTeam}'un gol üretmekte zorlanması beklenebilir.** ` +
        `Maç başına sadece ${homeAttack.toFixed(1)} gol atan ev sahibi, hücumda çok etkili değil. ` +
        (awayDefense <= 1.0 
          ? `${awayTeam}'nin ${awayDefense.toFixed(1)} gol yeme ortalamasıyla sağlam savunması da bunu zorlaştırıyor.`
          : `${awayTeam} ${awayDefense.toFixed(1)} gol yese de ${homeTeam}'un hücum zayıflığı gol bulmayı zorlaştırabilir.`)
      );
    }
  }

  // STORY PART 2: Away team's goal-scoring potential
  if (awayExpected > 0 && awayAttack > 0 && homeDefense > 0) {
    const diff = awayAttack - homeDefense;
    
    if (awayExpected >= 1.3) {
      // High away expected
      if (diff >= 0.5) {
        parts.push(
          `**Diğer tarafta ${awayTeam}'nın gol bulma şansı yüksek.** ` +
          `Deplasmanda ${awayAttack.toFixed(1)} gol ortalamasıyla etkili bir hücum gücüne sahipler. ` +
          `${homeTeam} evinde ${homeDefense.toFixed(1)} gol yediğine göre ${awayTeam} için gol fırsatları doğabilir.`
        );
      } else {
        parts.push(
          `**${awayTeam} deplasmanda gol arayacak.** ` +
          `${awayAttack.toFixed(1)} gol ortalamasıyla dışarıda da üretken. ` +
          `${homeTeam}'ün ${homeDefense.toFixed(1)} gol yeme ortalaması karşısında pozisyon bulabilirler.`
        );
      }
    } else if (awayExpected >= 0.8) {
      // Medium away expected
      if (diff >= 0.3) {
        parts.push(
          `**${awayTeam}'nın karşılık bulma ihtimali var.** ` +
          `${awayAttack.toFixed(1)} gol ortalamasıyla deplasmanda gol üretebiliyor. ` +
          `${homeTeam}'ün ${homeDefense.toFixed(1)} gol yeme ortalaması onlara fırsat verebilir.`
        );
      } else if (diff <= -0.3) {
        parts.push(
          `**${awayTeam}'nın gol bulması zor görünüyor.** ` +
          `Deplasmanda ${awayAttack.toFixed(1)} gol ortalamasıyla hücum gücü sınırlı. ` +
          (homeDefense <= 1.0
            ? `${homeTeam}'ün ${homeDefense.toFixed(1)} gol yeme ortalamasıyla sağlam savunması da bunu zorlaştırıyor.`
            : `${homeTeam} ${homeDefense.toFixed(1)} gol yese de ${awayTeam}'ın hücum zayıflığı gol bulmayı engelleyebilir.`)
        );
      } else {
        parts.push(
          `**${awayTeam} için gol bulmak kolay olmayabilir.** ` +
          `${awayAttack.toFixed(1)} gol ortalamasıyla orta düzeyde hücum. ` +
          `${homeTeam}'ün ${homeDefense.toFixed(1)} gol yeme ortalaması dengeli bir savunma gösteriyor.`
        );
      }
    } else {
      // Low away expected
      parts.push(
        `**${awayTeam}'nın gol bulması oldukça zor.** ` +
        `Deplasmanda maç başına sadece ${awayAttack.toFixed(1)} gol üreten takım hücumda etkisiz. ` +
        (homeDefense <= 1.2
          ? `${homeTeam}'ün ${homeDefense.toFixed(1)} gol yeme ortalamasıyla sağlam savunması karşısında gol yolları dar.`
          : `${homeTeam} ${homeDefense.toFixed(1)} gol yese de ${awayTeam}'ın hücum performansı çok düşük.`)
      );
    }
  }

  // STORY PART 3: Match narrative and score expectation
  const storyParts: string[] = [];

  if (homeExpected > 0 && awayExpected > 0) {
    const diff = homeExpected - awayExpected;
    
    // Determine match narrative based on expected goals
    if (diff >= 0.7) {
      // Clear home advantage
      storyParts.push(
        `**Maçın muhtemel akışı:** ${homeTeam}'un golü bulduğu, ${awayTeam}'nin ` +
        `beraberlik için zorlandığı ve karşılaşmanın ev sahibi üstünlüğüyle tamamlanabileceği bir senaryo öne çıkıyor.`
      );
    } else if (diff >= 0.3) {
      // Slight home advantage
      storyParts.push(
        `**Maçın muhtemel akışı:** ${homeTeam} ev avantajını kullanarak öne geçebilir. ` +
        `${awayTeam}'nın karşılık verme ihtimali olsa da ev sahibinin kontrolünde bir maç beklenebilir.`
      );
    } else if (diff >= -0.3) {
      // Balanced match
      storyParts.push(
        `**Maçın muhtemel akışı:** İki takım da gol bulma ihtimaline sahip dengeli bir maç öngörülüyor. ` +
        `Ev avantajı ${homeTeam}'a hafif üstünlük verebilir ancak ${awayTeam} de puan alabilir.`
      );
    } else if (diff >= -0.7) {
      // Slight away advantage
      storyParts.push(
        `**Maçın muhtemel akışı:** ${awayTeam} deplasmanda etkili olabilir. ` +
        `${homeTeam}'un ev sahasında direnci olsa da deplasman ekibinin golüne daha sık tanık olabiliriz.`
      );
    } else {
      // Clear away advantage
      storyParts.push(
        `**Maçın muhtemel akışı:** ${awayTeam}'nın deplasmanda baskın bir performans gösterebileceği, ` +
        `${homeTeam}'un ise gol bulmakta zorlanabileceği bir maç senaryosu öne çıkıyor.`
      );
    }
  }

  // Add Poisson probabilities
  if (totalExpected > 0) {
    const prob0to3 = probabilityOf0to3Goals(totalExpected);
    const prob4plus = probabilityOf4PlusGoals(totalExpected);
    
    storyParts.push(
      `Toplam ${totalExpected.toFixed(1)} gol bekleniyor (0-3 gol olasılığı %${(prob0to3 * 100).toFixed(0)}, 4+ gol riski %${(prob4plus * 100).toFixed(0)}).`
    );
  }

  // Score prediction based on expected goals
  if (homeExpected > 0 && awayExpected > 0) {
    const scores = generateScorePredictions(homeExpected, awayExpected);
    storyParts.push(`**Skor beklentisi:** ${scores}`);
  }

  if (storyParts.length > 0) {
    parts.push(storyParts.join(' '));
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
