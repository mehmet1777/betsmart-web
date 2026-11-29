/**
 * AI Commentary Generator
 * Generates natural football commentary based on match statistics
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

  let commentary = '';

  // 1. Ev sahibi hücum vs rakip savunma analizi
  const homeScorePotential = awayDefense > 0 ? homeAttack / awayDefense : 0;
  
  if (homeScorePotential > 2.0) {
    commentary += `${homeTeam} hücumda oldukça etkili, özellikle ${awayTeam}'nin savunma zaafları göz önüne alındığında ev sahibinin gol bulma potansiyeli çok yüksek. `;
  } else if (homeScorePotential > 1.5) {
    commentary += `${homeTeam} hücumda avantajlı görünüyor. ${awayTeam}'nin savunması bu hücum gücüne karşı zorluk çekebilir. `;
  } else if (homeScorePotential > 1.2) {
    commentary += `${homeTeam} hücumda vasat bir performans sergiliyor ancak ${awayTeam}'nin savunma yapısı gol fırsatlarına kapı açabilir. `;
  } else if (homeScorePotential < 0.8) {
    commentary += `${homeTeam} hücumda çok üretken görünmüyor. ${awayTeam}'nin güçlü savunması da ev sahibinin gol bulmasını daha da zorlaştırıyor. `;
  } else {
    commentary += `${homeTeam}'in hücum gücü ile ${awayTeam}'nin savunma yapısı dengeli görünüyor. `;
  }

  // 2. Deplasman hücum vs ev sahibi savunma analizi
  const awayScorePotential = homeDefense > 0 ? awayAttack / homeDefense : 0;
  
  commentary += '\n\n';
  
  if (awayScorePotential > 2.0) {
    commentary += `${awayTeam} ise hücumda çok daha etkili. ${homeTeam}'ün savunma problemleri deplasman takımına önemli fırsatlar sunabilir. `;
  } else if (awayScorePotential > 1.5) {
    commentary += `${awayTeam} hücumda etkili ve ${homeTeam}'ün savunma zaafları deplasman gollerine kapı açabilir. `;
  } else if (awayScorePotential > 1.2) {
    commentary += `${awayTeam} orta seviyede bir hücum gücüne sahip ve ${homeTeam}'ün savunmasından yararlanabilir. `;
  } else if (awayScorePotential < 0.8) {
    commentary += `${awayTeam} hücumda zayıf kalıyor ve ${homeTeam}'ün savunması da bu durumu zorlaştırıyor. `;
  } else {
    commentary += `${awayTeam}'nın hücum yapısı ile ${homeTeam}'ün savunması dengede. `;
  }

  // 3. Dikkat çeken nokta
  commentary += '\n\n';
  
  if (Math.abs(homeScorePotential - awayScorePotential) < 0.3) {
    commentary += 'İki takım da birbirlerine karşı benzer gol bulma potansiyeline sahip. ';
  } else if (homeScorePotential > awayScorePotential * 1.3) {
    commentary += `Benim dikkatimi çeken nokta ev sahibinin gol bulma potansiyelinin deplasmana göre belirgin şekilde daha yüksek olması. `;
  } else if (awayScorePotential > homeScorePotential * 1.3) {
    commentary += `Dikkat çekici nokta ${awayTeam}'nin gol bulma ihtimalinin ev sahibinden daha yüksek olması. `;
  }

  // 4. Yüksek skor / 4+ gol riski
  if (totalExpected > 3.5) {
    if (homeDefense > 1.5 && awayDefense > 1.5) {
      commentary += 'Her iki takımın da savunma sorunları var, bu da yüksek skorlu bir maç beklentisini güçlendiriyor. ';
    } else {
      commentary += 'Mevcut veriler yüksek skorlu bir karşılaşma olasılığını destekliyor. ';
    }
  } else if (totalExpected > 3.0) {
    commentary += '4+ gol riski göz ardı edilmemeli, özellikle maçın açılması durumunda. ';
  } else if (totalExpected < 2.0) {
    commentary += 'Mevcut veriler düşük skorlu bir maç beklentisini işaret ediyor. ';
  } else if (totalExpected < 2.5) {
    commentary += 'Genel olarak yüksek skorlu bir maç beklentisi veriler tarafından güçlü şekilde desteklenmiyor. ';
  }

  // 5. İlk yarı analizi (eğer veri varsa)
  if (firstHalfTotalExpected !== undefined && firstHalfTotalExpected > 0) {
    commentary += '\n\n';
    
    if (firstHalfTotalExpected < 1.0) {
      commentary += 'İlk yarıda çok az gol bekleniyor. Maç muhtemelen ikinci yarıda açılacak. ';
    } else if (firstHalfTotalExpected < 1.5) {
      commentary += 'İlk yarı düşük tempolu geçebilir. İkinci yarıda daha fazla gol beklentisi var. ';
    } else if (firstHalfTotalExpected > 2.0) {
      commentary += 'İlk yarıdan itibaren tempolu bir maç bekleniyor. ';
    } else {
      commentary += 'İlk yarı dengeli bir görüntü çizebilir. ';
    }

    // İlk yarı hücum-savunma dengesi
    if (firstHalfHomeAttack && firstHalfAwayDefense) {
      const firstHalfHomeP = firstHalfAwayDefense > 0 ? firstHalfHomeAttack / firstHalfAwayDefense : 0;
      if (firstHalfHomeP > 1.5) {
        commentary += `${homeTeam}'in ilk yarıda erken gol arama ihtimali yüksek. `;
      }
    }
    
    if (firstHalfAwayAttack && firstHalfHomeDefense) {
      const firstHalfAwayP = firstHalfHomeDefense > 0 ? firstHalfAwayAttack / firstHalfHomeDefense : 0;
      if (firstHalfAwayP > 1.5) {
        commentary += `${awayTeam} ilk yarıda etkili olabilir. `;
      }
    }
  }

  return commentary.trim();
}
