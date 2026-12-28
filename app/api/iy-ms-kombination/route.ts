import { NextResponse } from 'next/server';

interface Prediction {
  match_uuid: string;
  home_team: string;
  away_team: string;
  league: string;
  datetime: string;
  home_expected_goal?: number;
  away_expected_goal?: number;
  first_half_home_expected?: number;
  first_half_away_expected?: number;
  predicted_scores?: string[];
}

interface ScoreCombination {
  iy_score: string;
  ms_score: string;
  weight: number;
}

interface Coupon {
  id: number;
  owner: 'mine' | 'partner';
  match1: { iy: string; ms: string };
  match2: { iy: string; ms: string };
}

export async function POST(request: Request) {
  try {
    const { matches, couponCount = 10 } = await request.json();

    if (!Array.isArray(matches) || matches.length !== 2) {
      return NextResponse.json({ error: 'Tam olarak 2 maç seçmelisiniz' }, { status: 400 });
    }
    if (![10, 15, 20].includes(couponCount)) {
      return NextResponse.json({ error: 'Geçersiz kupon sayısı' }, { status: 400 });
    }

    const [match1, match2] = matches as Prediction[];
    if (!match1?.match_uuid || !match2?.match_uuid || match1.match_uuid === match2.match_uuid) {
      return NextResponse.json({ error: 'Birbirinden farklı iki maç seçmelisiniz' }, { status: 400 });
    }

    const match1Combos = generateScoreCombinations(match1);
    const match2Combos = generateScoreCombinations(match2);
    const coupons = createCoupons(match1Combos, match2Combos, couponCount * 2);

    return NextResponse.json({
      success: true,
      coupons,
      match1: { home: match1.home_team, away: match1.away_team, time: match1.datetime },
      match2: { home: match2.home_team, away: match2.away_team, time: match2.datetime },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Kombinasyon oluşturulamadı';
    console.error('Kombinasyon API error:', error);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

function parseScore(score: unknown): [number, number] | null {
  if (typeof score !== 'string') return null;
  const match = score.trim().match(/^(\d{1,2})\s*-\s*(\d{1,2})$/);
  if (!match) return null;
  const home = Number(match[1]);
  const away = Number(match[2]);
  if (home > 10 || away > 10) return null;
  return [home, away];
}

function poissonProbability(goals: number, expected: number): number {
  if (goals < 0 || !Number.isInteger(goals) || expected < 0 || !Number.isFinite(expected)) return 0;
  if (expected === 0) return goals === 0 ? 1 : 0;

  let factorial = 1;
  for (let n = 2; n <= goals; n += 1) factorial *= n;
  return Math.exp(-expected) * (expected ** goals) / factorial;
}

function numberOrUndefined(value: unknown): number | undefined {
  const number = Number(value);
  return value !== null && value !== undefined && Number.isFinite(number) && number >= 0
    ? number
    : undefined;
}

/**
 * Keep the model's existing full-time score candidates, then rank compatible
 * halftime scores using first-half and remaining-match expected goals.
 */
function generateScoreCombinations(match: Prediction): ScoreCombination[] {
  const uniqueScores = Array.from(new Set(
    (Array.isArray(match.predicted_scores) ? match.predicted_scores : [])
      .map((score) => typeof score === 'string' ? score.trim() : '')
      .filter((score) => parseScore(score) !== null)
  ));

  if (uniqueScores.length === 0) {
    throw new Error(`${match.home_team} - ${match.away_team} için skor tahmini bulunamadı`);
  }

  const firstScore = parseScore(uniqueScores[0])!;
  const suppliedHomeExpected = numberOrUndefined(match.home_expected_goal);
  const suppliedAwayExpected = numberOrUndefined(match.away_expected_goal);
  const homeExpected = suppliedHomeExpected && suppliedHomeExpected > 0
    ? suppliedHomeExpected : Math.max(firstScore[0], 0.7);
  const awayExpected = suppliedAwayExpected && suppliedAwayExpected > 0
    ? suppliedAwayExpected : Math.max(firstScore[1], 0.7);
  const suppliedFirstHalfHome = numberOrUndefined(match.first_half_home_expected);
  const suppliedFirstHalfAway = numberOrUndefined(match.first_half_away_expected);

  // If the first-half model is absent, use the existing 45% fallback. Keep a
  // small second-half expectation when the two source models disagree.
  const firstHalfHome = Math.min(suppliedFirstHalfHome && suppliedFirstHalfHome > 0
    ? suppliedFirstHalfHome : homeExpected * 0.45, homeExpected * 0.9);
  const firstHalfAway = Math.min(suppliedFirstHalfAway && suppliedFirstHalfAway > 0
    ? suppliedFirstHalfAway : awayExpected * 0.45, awayExpected * 0.9);
  const secondHalfHome = Math.max(homeExpected - firstHalfHome, homeExpected * 0.1);
  const secondHalfAway = Math.max(awayExpected - firstHalfAway, awayExpected * 0.1);

  const combinations: ScoreCombination[] = [];
  for (const msScore of uniqueScores) {
    const finalScore = parseScore(msScore)!;
    for (let iyHome = 0; iyHome <= finalScore[0]; iyHome += 1) {
      for (let iyAway = 0; iyAway <= finalScore[1]; iyAway += 1) {
        // Exact halftime score, followed by the goals needed to reach the
        // model's full-time score. This also prevents impossible score paths.
        const weight =
          poissonProbability(iyHome, firstHalfHome) *
          poissonProbability(iyAway, firstHalfAway) *
          poissonProbability(finalScore[0] - iyHome, secondHalfHome) *
          poissonProbability(finalScore[1] - iyAway, secondHalfAway);

        if (weight > 0) {
          combinations.push({ iy_score: `${iyHome}-${iyAway}`, ms_score: msScore, weight });
        }
      }
    }
  }

  return combinations.sort((a, b) => b.weight - a.weight);
}

function createCoupons(
  match1Combos: ScoreCombination[],
  match2Combos: ScoreCombination[],
  totalCoupons: number,
) {
  const allCoupons = match1Combos.flatMap((match1) =>
    match2Combos.map((match2) => ({
      match1: { iy: match1.iy_score, ms: match1.ms_score },
      match2: { iy: match2.iy_score, ms: match2.ms_score },
      weight: match1.weight * match2.weight,
    }))
  ).sort((a, b) => b.weight - a.weight);

  const selected: typeof allCoupons = [];
  const seen = new Set<string>();
  const msPairCounts = new Map<string, number>();
  const maxSameMsPair = 3;

  for (const coupon of allCoupons) {
    if (selected.length >= totalCoupons) break;
    const signature = `${coupon.match1.iy}/${coupon.match1.ms}|${coupon.match2.iy}/${coupon.match2.ms}`;
    if (seen.has(signature)) continue;

    const msPair = `${coupon.match1.ms}|${coupon.match2.ms}`;
    const count = msPairCounts.get(msPair) ?? 0;
    if (count >= maxSameMsPair) continue;

    selected.push(coupon);
    seen.add(signature);
    msPairCounts.set(msPair, count + 1);
  }

  // If the cap limited the pool, fill remaining places with the next unique
  // highest-ranked outcomes so the selected coupon count stays predictable.
  if (selected.length < totalCoupons) {
    for (const coupon of allCoupons) {
      if (selected.length >= totalCoupons) break;
      const signature = `${coupon.match1.iy}/${coupon.match1.ms}|${coupon.match2.iy}/${coupon.match2.ms}`;
      if (seen.has(signature)) continue;
      selected.push(coupon);
      seen.add(signature);
    }
  }

  if (selected.length < totalCoupons) {
    throw new Error(`Yalnızca ${selected.length} farklı İY/MS kuponu üretilebildi; daha az kupon seçin.`);
  }

  // Alternate the highest-ranked tickets between both people so each gets a
  // comparable share of the strongest available combinations.
  const mine: Coupon[] = [];
  const partner: Coupon[] = [];
  selected.forEach((coupon, index) => {
    const owner = index % 2 === 0 ? 'mine' : 'partner';
    const destination = owner === 'mine' ? mine : partner;
    destination.push({
      id: destination.length + 1,
      owner,
      match1: coupon.match1,
      match2: coupon.match2,
    });
  });

  return { mine, partner, all: [...mine, ...partner] };
}
