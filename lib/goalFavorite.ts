export type GoalFavorite = 'home' | 'away' | 'draw';

export type GoalProfileCalculation = {
  selectedHomeAttack: number;
  selectedAwayAttack: number;
  homeAttackSource: 'recent' | 'season' | 'blend';
  awayAttackSource: 'recent' | 'season' | 'blend';
  selectedHomeConceded: number;
  selectedAwayConceded: number;
  defenceGap: number;
  homeExpectedGoal: number;
  awayExpectedGoal: number;
  favorite: GoalFavorite;
};

type GoalProfile = {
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
export const ATTACK_SEASON_BLEND_GAP = 0.2;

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
    if (seasonAwayAttack !== null && formAwayAttack > seasonAwayAttack + ATTACK_SEASON_BLEND_GAP) {
      awayAttack = (formAwayAttack + seasonAwayAttack) / 2;
      awayAttackSource = 'blend';
    } else {
      awayAttack = formAwayAttack;
      awayAttackSource = 'recent';
    }
  }

  const selectedAttackGap = homeAttack - awayAttack;
  if (selectedAttackGap > DRAW_PRESSURE_GAP && seasonAwayAttack !== null
    && seasonAwayAttack > awayAttack + ATTACK_SEASON_BLEND_GAP) {
    awayAttack = (awayAttack + seasonAwayAttack) / 2;
    awayAttackSource = 'blend';
  } else if (selectedAttackGap < -DRAW_PRESSURE_GAP && seasonHomeAttack !== null
    && seasonHomeAttack > homeAttack + ATTACK_SEASON_BLEND_GAP) {
    homeAttack = (homeAttack + seasonHomeAttack) / 2;
    homeAttackSource = 'blend';
  }

  const homeConceded = seasonHomeConceded === null
    ? formHomeConceded : Math.min(formHomeConceded, seasonHomeConceded);
  const awayConceded = seasonAwayConceded ?? formAwayConceded;
  const defenceGap = awayConceded - homeConceded;
  const adjustedHome = Math.max(0, homeAttack + defenceGap);
  const adjustedAway = Math.max(0, awayAttack - defenceGap);
  const adjustedGap = adjustedHome - adjustedAway;
  const favorite: GoalFavorite = Math.abs(adjustedGap) <= DRAW_PRESSURE_GAP + 1e-9
    ? 'draw'
    : adjustedGap > 0 ? 'home' : 'away';
  return {
    selectedHomeAttack: homeAttack,
    selectedAwayAttack: awayAttack,
    homeAttackSource,
    awayAttackSource,
    selectedHomeConceded: homeConceded,
    selectedAwayConceded: awayConceded,
    defenceGap,
    homeExpectedGoal: adjustedHome,
    awayExpectedGoal: adjustedAway,
    favorite,
  };
}

export function getGoalFavorite(profile: GoalProfile): GoalFavorite | null {
  return getGoalProfileCalculation(profile)?.favorite ?? null;
}
