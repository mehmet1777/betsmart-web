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
    if (homeRounded === 1) {
      scores.push('2-0');
    } else if (homeRounded >= 2) {
      scores.push(`${homeRounded + 1}-0`);
    }
  } else if (awayExpected >= 1.3 && homeExpected < 0.7) {
    // Away strong, home weak
    if (awayRounded === 1) {
      scores.push('0-2');
    } else if (awayRounded >= 2) {
      scores.push(`0-${awayRounded + 1}`);
    }
  } else if (homeExpected >= 1.0 && awayExpected >= 1.0) {
    // Both can score - add alternative
    if (homeExpected > awayExpected + 0.3) {
      scores.push(`${homeRounded + 1}-${awayRounded}`);
    } else if (awayExpected > homeExpected + 0.3) {
      scores.push(`${homeRounded}-${awayRounded + 1}`);
    } else {
      // Very close - add both directions
      scores.push(`${homeRounded + 1}-${awayRounded}`);
      scores.push(`${homeRounded}-${awayRounded + 1}`);
    }
  } else if (homeExpected < 1.0 && awayExpected < 1.0) {
    // Low scoring - add tight alternatives
    if (homeExpected > awayExpected) {
      scores.push('1-0');
      if (homeRounded === 0 && awayRounded === 0) {
        scores.push('0-0');
      }
    } else {
      scores.push('0-1');
      if (homeRounded === 0 && awayRounded === 0) {
        scores.push('0-0');
      }
    }
  }
  
  // Format output naturally
  if (scores.length === 1) {
    return scores[0];
  } else if (scores.length === 2) {
    return `${scores[0]} veya ${scores[1]}`;
  } else {
    return `${scores[0]} veya ${scores[1]}. Alternatif olarak ${scores[2]}`;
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

  // OPENING STATEMENT: Who will score?
  if (homeExpected > 0 && awayExpected > 0 && homeAttack > 0 && awayAttack > 0 && homeDefense > 0 && awayDefense > 0) {
    const homeDiff = homeExpected - awayExpected;
    
    // Create natural opening based on expected goals
    let opening = '';
    
    if (homeDiff >= 0.7) {
      // Clear home advantage
      opening = `${homeTeam}'un gol bulması, ${awayTeam}'nin ise karşılık vermekte zorlanması beklenebilir.`;
    } else if (homeDiff >= 0.3) {
      // Slight home advantage
      opening = `${homeTeam}'un gol bulma şansı ${awayTeam}'a göre daha yüksek görünüyor.`;
    } else if (homeDiff >= -0.3) {
      // Balanced
      opening = `Her iki takımın da gol bulabileceği dengeli bir karşılaşma öngörülüyor.`;
    } else if (homeDiff >= -0.7) {
      // Slight away advantage
      opening = `${awayTeam}'nın deplasmanda gol bulma ihtimali ev sahibine göre daha yüksek.`;
    } else {
      // Clear away advantage
      opening = `${awayTeam}'nın gol bulması, ${homeTeam}'in ise karşılık vermekte zorlanması beklenebilir.`;
    }
    
    parts.push(opening);
    
    // HOME TEAM ANALYSIS: Explain with stats
    const homeAnalysis: string[] = [];
    homeAnalysis.push(`${homeTeam} maç başına ${homeAttack.toFixed(2)} gol atıyor.`);
    
    // Compare with opponent's defense
    if (awayDefense >= 1.5) {
      homeAnalysis.push(`${awayTeam}'nin ${awayDefense.toFixed(2)} gol yeme ortalaması, ev sahibi ekibin gol yollarında değerlendirebileceği savunma açıkları bulunduğunu gösteriyor.`);
    } else if (awayDefense >= 1.0) {
      homeAnalysis.push(`${awayTeam}'nin ${awayDefense.toFixed(2)} gol yeme ortalaması dengeli bir savunma yapısına işaret ediyor, ancak ${homeTeam} ev avantajıyla baskı kurabilir.`);
    } else {
      homeAnalysis.push(`${awayTeam} deplasmanda ${awayDefense.toFixed(2)} gol yeme ortalamasıyla oldukça sağlam bir savunma sergiliyor.`);
    }
    
    parts.push(homeAnalysis.join(' '));
    
    // AWAY TEAM ANALYSIS: Explain with stats
    const awayAnalysis: string[] = [];
    awayAnalysis.push(`Diğer tarafta ${awayTeam}'nin ${awayAttack.toFixed(2)} gol ortalaması`);
    
    if (awayAttack >= 1.3) {
      awayAnalysis.push(`deplasmanda etkili bir hücum gücüne sahip olduklarını gösteriyor.`);
    } else if (awayAttack >= 0.8) {
      awayAnalysis.push(`orta düzeyde bir hücum performansı sergiliyor.`);
    } else {
      awayAnalysis.push(`oldukça düşük.`);
    }
    
    // Compare with home defense
    if (awayAttack < 0.8 && homeDefense <= 1.2) {
      awayAnalysis.push(`${homeTeam}'un savunması maç başına ${homeDefense.toFixed(2)} gol yese de ${awayTeam}'nin bu savunmayı zorlayacak güçlü bir hücum üretimi bulunmuyor.`);
    } else if (homeDefense >= 1.5) {
      awayAnalysis.push(`${homeTeam}'un ${homeDefense.toFixed(2)} gol yeme ortalaması ise ${awayTeam} için fırsatlar yaratabilir.`);
    } else {
      awayAnalysis.push(`${homeTeam}'un savunması maç başına ${homeDefense.toFixed(2)} gol yiyor.`);
    }
    
    parts.push(awayAnalysis.join(' '));
  }

  // MATCH FLOW NARRATIVE + SCORE PREDICTION
  if (homeExpected > 0 && awayExpected > 0) {
    const narrativeParts: string[] = [];
    const diff = homeExpected - awayExpected;
    
    // Match flow description
    narrativeParts.push('**Maçın muhtemel akışı:**');
    
    if (diff >= 0.7) {
      narrativeParts.push(`${homeTeam}'un golü bulduğu, ${awayTeam}'nin beraberlik için zorlandığı ve karşılaşmanın ev sahibi üstünlüğüyle tamamlanabileceği bir senaryo öne çıkıyor.`);
    } else if (diff >= 0.3) {
      narrativeParts.push(`${homeTeam} ev avantajını kullanarak öne geçebilir. ${awayTeam}'nın karşılık verme şansı olsa da kontrolün büyük ölçüde ev sahibinde olması bekleniyor.`);
    } else if (diff >= -0.3) {
      narrativeParts.push(`İki takımın da gol arayacağı, kontrolün sık sık el değiştirebileceği tempolu bir maç beklenebilir. Ev avantajı ${homeTeam}'a küçük bir üstünlük verebilir.`);
    } else if (diff >= -0.7) {
      narrativeParts.push(`${awayTeam}'nın deplasmanda etkili olabileceği, ${homeTeam}'un ise baskıya rağmen gol bulma konusunda zorluk çekebileceği bir senaryo öngörülüyor.`);
    } else {
      narrativeParts.push(`${awayTeam}'nın golü bulduğu, ${homeTeam}'in ise karşılık vermekte zorlandığı ve deplasman takımının üstünlüğüyle sonuçlanabileceği bir maç beklenebilir.`);
    }
    
    parts.push(narrativeParts.join(' '));
    
    // Score prediction
    const scores = generateScorePredictions(homeExpected, awayExpected);
    parts.push(`**Skor beklentisi:** ${scores}`);
  }

  return parts.join('\n\n');
}
