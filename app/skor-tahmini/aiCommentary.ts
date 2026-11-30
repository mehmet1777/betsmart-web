/**
 * AI Commentary Generator - Natural Football Analyst Style
 * Based on R. Sociedad/Sevilla example format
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

function generateScorePredictions(homeExpected: number, awayExpected: number, awayTeam: string): string {
  const homeRounded = Math.round(homeExpected);
  const awayRounded = Math.round(awayExpected);
  
  const scores: string[] = [];
  scores.push(`${homeRounded}-${awayRounded}`);
  
  // Deplasman takımı kazanıyor mu kontrol et
  const isAwayWinning = awayExpected > homeExpected + 0.3;
  
  if (homeExpected >= 1.3 && awayExpected < 0.7) {
    if (homeRounded === 1) scores.push('2-0');
    else if (homeRounded >= 2) scores.push(`${homeRounded + 1}-0`);
  } else if (awayExpected >= 1.3 && homeExpected < 0.7) {
    if (awayRounded === 1) scores.push(`0-2 ${awayTeam}`);
    else if (awayRounded >= 2) scores.push(`0-${awayRounded + 1} ${awayTeam}`);
  } else if (homeExpected >= 1.0 && awayExpected >= 1.0) {
    if (homeExpected > awayExpected + 0.3) {
      scores.push(`${homeRounded + 1}-${awayRounded}`);
    } else if (awayExpected > homeExpected + 0.3) {
      scores.push(`${homeRounded}-${awayRounded + 1} ${awayTeam}`);
    } else {
      scores.push(`${homeRounded + 1}-${awayRounded}`);
      scores.push(`${homeRounded}-${awayRounded + 1}`);
    }
  } else if (homeExpected < 1.0 && awayExpected < 1.0) {
    if (homeExpected > awayExpected) {
      scores.push('1-0');
      if (homeRounded === 0 && awayRounded === 0) scores.push('0-0');
    } else {
      scores.push(`0-1 ${awayTeam}`);
      if (homeRounded === 0 && awayRounded === 0) scores.push('0-0');
    }
  }
  
  if (scores.length === 1) return scores[0];
  if (scores.length === 2) return `${scores[0]} veya ${scores[1]}`;
  return `${scores[0]} veya ${scores[1]}. Alternatif: ${scores[2]}`;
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
    awayExpected
  } = stats;

  const parts: string[] = [];

  // OPENING: Who is stronger? - İSTATİSTİKLERE GÖRE BELİRLE
  const attackDiff = homeAttack - awayAttack;
  const defenseDiff = Math.abs(homeDefense - awayDefense);
  
  // Hücum karşılaştırması
  if (attackDiff >= 0.4) {
    // Ev sahibi hücumda açık ara önde
    parts.push(`**${homeTeam} hücumda daha avantajlı bir görüntü çiziyor.**`);
  } else if (attackDiff <= -0.4) {
    // Deplasman hücumda açık ara önde
    parts.push(`**${awayTeam} hücumda daha avantajlı bir görüntü çiziyor.**`);
  } else if (Math.abs(attackDiff) <= 0.15 && defenseDiff <= 0.3) {
    // Gerçekten benzer (hem hücum hem savunma çok yakın)
    parts.push(`**Her iki takım da hücumda benzer güç dengesi sergiliyor.**`);
  } else {
    // Orta düzey fark - beklenen gole göre karar ver
    if (homeExpected > awayExpected + 0.3) {
      parts.push(`**${homeTeam} hücumda daha avantajlı bir görüntü çiziyor.**`);
    } else if (awayExpected > homeExpected + 0.3) {
      parts.push(`**${awayTeam} hücumda daha avantajlı bir görüntü çiziyor.**`);
    } else {
      parts.push(`**İki takım da dengeli bir karşılaşma için sahaya çıkacak.**`);
    }
  }

  // PARAGRAPH 1: Home attack vs Away defense
  const p1: string[] = [];
  p1.push(`${homeTeam} maç başına ${homeAttack.toFixed(2)} gol atıyor.`);
  
  if (awayDefense >= 1.6) {
    p1.push(
      `${awayTeam}'nın maç başına ${awayDefense.toFixed(2)} gol yemesi, deplasman ekibinin savunmada rakiplerine fazla fırsat verdiğini gösteriyor. ` +
      `Bu nedenle ${homeTeam}'un gol bulması oldukça olası görünüyor.`
    );
  } else if (awayDefense >= 1.3) {
    p1.push(
      `Ancak ${awayTeam}'nın maç başına ${awayDefense.toFixed(2)} gol yemesi, deplasman ekibinin savunmada rakiplerine yeterince fırsat verdiğini gösteriyor. ` +
      `${homeTeam} bu açıkları değerlendirebilir.`
    );
  } else if (awayDefense >= 0.9) {
    p1.push(
      `Ancak ${awayTeam}'nın maç başına yalnızca ${awayDefense.toFixed(2)} gol yemesi, deplasman ekibinin savunmada güçlü olduğunu ve rakiplerine kolay gol fırsatı vermediğini gösteriyor. ` +
      `Bu nedenle ${homeTeam}'ın gol bulması mümkün olsa da karşısında aşılması kolay olmayan bir savunma bulunuyor.`
    );
  } else {
    p1.push(
      `${awayTeam} ise maç başına yalnızca ${awayDefense.toFixed(2)} gol yeyerek deplasmanda oldukça sağlam bir savunma sergiliyor. ` +
      `${homeTeam}'un bu savunmayı aşması kolay olmayacak.`
    );
  }
  
  parts.push(p1.join(' '));

  // PARAGRAPH 2: Away attack vs Home defense
  const p2: string[] = [];
  
  if (awayExpected > homeExpected + 0.3) {
    p2.push(`**${awayTeam}'nın hücum gücü ise ${homeTeam} savunması karşısında önemli bir avantaja sahip.**`);
  } else if (awayExpected < homeExpected - 0.3) {
    p2.push(`**${awayTeam} ise hücumda ${homeTeam} kadar etkili değil.**`);
  } else {
    p2.push(`**${awayTeam}'nın hücum gücü de dikkate değer.**`);
  }
  
  if (awayAttack >= 1.4) {
    p2.push(`${awayTeam} maç başına ${awayAttack.toFixed(2)} gol atarak hücumda etkili bir performans sergiliyor.`);
  } else if (awayAttack >= 1.0) {
    p2.push(`${awayTeam} maç başına ${awayAttack.toFixed(2)} gol atıyor.`);
  } else {
    p2.push(`${awayTeam} maç başına ${awayAttack.toFixed(2)} gol ortalamasıyla hücumda sınırlı bir performans gösteriyor.`);
  }
  
  if (homeDefense >= 1.6) {
    p2.push(
      `${homeTeam} ise maç başına ${homeDefense.toFixed(2)} gol yiyor. Bu yüksek gol yeme ortalaması, ev sahibi ekibin savunmada rakiplerine fazla fırsat verdiğini gösteriyor. ` +
      `${awayTeam}'nın hücum gücü de düşünüldüğünde deplasman ekibinin gol bulması oldukça olası görünüyor.`
    );
  } else if (homeDefense >= 1.3) {
    p2.push(
      `${homeTeam} maç başına ${homeDefense.toFixed(2)} gol yiyor. Bu durum ev sahibi savunmanın rakiplerine fırsat verdiğini gösteriyor ve ${awayTeam} için gol yolları açık olabilir.`
    );
  } else if (homeDefense >= 0.9) {
    p2.push(
      `${homeTeam} ise maç başına ${homeDefense.toFixed(2)} gol yeyerek savunmada dengeli bir görüntü çiziyor. ` +
      `${awayTeam}'nın gol bulması mümkün ancak kolay olmayacak.`
    );
  } else {
    p2.push(
      `${homeTeam} maç başına yalnızca ${homeDefense.toFixed(2)} gol yeyerek savunmada oldukça sağlam bir yapı sergiliyor. ` +
      `${awayTeam}'nın bu savunmayı aşması oldukça zor görünüyor.`
    );
  }
  
  parts.push(p2.join(' '));

  // PARAGRAPH 3: Match flow
  const p3: string[] = [];
  p3.push('**Maçın muhtemel akışı:**');
  
  const diff = homeExpected - awayExpected;
  
  if (diff >= 0.7) {
    p3.push(
      `${homeTeam}'un hücumda daha etkili olduğu, ${awayTeam}'nin ise gol bulmakta zorlanacağı bir karşılaşma beklenebilir. ` +
      `${homeTeam}'un daha sağlam hücum avantajı düşünüldüğünde ev sahibi maçın kontrolünü ele alabilecek konumda. ` +
      `Ancak ${awayTeam}'nin karşılık bulma ihtimali de göz ardı edilmemeli.`
    );
  } else if (diff >= 0.3) {
    p3.push(
      `${homeTeam} ev avantajını kullanarak gol arayacak bir maç beklenebilir. ` +
      `${awayTeam}'nın karşılık verme şansı olsa da ev sahibinin baskısı maçın akışını belirleyebilir.`
    );
  } else if (diff >= -0.3) {
    p3.push(
      `İki takımın da gol arayacağı dengeli bir karşılaşma öngörülüyor. ` +
      `Her iki takımın hücum ve savunma dengesi birbirine yakın olduğundan kontrolün sık sık el değiştirebileceği tempolu bir maç beklenebilir.`
    );
  } else if (diff >= -0.7) {
    p3.push(
      `${awayTeam}'nın hücumda daha etkili olduğu, ${homeTeam}'un ise baskıya rağmen gol bulma konusunda zorluk çekebileceği bir senaryo öngörülüyor. ` +
      `Deplasman ekibinin avantajı maçın akışını şekillendirebilir.`
    );
  } else {
    p3.push(
      `${awayTeam}'nın hücumda daha etkili olduğu, ${homeTeam}'in ise karşılık vermekte zorlanacağı bir karşılaşma beklenebilir. ` +
      `${awayTeam}'nın daha sağlam hücum avantajı düşünüldüğünde deplasman ekibi maçın kontrolünü ele alabilecek konumda. ` +
      `Ancak ${homeTeam}'un gol bulma ihtimali de göz ardı edilmemeli.`
    );
  }
  
  parts.push(p3.join(' '));

  // Score prediction
  const scores = generateScorePredictions(homeExpected, awayExpected, awayTeam);
  parts.push(`**Skor beklentisi:** ${scores}`);

  return parts.join('\n\n');
}
