export type GoalFavorite = 'home' | 'away' | 'draw';

export type GoalProfileCalculation = {
  selectedHomeAttack: number;
  selectedAwayAttack: number;
  homeAttackSource: 'recent' | 'season' | 'blend';
  awayAttackSource: 'recent' | 'season' | 'blend';
  selectedHomeConceded: number;
  selectedAwayConceded: number;
  homeConcededSource: 'recent' | 'season' | 'blend' | 'attack-offset';
  awayConcededSource: 'recent' | 'season' | 'blend' | 'attack-offset';
  homeConcededAttackOffset: number;
  awayConcededAttackOffset: number;
  defenceGap: number;
  homeExpectedGoal: number;
  awayExpectedGoal: number;
  favorite: GoalFavorite;
};

export type GoalProfile = {
  home_attack?: number | null;
  home_defense?: number | null;
  away_attack?: number | null;
  away_defense?: number | null;
  season_home_attack?: number | null;
  season_home_defense?: number | null;
  season_away_attack?: number | null;
  season_away_defense?: number | null;
};

const DRAW_PRESSURE_GAP = 0.3;
const RATE_SEASON_BLEND_GAP = 0.2;

// Keep the live badge and visible calculation aligned with backend/score_prediction_analyzer.py.
export function getGoalProfileCalculation(profile: GoalProfile): GoalProfileCalculation | null {
  const form = [profile.home_attack, profile.home_defense, profile.away_attack, profile.away_defense];
  const season = [profile.season_home_attack, profile.season_home_defense,
    profile.season_away_attack, profile.season_away_defense];
  const valid = (values: (number | null | undefined)[]) => values.every(
    (value) => typeof value === 'number' && Number.isFinite(value) && value >= 0,
  );
  if (!valid(form)) return null;
  const [formHomeAttack, formHomeConceded, formAwayAttack, formAwayConceded] = form as number[];
  const seasonRate = (index: number) => {
    const value = season[index];
    return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
  };
  const seasonHomeAttack = seasonRate(0);
  const seasonHomeConceded = seasonRate(1);
  const seasonAwayAttack = seasonRate(2);
  const seasonAwayConceded = seasonRate(3);
  if (!(form as number[]).some((value) => value > 0)) return null;

  let homeAttack: number;
  let awayAttack: number;
  let homeAttackSource: GoalProfileCalculation['homeAttackSource'];
  let awayAttackSource: GoalProfileCalculation['awayAttackSource'];
  if (Math.abs(formHomeAttack - formAwayAttack) <= DRAW_PRESSURE_GAP) {
    homeAttack = formHomeAttack;
    awayAttack = formAwayAttack;
    homeAttackSource = 'recent';
    awayAttackSource = 'recent';
  } else {
    homeAttack = Math.max(formHomeAttack, seasonHomeAttack ?? 0);
    homeAttackSource = seasonHomeAttack !== null && seasonHomeAttack > formHomeAttack ? 'season' : 'recent';
    if (seasonAwayAttack !== null && formAwayAttack > seasonAwayAttack + RATE_SEASON_BLEND_GAP) {
      awayAttack = (formAwayAttack + seasonAwayAttack) / 2;
      awayAttackSource = 'blend';
    } else {
      awayAttack = formAwayAttack;
      awayAttackSource = 'recent';
    }
  }

  const selectedAttackGap = homeAttack - awayAttack;
  if (selectedAttackGap > DRAW_PRESSURE_GAP && seasonAwayAttack !== null
    && seasonAwayAttack > awayAttack + RATE_SEASON_BLEND_GAP) {
    awayAttack = (awayAttack + seasonAwayAttack) / 2;
    awayAttackSource = 'blend';
  } else if (selectedAttackGap < -DRAW_PRESSURE_GAP && seasonHomeAttack !== null
    && seasonHomeAttack > homeAttack + RATE_SEASON_BLEND_GAP) {
    homeAttack = (homeAttack + seasonHomeAttack) / 2;
    homeAttackSource = 'blend';
  }

  let homeConceded = seasonHomeConceded === null
    ? formHomeConceded : Math.min(formHomeConceded, seasonHomeConceded);
  let homeConcededSource: GoalProfileCalculation['homeConcededSource'] = seasonHomeConceded !== null
    && seasonHomeConceded < formHomeConceded ? 'season' : 'recent';
  let awayConceded = seasonAwayConceded ?? formAwayConceded;
  let awayConcededSource: GoalProfileCalculation['awayConcededSource'] = seasonAwayConceded !== null ? 'season' : 'recent';

  const concededGap = awayConceded - homeConceded;
  if (concededGap > DRAW_PRESSURE_GAP) {
    const homeSupport = homeConcededSource === 'recent' ? seasonHomeConceded : formHomeConceded;
    if (homeSupport !== null && homeSupport > homeConceded + RATE_SEASON_BLEND_GAP) {
      homeConceded = (homeConceded + homeSupport) / 2;
      homeConcededSource = 'blend';
    }
  } else if (concededGap < -DRAW_PRESSURE_GAP) {
    const awaySupport = awayConcededSource === 'season' ? formAwayConceded : seasonAwayConceded;
    if (awaySupport !== null && awaySupport > awayConceded + RATE_SEASON_BLEND_GAP) {
      awayConceded = (awayConceded + awaySupport) / 2;
      awayConcededSource = 'blend';
    }
  }
  const defenceGap = awayConceded - homeConceded;
  const adjustedHome = Math.max(0, homeAttack + defenceGap);
  const adjustedAway = Math.max(0, awayAttack - defenceGap);
  let adjustedGap = adjustedHome - adjustedAway;
  let favorite: GoalFavorite = Math.abs(adjustedGap) <= DRAW_PRESSURE_GAP + 1e-9
    ? 'draw'
    : adjustedGap > 0 ? 'home' : 'away';

  let homeConcededAttackOffset = 0;
  let awayConcededAttackOffset = 0;
  const attackGap = homeAttack - awayAttack;
  if (favorite === 'away' && attackGap >= DRAW_PRESSURE_GAP - 1e-9) {
    const previousHomeConceded = homeConceded;
    homeConceded = Math.max(0, homeConceded - attackGap);
    homeConcededAttackOffset = previousHomeConceded - homeConceded;
    homeConcededSource = 'attack-offset';
  } else if (favorite === 'home' && attackGap <= -DRAW_PRESSURE_GAP + 1e-9) {
    const previousAwayConceded = awayConceded;
    awayConceded = Math.max(0, awayConceded + attackGap);
    awayConcededAttackOffset = previousAwayConceded - awayConceded;
    awayConcededSource = 'attack-offset';
  }

  if (homeConcededAttackOffset > 0 || awayConcededAttackOffset > 0) {
    const correctedDefenceGap = awayConceded - homeConceded;
    const correctedHome = Math.max(0, homeAttack + correctedDefenceGap);
    const correctedAway = Math.max(0, awayAttack - correctedDefenceGap);
    adjustedGap = correctedHome - correctedAway;
    favorite = Math.abs(adjustedGap) <= DRAW_PRESSURE_GAP + 1e-9
      ? 'draw'
      : adjustedGap > 0 ? 'home' : 'away';
  }
  return {
    selectedHomeAttack: homeAttack,
    selectedAwayAttack: awayAttack,
    homeAttackSource,
    awayAttackSource,
    selectedHomeConceded: homeConceded,
    selectedAwayConceded: awayConceded,
    homeConcededSource,
    awayConcededSource,
    homeConcededAttackOffset,
    awayConcededAttackOffset,
    defenceGap: awayConceded - homeConceded,
    homeExpectedGoal: Math.max(0, homeAttack + awayConceded - homeConceded),
    awayExpectedGoal: Math.max(0, awayAttack - (awayConceded - homeConceded)),
    favorite,
  };
}

export function getGoalFavorite(profile: GoalProfile): GoalFavorite | null {
  return getGoalProfileCalculation(profile)?.favorite ?? null;
}
