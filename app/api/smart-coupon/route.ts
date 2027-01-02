import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getGoalProfileCalculation, type GoalFavorite } from '@/lib/goalFavorite';
import {
  DEFAULT_SMART_COUPON_FILTER_MODE,
  getSmartCouponFilterOption,
  isSmartCouponFilterMode,
} from '@/lib/smartCouponFilter';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

type MatchInput = {
  id: number;
  match_uuid?: string | null;
  home_team: string;
  away_team: string;
  league?: string;
  time?: string;
  odd_1: number | string;
  odd_x: number | string;
  odd_2: number | string;
};

type MatchDetail = {
  match_uuid: string;
  form_home?: { goals_for?: number | string; goals_against?: number | string; matches?: unknown[] } | null;
  form_away?: { goals_for?: number | string; goals_against?: number | string; matches?: unknown[] } | null;
  season_home_attack?: number | string | null;
  season_home_defense?: number | string | null;
  season_away_attack?: number | string | null;
  season_away_defense?: number | string | null;
};

function numeric(value: unknown): number | null {
  const parsed = typeof value === 'number' ? value : Number.parseFloat(String(value ?? ''));
  return Number.isFinite(parsed) ? parsed : null;
}

function recentRate(
  form: MatchDetail['form_home'],
  key: 'goals_for' | 'goals_against',
): number | null {
  const matches = Array.isArray(form?.matches) ? form.matches : [];
  const sampleSize = Math.min(matches.length, 5);
  const total = numeric(form?.[key]);
  if (!sampleSize || total === null || total < 0) return null;

  // The score predictor rounds these recent rates to one decimal before
  // applying the shared favorite and draw rules.
  return Number((total / sampleSize).toFixed(1));
}

function validOdds(value: unknown): number | null {
  const odds = numeric(value);
  return odds !== null && odds > 1.01 ? odds : null;
}

function favoriteLabel(favorite: GoalFavorite, match: MatchInput): string {
  if (favorite === 'home') return `Ev sahibi favorisi: ${match.home_team}`;
  if (favorite === 'away') return `Deplasman favorisi: ${match.away_team}`;
  return 'Dengeli maç: Beraberlik';
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const matches = Array.isArray(body?.matches) ? body.matches as MatchInput[] : [];
    const filterMode = isSmartCouponFilterMode(body?.filter_mode)
      ? body.filter_mode
      : DEFAULT_SMART_COUPON_FILTER_MODE;
    const filterOption = getSmartCouponFilterOption(filterMode);

    if (matches.length === 0) {
      return NextResponse.json({ success: false, error: 'Maç listesi boş' }, { status: 400 });
    }

    const matchUuids = [...new Set(matches.map((match) => match.match_uuid).filter(
      (uuid): uuid is string => typeof uuid === 'string' && uuid.length > 0,
    ))];
    const detailsByUuid = new Map<string, MatchDetail>();

    // Read match details directly. score_predictions is intentionally not used:
    // that table only contains matches which passed the low-goal score filter.
    for (let start = 0; start < matchUuids.length; start += 100) {
      const batch = matchUuids.slice(start, start + 100);
      const { data, error } = await supabase
        .from('match_details')
        .select('match_uuid,form_home,form_away,season_home_attack,season_home_defense,season_away_attack,season_away_defense')
        .in('match_uuid', batch);

      if (error) {
        console.error('Akıllı kupon maç detayları alınamadı:', error);
        return NextResponse.json({ success: false, error: 'Maç detayları alınamadı' }, { status: 500 });
      }

      for (const detail of (data || []) as MatchDetail[]) {
        detailsByUuid.set(detail.match_uuid, detail);
      }
    }

    let analyzedCount = 0;
    const recommendations = [];

    for (const match of matches) {
      const detail = match.match_uuid ? detailsByUuid.get(match.match_uuid) : undefined;
      if (!detail) continue;

      const homeAttack = recentRate(detail.form_home, 'goals_for');
      const homeDefense = recentRate(detail.form_home, 'goals_against');
      const awayAttack = recentRate(detail.form_away, 'goals_for');
      const awayDefense = recentRate(detail.form_away, 'goals_against');
      if (homeAttack === null || homeDefense === null || awayAttack === null || awayDefense === null) continue;

      const calculation = getGoalProfileCalculation({
        home_attack: homeAttack,
        home_defense: homeDefense,
        away_attack: awayAttack,
        away_defense: awayDefense,
        season_home_attack: numeric(detail.season_home_attack),
        season_home_defense: numeric(detail.season_home_defense),
        season_away_attack: numeric(detail.season_away_attack),
        season_away_defense: numeric(detail.season_away_defense),
      });
      if (!calculation) continue;
      analyzedCount += 1;

      // Selective modes are calibrated on decisive favorite picks. Keep the
      // existing balanced/favorite output untouched only in the default mode.
      if (filterMode !== 'all') {
        if (calculation.favorite === 'draw') continue;

        const isHomeFavorite = calculation.favorite === 'home';
        const attackAdvantage = isHomeFavorite
          ? calculation.selectedHomeAttack - calculation.selectedAwayAttack
          : calculation.selectedAwayAttack - calculation.selectedHomeAttack;
        const defenseAdvantage = isHomeFavorite
          ? calculation.selectedAwayConceded - calculation.selectedHomeConceded
          : calculation.selectedHomeConceded - calculation.selectedAwayConceded;

        if (attackAdvantage + 1e-9 < (filterOption.attackMin ?? 0)
          || defenseAdvantage + 1e-9 < (filterOption.defenseMin ?? 0)) continue;
      }

      const recommendation = calculation.favorite === 'home'
        ? 'MS1'
        : calculation.favorite === 'away'
          ? 'MS2'
          : 'MSX';
      const recommendedOdds = validOdds(
        recommendation === 'MS1' ? match.odd_1
          : recommendation === 'MS2' ? match.odd_2
            : match.odd_x,
      );

      // Keep only picks that have a real market price available. This does not
      // affect the favorite/draw decision or add any goal-total criterion.
      if (recommendedOdds === null) continue;

      const modelGap = Number(Math.abs(calculation.homeExpectedGoal - calculation.awayExpectedGoal).toFixed(2));
      recommendations.push({
        match,
        recommendation,
        selection_type: calculation.favorite === 'draw' ? 'balanced' : 'favorite',
        selection_label: favoriteLabel(calculation.favorite, match),
        recommended_odds: recommendedOdds,
        home_expected_goal: Number(calculation.homeExpectedGoal.toFixed(2)),
        away_expected_goal: Number(calculation.awayExpectedGoal.toFixed(2)),
        model_gap: modelGap,
        profile: {
          home_attack: Number(calculation.selectedHomeAttack.toFixed(2)),
          away_attack: Number(calculation.selectedAwayAttack.toFixed(2)),
          home_conceded: Number(calculation.selectedHomeConceded.toFixed(2)),
          away_conceded: Number(calculation.selectedAwayConceded.toFixed(2)),
        },
      });
    }

    recommendations.sort((a, b) => {
      if (a.selection_type !== b.selection_type) return a.selection_type === 'favorite' ? -1 : 1;
      return a.selection_type === 'balanced' ? a.model_gap - b.model_gap : b.model_gap - a.model_gap;
    });

    return NextResponse.json({
      success: true,
      analyzed_count: analyzedCount,
      recommended_count: recommendations.length,
      filter_mode: filterMode,
      recommendations,
    });
  } catch (error) {
    console.error('Akıllı kupon API hatası:', error);
    return NextResponse.json(
      { success: false, error: 'Sunucu hatası' },
      { status: 500 },
    );
  }
}
