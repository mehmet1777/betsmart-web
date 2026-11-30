/**
 * BetSmart İY/MS Kombinasyon Hesaplama Motoru
 * 
 * İki maçın HT/FT senaryolarını birleştirerek en yüksek olasılıklı
 * kombinasyonları hesaplar ve iki kişi arasında dengeli dağıtır.
 */

import { calculateHTFTScenarios, type HalfTimeFullTimeScenario } from './scorePredictor';

export interface MatchData {
  match_uuid: string;
  home_team: string;
  away_team: string;
  league: string;
  datetime: string;
  home_expected_goal: number;
  away_expected_goal: number;
  first_half_home_expected: number;
  first_half_away_expected: number;
}

export interface Coupon {
  couponNumber: number;
  match1Name: string;
  match1HT: string;
  match1FT: string;
  match2Name: string;
  match2HT: string;
  match2FT: string;
  combinedProbability: number;
  assignedTo: 'person1' | 'person2';
}

export interface CombinationResult {
  allCoupons: Coupon[];
  person1Coupons: Coupon[];
  person2Coupons: Coupon[];
  person1TotalProbability: number;
  person2TotalProbability: number;
  match1: MatchData;
  match2: MatchData;
}

/**
 * İki maçın kombinasyonlarını hesapla
 */
export function calculateCombinations(
  match1: MatchData,
  match2: MatchData
): CombinationResult {
  // Her iki maçın HT/FT senaryolarını al
  const match1Scenarios = calculateHTFTScenarios(
    match1.home_expected_goal,
    match1.away_expected_goal,
    match1.first_half_home_expected,
    match1.first_half_away_expected
  );

  const match2Scenarios = calculateHTFTScenarios(
    match2.home_expected_goal,
    match2.away_expected_goal,
    match2.first_half_home_expected,
    match2.first_half_away_expected
  );

  // Veri yetersizse boş döndür
  if (match1Scenarios.scenarios.length === 0 || match2Scenarios.scenarios.length === 0) {
    return {
      allCoupons: [],
      person1Coupons: [],
      person2Coupons: [],
      person1TotalProbability: 0,
      person2TotalProbability: 0,
      match1,
      match2
    };
  }

  // Tüm kombinasyonları oluştur
  const allCombinations: Array<{
    m1Scenario: HalfTimeFullTimeScenario;
    m2Scenario: HalfTimeFullTimeScenario;
    combinedProb: number;
  }> = [];

  for (const m1Scenario of match1Scenarios.scenarios) {
    for (const m2Scenario of match2Scenarios.scenarios) {
      // Birleşik olasılık: Her iki senaryonun olasılıklarının çarpımı
      const combinedProb = m1Scenario.combinedProbability * m2Scenario.combinedProbability;
      
      allCombinations.push({
        m1Scenario,
        m2Scenario,
        combinedProb
      });
    }
  }

  // Olasılığa göre sırala (büyükten küçüğe)
  allCombinations.sort((a, b) => b.combinedProb - a.combinedProb);

  // En yüksek 20 kombinasyonu al
  const top20 = allCombinations.slice(0, 20);

  // Kuponları oluştur
  const coupons: Coupon[] = top20.map((combo, index) => ({
    couponNumber: index + 1,
    match1Name: `${match1.home_team} - ${match1.away_team}`,
    match1HT: `${combo.m1Scenario.htHome}-${combo.m1Scenario.htAway}`,
    match1FT: `${combo.m1Scenario.ftHome}-${combo.m1Scenario.ftAway}`,
    match2Name: `${match2.home_team} - ${match2.away_team}`,
    match2HT: `${combo.m2Scenario.htHome}-${combo.m2Scenario.htAway}`,
    match2FT: `${combo.m2Scenario.ftHome}-${combo.m2Scenario.ftAway}`,
    combinedProbability: combo.combinedProb,
    assignedTo: 'person1' // Geçici, dağıtım algoritması güncelleyecek
  }));

  // Kuponları dengeli dağıt
  const distributed = distributeBalanced(coupons);

  return distributed;
}

/**
 * Kuponları iki kişi arasında dengeli dağıt
 * 
 * Algoritma: Alternatif seçim yöntemi
 * - En yüksek olasılıklı kupon: Kişi 1
 * - 2. ve 3. en yüksek: Kişi 2
 * - 4. ve 5. en yüksek: Kişi 1
 * - Bu şekilde devam eder
 * 
 * Bu yöntem her iki tarafa da yüksek, orta ve düşük olasılıklı
 * kuponları dengeli şekilde dağıtır.
 */
function distributeBalanced(coupons: Coupon[]): CombinationResult {
  if (coupons.length !== 20) {
    throw new Error('Exactly 20 coupons required for distribution');
  }

  // Zaten olasılığa göre sıralanmış durumda
  const person1Indices: number[] = [];
  const person2Indices: number[] = [];

  // Alternatif 1-2-2 dağılımı
  let currentPerson: 1 | 2 = 1;
  let consecutiveCount = 0;
  const maxConsecutive = { 1: 1, 2: 2 };

  for (let i = 0; i < 20; i++) {
    if (currentPerson === 1) {
      person1Indices.push(i);
      consecutiveCount++;
      
      if (consecutiveCount >= maxConsecutive[1]) {
        currentPerson = 2;
        consecutiveCount = 0;
      }
    } else {
      person2Indices.push(i);
      consecutiveCount++;
      
      if (consecutiveCount >= maxConsecutive[2]) {
        currentPerson = 1;
        consecutiveCount = 0;
      }
    }
  }

  // Her iki tarafa da tam 10 kupon vermek için ayarlama yap
  while (person1Indices.length > 10) {
    const movedIndex = person1Indices.pop()!;
    person2Indices.push(movedIndex);
  }
  
  while (person2Indices.length > 10) {
    const movedIndex = person2Indices.pop()!;
    person1Indices.push(movedIndex);
  }

  // Kuponları ata
  coupons.forEach((coupon, index) => {
    if (person1Indices.includes(index)) {
      coupon.assignedTo = 'person1';
    } else {
      coupon.assignedTo = 'person2';
    }
  });

  const person1Coupons = coupons.filter(c => c.assignedTo === 'person1');
  const person2Coupons = coupons.filter(c => c.assignedTo === 'person2');

  // Toplam olasılıkları hesapla
  const person1TotalProbability = person1Coupons.reduce((sum, c) => sum + c.combinedProbability, 0);
  const person2TotalProbability = person2Coupons.reduce((sum, c) => sum + c.combinedProbability, 0);

  // Match verilerini al (ilk kupondan)
  const match1 = {
    match_uuid: '',
    home_team: coupons[0].match1Name.split(' - ')[0],
    away_team: coupons[0].match1Name.split(' - ')[1],
    league: '',
    datetime: '',
    home_expected_goal: 0,
    away_expected_goal: 0,
    first_half_home_expected: 0,
    first_half_away_expected: 0
  } as MatchData;

  const match2 = {
    match_uuid: '',
    home_team: coupons[0].match2Name.split(' - ')[0],
    away_team: coupons[0].match2Name.split(' - ')[1],
    league: '',
    datetime: '',
    home_expected_goal: 0,
    away_expected_goal: 0,
    first_half_home_expected: 0,
    first_half_away_expected: 0
  } as MatchData;

  return {
    allCoupons: coupons,
    person1Coupons,
    person2Coupons,
    person1TotalProbability,
    person2TotalProbability,
    match1,
    match2
  };
}

/**
 * Benzersiz paylaşım kodu oluştur
 */
export function generateShareCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let code = '';
  
  for (let i = 0; i < 12; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  
  return code;
}

/**
 * Olasılık formatla
 */
export function formatProbability(probability: number): string {
  return `${(probability * 100).toFixed(2)}`;
}
