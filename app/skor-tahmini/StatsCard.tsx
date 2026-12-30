'use client';

import React from 'react';
import Image from 'next/image';
import { getGoalProfileCalculation } from '@/lib/goalFavorite';

interface StatsCardProps {
  reasons: string[];
  homeTeam: string;
  awayTeam: string;
  league?: string;
  matchTime?: string;
  probability?: number;
  predictedScores?: string[];
  favoriteSide?: 'home' | 'away' | null;
  homeAttack?: number;
  homeDefense?: number;
  awayAttack?: number;
  awayDefense?: number;
  homeExpectedGoal?: number;
  awayExpectedGoal?: number;
  totalExpectedGoal?: number;
  firstHalfHomeAttack?: number;
  firstHalfHomeDefense?: number;
  firstHalfAwayAttack?: number;
  firstHalfAwayDefense?: number;
  firstHalfHomeExpected?: number;
  firstHalfAwayExpected?: number;
  firstHalfTotalExpected?: number;
  seasonHomeAttack?: number;
  seasonHomeDefense?: number;
  seasonAwayAttack?: number;
  seasonAwayDefense?: number;
  seasonExpectedHome?: number;
  seasonExpectedAway?: number;
  seasonExpectedTotal?: number;
  onAIClick?: () => void;
}

const formatGoals = (value?: number) =>
  value == null ? '—' : value.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? `${parts[0][0]}${parts[1][0]}` : name.slice(0, 2)).toUpperCase();
}

function TeamCrest({ name, tone }: { name: string; tone: 'home' | 'away' }) {
  const gradientId = `score-crest-${tone}`;
  return (
    <svg className="h-10 w-[34px] shrink-0 drop-shadow-[0_3px_8px_rgba(0,0,0,0.35)] sm:h-12 sm:w-10" viewBox="0 0 44 52" aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="0" x2="1" y1="0" y2="1">
          {tone === 'home' ? <><stop stopColor="#fb7185" /><stop offset="1" stopColor="#9f1239" /></> : <><stop stopColor="#60a5fa" /><stop offset="1" stopColor="#1d4ed8" /></>}
        </linearGradient>
      </defs>
      <path d="M5 5Q22 0 39 5L37 30Q31 42 22 48Q13 42 7 30Z" fill={`url(#${gradientId})`} stroke="rgba(255,255,255,.82)" strokeWidth="2" />
      <path d="M10 10Q22 7 34 10L32 28Q28 35 22 40Q16 35 12 28Z" fill="rgba(8,13,28,.16)" stroke="rgba(255,255,255,.24)" strokeWidth="1" />
      <text x="22" y="27" textAnchor="middle" fill="white" fontSize="11" fontWeight="800" fontFamily="Arial, sans-serif">{initials(name).slice(0, 3)}</text>
    </svg>
  );
}

function CrownMark({ rank }: { rank: number }) {
  const colors = ['#fbbf24', '#cbd5e1', '#fb923c'];
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="m3 8 5 4 4-7 4 7 5-4-2 11H5L3 8Z" fill={colors[rank - 1]} stroke="rgba(255,255,255,.5)" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M6 21h12" stroke={colors[rank - 1]} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function readRecentLowGoal(reason?: string) {
  const match = reason?.match(/son\s+(\d+)\s+maç.*?oranı\s*%\s*([\d.,]+)/i);
  if (!match) return null;
  const matches = Number(match[1]);
  const percent = Number(match[2].replace(',', '.'));
  if (!Number.isFinite(matches) || !Number.isFinite(percent)) return null;
  return { matches, percent, lowGoalMatches: Math.round(matches * percent / 100) };
}

function readH2hLowGoal(reason?: string) {
  const match = reason?.match(/Son\s+(\d+)\s+H2H maçının\s+(\d+)\s+tanesi\s+3 golü geçmedi/i);
  return match ? { matches: Number(match[1]), lowGoalMatches: Number(match[2]) } : null;
}

function GoalRate({ label, value, tone }: { label: string; value?: number; tone: 'attack' | 'defence' }) {
  if (value == null) return null;
  const width = Math.max(5, Math.min((value / 3) * 100, 100));

  return (
    <div className="grid grid-cols-[62px,1fr] items-center gap-2 py-2">
      <span className="text-[11px] font-medium text-slate-400">{label}</span>
      <div className="min-w-0">
        <div className="mb-1 flex items-center justify-between">
          <span className={`text-xs font-bold ${tone === 'attack' ? 'text-lime-300' : 'text-violet-200'}`}>
            {formatGoals(value)}
          </span>
          <span className="text-[9px] text-slate-500">gol / maç</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
          <div
            className={`h-full rounded-full ${tone === 'attack' ? 'bg-lime-400' : 'bg-violet-400'}`}
            style={{ width: `${width}%` }}
          />
        </div>
      </div>
    </div>
  );
}

export default function StatsCard({
  reasons,
  homeTeam,
  awayTeam,
  league,
  matchTime,
  probability,
  predictedScores = [],
  favoriteSide,
  homeAttack,
  homeDefense,
  awayAttack,
  awayDefense,
  homeExpectedGoal,
  awayExpectedGoal,
  totalExpectedGoal,
  firstHalfHomeAttack,
  firstHalfHomeDefense,
  firstHalfAwayAttack,
  firstHalfAwayDefense,
  firstHalfHomeExpected,
  firstHalfAwayExpected,
  firstHalfTotalExpected,
  seasonHomeAttack,
  seasonHomeDefense,
  seasonAwayAttack,
  seasonAwayDefense,
  seasonExpectedHome,
  seasonExpectedAway,
  seasonExpectedTotal,
  onAIClick,
}: StatsCardProps) {
  const [showDetails, setShowDetails] = React.useState(false);
  const [showScoreProbabilities, setShowScoreProbabilities] = React.useState(false);
  const safeProbability = Math.max(0, Math.min(probability ?? 0, 100));
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - safeProbability / 100);
  const homeInitials = initials(homeTeam);
  const awayInitials = initials(awayTeam);
  const homeRecent = readRecentLowGoal(reasons.find((reason) => reason.includes('Ev sahibi son')));
  const awayRecent = readRecentLowGoal(reasons.find((reason) => reason.includes('Deplasman son')));
  const h2h = readH2hLowGoal(reasons.find((reason) => reason.includes('H2H maçının') && reason.includes('3 golü geçmedi')));
  const goalCalculation = getGoalProfileCalculation({
    home_attack: homeAttack,
    home_defense: homeDefense,
    away_attack: awayAttack,
    away_defense: awayDefense,
    season_home_attack: seasonHomeAttack,
    season_home_defense: seasonHomeDefense,
    season_away_attack: seasonAwayAttack,
    season_away_defense: seasonAwayDefense,
  });
  const attacksAreClose = homeAttack != null && awayAttack != null
    && Math.abs(homeAttack - awayAttack) <= 0.3;
  const awayAttackWasBlended = !attacksAreClose && awayAttack != null && seasonAwayAttack != null
    && seasonAwayAttack > 0 && awayAttack > seasonAwayAttack + 0.2;
  const homeAttackUsedSeason = !attacksAreClose && seasonHomeAttack != null && seasonHomeAttack > 0
    && homeAttack != null && seasonHomeAttack > homeAttack;
  const rankLine = reasons.find((reason) => reason.startsWith('Lig sırası:'));
  const ranks = rankLine?.match(/Lig sırası:.*?\s+(\d+)\.\s*\/.*?\s+(\d+)\./);
  const scoreProbabilityMap = (() => {
    const homeLambda = Math.max(0, homeExpectedGoal ?? 0);
    const awayLambda = Math.max(0, awayExpectedGoal ?? 0);
    const maxGoals = Math.max(10, Math.ceil(Math.max(homeLambda, awayLambda) + 8));
    const factorial = (value: number) => {
      let result = 1;
      for (let index = 2; index <= value; index += 1) result *= index;
      return result;
    };
    const pmf = (goals: number, lambda: number) => lambda === 0
      ? Number(goals === 0)
      : (lambda ** goals * Math.exp(-lambda)) / factorial(goals);
    let denominator = 0;
    for (let home = 0; home <= maxGoals; home += 1) {
      for (let away = 0; away <= maxGoals; away += 1) {
        const favoriteWin = (favoriteSide === 'home' && home > away) || (favoriteSide === 'away' && away > home);
        denominator += pmf(home, homeLambda) * pmf(away, awayLambda) * (favoriteWin ? 3 : 1);
      }
    }
    return predictedScores.map((score) => {
      const [home, away] = score.split('-').map(Number);
      const favoriteWin = (favoriteSide === 'home' && home > away) || (favoriteSide === 'away' && away > home);
      const adjusted = pmf(home, homeLambda) * pmf(away, awayLambda) * (favoriteWin ? 3 : 1);
      return denominator > 0 ? (adjusted / denominator) * 100 : 0;
    });
  })();
  const displayedScores = predictedScores.slice(0, 7);
  const firstThreeTotal = scoreProbabilityMap.slice(0, 3).reduce((sum, value) => sum + value, 0);
  const displayedTotal = scoreProbabilityMap.slice(0, 7).reduce((sum, value) => sum + value, 0);
  const formatPercent = (value: number) =>
    `%${value.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`;
  const renderScoreRow = (score: string, index: number) => {
    const percent = scoreProbabilityMap[index] ?? 0;
    const isMain = index < 3;
    return (
      <div
        key={`${score}-${index}`}
        className={`grid grid-cols-[24px,minmax(54px,.85fr),minmax(28px,1.5fr),54px] items-center gap-1.5 rounded-xl border px-2 py-1.5 transition sm:grid-cols-[28px,minmax(72px,.85fr),minmax(50px,1.5fr),72px] sm:gap-2 sm:rounded-2xl sm:px-3 sm:py-2 ${
          index === 0
            ? 'border-fuchsia-400/50 bg-[linear-gradient(105deg,rgba(168,85,247,.18),rgba(15,18,34,.96)_48%)] shadow-[0_0_22px_rgba(168,85,247,.12)]'
            : isMain
              ? 'border-violet-300/15 bg-white/[0.035]'
              : 'border-white/[0.07] bg-black/20'
        }`}
      >
        <span className={`grid h-6 w-6 place-items-center rounded-md sm:h-7 sm:w-7 sm:rounded-lg ${isMain ? 'bg-violet-400/10' : 'bg-slate-700/35'}`}>
          {index < 3 ? <CrownMark rank={index + 1} /> : <span className="text-[9px] font-extrabold text-slate-300 sm:text-[10px]">{index + 1}</span>}
        </span>
        <div className="min-w-0">
          <div className={`truncate text-[7px] font-bold uppercase tracking-[0.1em] sm:text-[8px] sm:tracking-[0.14em] ${index === 0 ? 'text-fuchsia-200' : isMain ? 'text-violet-200/70' : 'text-cyan-200/60'}`}>
            {index === 0 ? 'En olası' : isMain ? `Ana skor ${index + 1}` : `Bonus ${index - 2}`}
          </div>
          <div className="mt-0.5 whitespace-nowrap text-[15px] font-black leading-none tracking-wide text-white sm:text-xl">{score.replace('-', ' – ')}</div>
        </div>
        <div className="h-1.5 min-w-0 overflow-hidden rounded-full bg-slate-700/55 sm:h-2">
          <div
            className={`h-full rounded-full ${index === 0 ? 'bg-gradient-to-r from-fuchsia-300 to-violet-400' : 'bg-violet-400'}`}
            style={{ width: `${Math.max(2, Math.min(percent, 100))}%` }}
          />
        </div>
        <span className={`justify-self-end whitespace-nowrap rounded-lg border px-1.5 py-1 text-[11px] font-extrabold tabular-nums sm:rounded-xl sm:px-2.5 sm:py-1.5 sm:text-base ${index === 0 ? 'border-fuchsia-400/40 bg-fuchsia-500/10 text-fuchsia-100' : 'border-white/[0.07] bg-black/20 text-lime-200'}`}>
          {formatPercent(percent)}
        </span>
      </div>
    );
  };

  return (
    <div className="space-y-4 pb-1">
      {/* Model probability */}
      {probability != null && (
        <section className="relative overflow-hidden rounded-2xl border border-violet-400/20 bg-[radial-gradient(ellipse_at_top_left,rgba(124,58,237,0.18),transparent_52%),linear-gradient(120deg,#101021,#080d1c_70%,#10152a)] p-3.5">
          <div className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full border border-blue-400/10" />
          <div className="relative flex items-center gap-3.5">
            <div className="relative h-[82px] w-[82px] shrink-0">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                <circle cx="50" cy="50" r={radius} fill="none" stroke="rgba(148,163,184,0.17)" strokeWidth="7" />
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke="#a3e635"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center text-[15px] font-extrabold text-white">
                %{safeProbability.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-violet-200/70">Model olasılığı</div>
              <h3 className="mt-1 text-base font-bold leading-tight text-white">3 golü geçmeme</h3>
              <p className="mt-1 text-[10px] leading-relaxed text-slate-400">Maç toplamının 0–3 gol aralığında kalma tahmini</p>
            </div>
          </div>
        </section>
      )}

      {/* Expected goals */}
      {(homeExpectedGoal != null || awayExpectedGoal != null || totalExpectedGoal != null) && (
        <section className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-3.5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.15em] text-violet-300/75">Beklenen goller</div>
              <div className="mt-1 text-[10px] text-slate-500">Sezon ve son maç verilerinden</div>
            </div>
            {totalExpectedGoal != null && (
              <div className="text-right">
                <div className="text-[9px] uppercase tracking-wider text-slate-500">Model toplamı</div>
                <div className="text-2xl font-black tabular-nums text-lime-300">{formatGoals(totalExpectedGoal)}</div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-blue-400/15 bg-blue-500/[0.06] p-2.5">
              <div className="flex items-center gap-2">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-blue-500/20 text-[10px] font-extrabold text-blue-200">{homeInitials}</span>
                <span className="truncate text-[11px] font-semibold text-slate-200">{homeTeam}</span>
              </div>
              <div className="mt-2 text-xl font-extrabold tabular-nums text-white">{formatGoals(homeExpectedGoal)}</div>
              <div className="text-[9px] text-slate-500">beklenen gol</div>
              {seasonExpectedHome != null && <div className="mt-2 border-t border-white/[0.06] pt-1.5 text-[9px] text-slate-400">Sezon xG referansı: <span className="font-semibold text-blue-200">{formatGoals(seasonExpectedHome)}</span></div>}
            </div>
            <div className="rounded-xl border border-violet-400/15 bg-violet-500/[0.06] p-2.5">
              <div className="flex items-center gap-2">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-violet-500/20 text-[10px] font-extrabold text-violet-200">{awayInitials}</span>
                <span className="truncate text-[11px] font-semibold text-slate-200">{awayTeam}</span>
              </div>
              <div className="mt-2 text-xl font-extrabold tabular-nums text-white">{formatGoals(awayExpectedGoal)}</div>
              <div className="text-[9px] text-slate-500">beklenen gol</div>
              {seasonExpectedAway != null && <div className="mt-2 border-t border-white/[0.06] pt-1.5 text-[9px] text-slate-400">Sezon xG referansı: <span className="font-semibold text-violet-200">{formatGoals(seasonExpectedAway)}</span></div>}
            </div>
          </div>
          {seasonExpectedTotal != null && (
            <div className="mt-2 flex items-center justify-between rounded-lg bg-white/[0.035] px-2.5 py-2 text-[10px]">
              <span className="text-slate-400">Sezon xG toplam referansı</span>
              <span className="font-bold tabular-nums text-orange-300">{formatGoals(seasonExpectedTotal)}</span>
            </div>
          )}
          {goalCalculation && (
            <details className="mt-2 rounded-lg border border-violet-300/10 bg-violet-300/[0.035] px-2.5 py-2">
              <summary className="cursor-pointer list-none text-[10px] font-semibold text-violet-200">
                Yeni kural hesabını göster
              </summary>
              <div className="mt-2 space-y-2 border-t border-white/[0.06] pt-2 text-[10px] leading-relaxed text-slate-300">
                <div>
                  <div className="font-semibold text-slate-200">Seçilen hücum ortalamaları</div>
                  <div>Ev sahibi: {formatGoals(goalCalculation.selectedHomeAttack)}{homeAttackUsedSeason ? ' (sezon)' : ' (son 5)'}</div>
                  <div>Deplasman: {formatGoals(goalCalculation.selectedAwayAttack)}{awayAttackWasBlended ? ` = (${formatGoals(awayAttack)} son 5 + ${formatGoals(seasonAwayAttack)} sezon) ÷ 2` : ' (son 5)'}</div>
                </div>
                <div>
                  <div className="font-semibold text-slate-200">Yenen gol farkı</div>
                  <div>{formatGoals(goalCalculation.selectedAwayConceded)} − {formatGoals(goalCalculation.selectedHomeConceded)} = {formatGoals(Math.abs(goalCalculation.defenceGap))} gol · {goalCalculation.defenceGap > 0 ? 'ev sahibi lehine' : goalCalculation.defenceGap < 0 ? 'deplasman lehine' : 'denge'}</div>
                </div>
                <div>
                  <div className="font-semibold text-slate-200">Son hesaplanan beklenti</div>
                  <div>Ev: {formatGoals(goalCalculation.selectedHomeAttack)} {goalCalculation.defenceGap >= 0 ? '+' : '−'} {formatGoals(Math.abs(goalCalculation.defenceGap))} = {formatGoals(goalCalculation.homeExpectedGoal)}</div>
                  <div>Dep: {formatGoals(goalCalculation.selectedAwayAttack)} {goalCalculation.defenceGap >= 0 ? '−' : '+'} {formatGoals(Math.abs(goalCalculation.defenceGap))} = {formatGoals(goalCalculation.awayExpectedGoal)}</div>
                </div>
                <p className="text-[9px] text-slate-500">Sezon xG referansı, yukarıdaki son kural hesabından ayrı bir karşılaştırma değeridir.</p>
              </div>
            </details>
          )}
        </section>
      )}

      {/* Recent attack / defence */}
      {(homeAttack != null || homeDefense != null || awayAttack != null || awayDefense != null) && (
        <section className="rounded-2xl border border-white/[0.07] bg-white/[0.025] px-3.5 py-3">
          <div className="mb-2 flex items-center justify-between">
            <div>
              <h3 className="text-xs font-bold text-white">Son 5 maç profili</h3>
              <p className="mt-0.5 text-[9px] text-slate-500">Takım başına maç ortalaması</p>
            </div>
            <span className="rounded-full border border-violet-300/10 bg-violet-300/[0.06] px-2 py-1 text-[9px] text-violet-200/80">Hücum / savunma</span>
          </div>
          <div className="grid grid-cols-[1fr,1fr] gap-3 border-b border-white/[0.06] pb-2">
            {[{ name: homeTeam, mark: homeInitials, color: 'blue' }, { name: awayTeam, mark: awayInitials, color: 'violet' }].map((team) => (
              <div key={team.name} className="flex min-w-0 items-center gap-2">
                <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-md text-[9px] font-bold ${team.color === 'blue' ? 'bg-blue-500/20 text-blue-200' : 'bg-violet-500/20 text-violet-200'}`}>{team.mark}</span>
                <span className="truncate text-[10px] font-semibold text-slate-200">{team.name}</span>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-x-3 divide-x divide-white/[0.06]">
            <div className="pr-3">
              <GoalRate label="Attı" value={homeAttack} tone="attack" />
              <GoalRate label="Yedi" value={homeDefense} tone="defence" />
            </div>
            <div className="pl-3">
              <GoalRate label="Attı" value={awayAttack} tone="attack" />
              <GoalRate label="Yedi" value={awayDefense} tone="defence" />
            </div>
          </div>
        </section>
      )}

      {onAIClick && (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onAIClick();
          }}
          className="group flex w-full items-center justify-center gap-2 rounded-xl border border-violet-300/25 bg-[linear-gradient(100deg,rgba(124,58,237,0.2),rgba(30,41,59,0.45))] px-4 py-3 text-xs font-bold text-violet-100 transition hover:border-lime-300/30 hover:text-lime-200"
        >
          <span className="text-base">✦</span>
          AI Analiz
          <span className="ml-1 transition-transform group-hover:translate-x-1">→</span>
        </button>
      )}

      <button
        type="button"
        onClick={() => setShowDetails((open) => !open)}
        className="flex w-full items-center justify-between rounded-xl border border-white/[0.07] bg-black/20 px-3 py-2.5 text-left"
        aria-expanded={showDetails}
      >
        <span className="text-[11px] font-semibold text-slate-300">{showDetails ? 'Detayları gizle' : 'Detayları göster'}</span>
        <svg className={`h-4 w-4 text-violet-300 transition-transform ${showDetails ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
          <path d="m6 9 6 6 6-6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {showDetails && (
        <div className="space-y-3">
          {/* Ranked scores: no fabricated per-score percentages */}
          {predictedScores.length > 0 && (
            <section className="rounded-2xl border border-violet-400/15 bg-[linear-gradient(120deg,rgba(91,33,182,0.11),rgba(8,13,28,0.72))] p-3.5">
              <div className="mb-2.5 flex items-center justify-between">
                <h3 className="text-xs font-bold text-white">Muhtemel skorlar</h3>
                <button
                  type="button"
                  onClick={() => setShowScoreProbabilities(true)}
                  className="rounded-md px-1.5 py-1 text-[9px] font-semibold text-violet-300 underline decoration-violet-300/30 underline-offset-2 transition hover:text-violet-100"
                  aria-label="Yedi skor seçeneğinin model olasılıklarını göster"
                >
                  Skor olasılıkları
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {predictedScores.slice(0, 3).map((score, index) => (
                  <div key={`${score}-${index}`} className={`rounded-xl border px-2 py-2.5 text-center ${index === 0 ? 'border-lime-300/30 bg-lime-300/[0.08]' : 'border-white/[0.07] bg-black/20'}`}>
                    <div className="text-[8px] uppercase tracking-wider text-slate-500">{index === 0 ? 'En olası' : `Ana ${index + 1}`}</div>
                    <div className={`mt-1 text-xl font-black tabular-nums ${index === 0 ? 'text-lime-300' : 'text-slate-100'}`}>{score}</div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="space-y-3 rounded-2xl border border-white/[0.07] bg-[linear-gradient(135deg,rgba(124,58,237,0.07),rgba(7,11,21,0.75))] p-3.5">
            <div>
              <div className="text-[9px] font-semibold uppercase tracking-[0.16em] text-violet-300/70">Ek maç bilgileri</div>
              <h3 className="mt-1 text-xs font-bold text-white">Tahmini destekleyen veriler</h3>
            </div>

            {(homeRecent || awayRecent) && (
              <div>
                <div className="mb-1.5 text-[10px] font-semibold text-slate-300">Son maçlarda 3 gol veya altı</div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { team: homeTeam, initial: homeInitials, result: homeRecent, tint: 'blue' },
                    { team: awayTeam, initial: awayInitials, result: awayRecent, tint: 'violet' },
                  ].map(({ team, initial, result, tint }) => result && (
                    <div key={team} className="rounded-xl border border-white/[0.06] bg-black/20 p-2">
                      <div className="flex items-center gap-1.5">
                        <span className={`grid h-5 w-5 place-items-center rounded text-[8px] font-bold ${tint === 'blue' ? 'bg-blue-500/20 text-blue-200' : 'bg-violet-500/20 text-violet-200'}`}>{initial}</span>
                        <span className="truncate text-[9px] font-semibold text-slate-300">{team}</span>
                      </div>
                      <div className="mt-2 flex items-end justify-between gap-1">
                        <span className="text-[9px] leading-tight text-slate-500">{result.matches} maçın<br /><b className="text-slate-300">{result.lowGoalMatches}’inde</b></span>
                        <span className="text-sm font-extrabold tabular-nums text-lime-300">%{result.percent.toLocaleString('tr-TR')}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {h2h && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-black/20 px-2.5 py-2">
                <span className="text-[10px] leading-relaxed text-slate-400">İki takımın son {h2h.matches} karşılaşmasının {h2h.lowGoalMatches}’inde 3 gol aşılmadı</span>
                <span className="shrink-0 rounded-full bg-violet-400/10 px-2 py-1 text-[9px] font-bold text-violet-200">Geçmiş maçlar</span>
              </div>
            )}

            {seasonHomeAttack != null && seasonHomeDefense != null && seasonAwayAttack != null && seasonAwayDefense != null && (
              <div>
                <div className="mb-1.5 text-[10px] font-semibold text-slate-300">Sezonda maç başı goller</div>
                <div className="overflow-hidden rounded-xl border border-white/[0.06] bg-black/20">
                  <div className="grid grid-cols-[1.1fr,1fr,1fr] items-center border-b border-white/[0.05] px-2 py-1.5 text-[8px] uppercase tracking-wide text-slate-500">
                    <span>Takım</span><span className="text-center">Attı</span><span className="text-center">Yedi</span>
                  </div>
                  {[
                    { team: homeTeam, initial: homeInitials, attack: seasonHomeAttack, defense: seasonHomeDefense, tint: 'blue' },
                    { team: awayTeam, initial: awayInitials, attack: seasonAwayAttack, defense: seasonAwayDefense, tint: 'violet' },
                  ].map((team) => (
                    <div key={team.team} className="grid grid-cols-[1.1fr,1fr,1fr] items-center gap-1 border-b border-white/[0.04] px-2 py-2 last:border-b-0">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span className={`grid h-5 w-5 shrink-0 place-items-center rounded text-[8px] font-bold ${team.tint === 'blue' ? 'bg-blue-500/20 text-blue-200' : 'bg-violet-500/20 text-violet-200'}`}>{team.initial}</span>
                        <span className="truncate text-[9px] font-medium text-slate-300">{team.team}</span>
                      </div>
                      <span className="text-center text-[10px] font-bold tabular-nums text-lime-200">{formatGoals(team.attack)}</span>
                      <span className="text-center text-[10px] font-bold tabular-nums text-violet-200">{formatGoals(team.defense)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {ranks && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-black/20 px-2.5 py-2">
                <span className="text-[10px] font-semibold text-slate-400">Lig sıralaması</span>
                <span className="text-[9px] text-slate-300"><b className="text-blue-200">{homeTeam} {ranks[1]}.</b><span className="mx-1.5 text-slate-600">·</span><b className="text-violet-200">{awayTeam} {ranks[2]}.</b></span>
              </div>
            )}

            {firstHalfTotalExpected != null && firstHalfTotalExpected > 0 && (
              <div className="rounded-xl border border-blue-300/10 bg-blue-400/[0.04] px-2.5 py-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold text-slate-300">İlk yarı gol tahmini</span>
                  <span className="text-xs font-extrabold tabular-nums text-blue-200">{formatGoals(firstHalfTotalExpected)}</span>
                </div>
                <div className="mt-1 text-[9px] text-slate-500">Ev sahibi {formatGoals(firstHalfHomeExpected)} · Deplasman {formatGoals(firstHalfAwayExpected)}</div>
              </div>
            )}
          </section>
        </div>
      )}

      {showScoreProbabilities && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#050711]/35 p-4 backdrop-blur-[3px] sm:p-4"
          onClick={() => setShowScoreProbabilities(false)}
          role="presentation"
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="score-probabilities-title"
            className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-[22px] border border-violet-400/30 bg-[radial-gradient(ellipse_at_top,rgba(76,29,149,.2),transparent_38%),linear-gradient(150deg,#0c1020,#070a13_60%,#0d0c1b)] shadow-[0_28px_90px_rgba(0,0,0,.72),0_0_34px_rgba(147,51,234,.13)] sm:max-h-[94dvh] sm:rounded-[26px]"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="relative shrink-0 px-2.5 pb-2 sm:px-4 sm:pb-3">
              <button
                type="button"
                onClick={() => setShowScoreProbabilities(false)}
                className="absolute right-3 top-2 z-30 grid h-7 w-7 place-items-center rounded-full border border-violet-300/35 bg-[#100d25]/90 text-base leading-none text-slate-200 shadow-lg transition hover:bg-violet-400/15 hover:text-white sm:right-5 sm:top-3 sm:h-8 sm:w-8 sm:text-lg"
                aria-label="Pencereyi kapat"
              >
                ×
              </button>

              <div className="relative mt-8 sm:mt-9">
                <div className="absolute inset-0 overflow-hidden rounded-[18px] border border-violet-500/70 bg-[#080c1d] shadow-[0_0_24px_rgba(147,51,234,.14)] sm:rounded-[22px]">
                  <Image
                    src="/score-stadium-header.webp"
                    alt=""
                    fill
                    priority
                    sizes="(max-width: 640px) 100vw, 512px"
                    className="object-cover object-center"
                  />
                  <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(5,8,24,.42),rgba(5,8,24,.08)_48%,rgba(5,8,24,.48))]" />
                </div>

                <div className="relative h-[145px] sm:h-[190px]">
                  <div className="absolute left-1/2 top-0 z-20 flex max-w-[80%] -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border border-violet-500/90 bg-[#100c29]/95 px-3 py-1 text-[10px] font-extrabold text-white shadow-[0_0_16px_rgba(168,85,247,.4)] sm:gap-2 sm:px-4 sm:py-1.5 sm:text-[13px]">
                    <svg className="h-3.5 w-3.5 shrink-0 text-violet-200 sm:h-4 sm:w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path d="M12 2.8 14.6 9l6.6.5-5 4.2 1.6 6.4-5.8-3.5-5.8 3.5 1.6-6.4-5-4.2L9.4 9 12 2.8Z" fill="currentColor" />
                    </svg>
                    <span className="truncate">{league || 'Maç analizi'}</span>
                  </div>

                  <div className="absolute inset-x-2 bottom-8 top-7 grid grid-cols-[1fr,82px,1fr] items-center gap-1 sm:inset-x-5 sm:bottom-10 sm:top-9 sm:grid-cols-[1fr,112px,1fr] sm:gap-2">
                    <div className="flex min-w-0 flex-col items-center text-center">
                      <TeamCrest name={homeTeam} tone="home" />
                      <span className="mt-0.5 flex min-h-[30px] max-w-full items-center justify-center text-center text-[14px] font-extrabold leading-[1.05] text-white sm:mt-1 sm:min-h-[36px] sm:text-[18px]">{homeTeam}</span>
                      <span className="mt-0.5 rounded-full border border-sky-400/70 bg-sky-950/75 px-2 py-0.5 text-[8px] font-bold leading-none text-sky-100 sm:text-[10px]">Ev Sahibi</span>
                    </div>

                    <div className="flex items-center justify-center">
                      <Image
                        src="/score-vs-neon.webp"
                        alt="VS"
                        width={639}
                        height={506}
                        className="h-auto w-[82px] drop-shadow-[0_0_14px_rgba(217,70,239,.8)] sm:w-[112px]"
                      />
                    </div>

                    <div className="flex min-w-0 flex-col items-center text-center">
                      <TeamCrest name={awayTeam} tone="away" />
                      <span className="mt-0.5 flex min-h-[30px] max-w-full items-center justify-center text-center text-[14px] font-extrabold leading-[1.05] text-white sm:mt-1 sm:min-h-[36px] sm:text-[18px]">{awayTeam}</span>
                      <span className="mt-0.5 rounded-full border border-pink-400/70 bg-pink-950/75 px-2 py-0.5 text-[8px] font-bold leading-none text-pink-100 sm:text-[10px]">Deplasman</span>
                    </div>
                  </div>

                  <div className="absolute bottom-1.5 left-1/2 z-10 flex max-w-[90%] -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border border-violet-500/80 bg-[#100c29]/90 px-2.5 py-1 text-[9px] font-bold text-white shadow-[0_0_14px_rgba(168,85,247,.25)] sm:bottom-2.5 sm:gap-2 sm:px-3.5 sm:py-1.5 sm:text-[11px]">
                    <svg className="h-3.5 w-3.5 shrink-0 text-violet-200 sm:h-4 sm:w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <rect x="3.5" y="5" width="17" height="16" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
                      <path d="M7.5 3v4m9-4v4M4 9.5h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                      <path d="M8 13h.01M12 13h.01M16 13h.01M8 17h.01M12 17h.01" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                    </svg>
                    <span>{matchTime || 'Maç saati açıklanmadı'}</span>
                  </div>
                </div>
              </div>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto px-2.5 pb-2.5 pt-2 sm:px-5 sm:pb-4 sm:pt-3">
              <div className="mb-1 flex items-center justify-between px-2 sm:mb-2">
                <h3 id="score-probabilities-title" className="text-xs font-black tracking-tight text-white sm:text-sm">Skor Olasılıkları</h3>
                <span className="text-[8px] font-medium text-slate-500 sm:text-[9px]">Model sıralaması</span>
              </div>
              <div className="mb-1 grid grid-cols-[24px,minmax(54px,.85fr),minmax(28px,1.5fr),54px] items-center gap-1.5 px-2 text-[8px] font-bold uppercase tracking-[0.13em] text-slate-500 sm:mb-2 sm:grid-cols-[28px,minmax(72px,.85fr),minmax(50px,1.5fr),72px] sm:gap-2 sm:text-[10px]">
                <span>#</span><span className="col-span-2">Skor</span><span className="text-right">Olasılık</span>
              </div>
              <div className="space-y-1">
                {displayedScores.length > 0 ? (
                  <>
                    <div className="mb-1 flex items-center justify-between px-1.5 pt-0.5 sm:mb-2">
                      <span className="text-[8px] font-extrabold uppercase tracking-[0.16em] text-violet-200 sm:text-[9px]">Ana tahminler</span>
                      <span className="text-[8px] text-slate-500 sm:text-[9px]">İlk 3 skor</span>
                    </div>
                    {displayedScores.slice(0, 3).map((score, index) => renderScoreRow(score, index))}
                    {displayedScores.length > 3 && (
                      <>
                        <div className="mb-1 mt-2 flex items-center justify-between border-t border-white/[0.07] px-1.5 pt-2 sm:mb-2 sm:mt-3 sm:pt-3">
                          <span className="text-[8px] font-extrabold uppercase tracking-[0.16em] text-cyan-200/80 sm:text-[9px]">Bonus skorlar</span>
                          <span className="text-[8px] text-slate-500 sm:text-[9px]">Ek seçenekler</span>
                        </div>
                        {displayedScores.slice(3).map((score, offset) => renderScoreRow(score, offset + 3))}
                      </>
                    )}
                  </>
                ) : (
                  <div className="rounded-xl border border-white/[0.07] px-3 py-6 text-center text-xs text-slate-400">Skor tahmini bulunamadı.</div>
                )}
              </div>

              <div className="mt-2 grid grid-cols-3 gap-1 sm:mt-3 sm:gap-2.5">
                <div className="rounded-xl border border-violet-300/25 bg-[linear-gradient(145deg,rgba(126,34,206,.22),rgba(34,20,58,.7))] px-1.5 py-1.5 text-center sm:rounded-2xl sm:px-3 sm:py-3">
                  <div className="text-[7px] font-bold uppercase tracking-wide text-violet-200/75 sm:text-[9px]">İlk 3 skor</div>
                  <div className="mt-0.5 text-sm font-black tabular-nums text-white sm:mt-1 sm:text-xl">{formatPercent(firstThreeTotal)}</div>
                </div>
                <div className="rounded-xl border border-sky-300/25 bg-[linear-gradient(145deg,rgba(14,116,144,.2),rgba(11,31,48,.75))] px-1.5 py-1.5 text-center sm:rounded-2xl sm:px-3 sm:py-3">
                  <div className="text-[7px] font-bold uppercase tracking-wide text-sky-200/80 sm:text-[9px]">İlk {displayedScores.length} skor</div>
                  <div className="mt-0.5 text-sm font-black tabular-nums text-white sm:mt-1 sm:text-xl">{formatPercent(displayedTotal)}</div>
                </div>
                <div className="rounded-xl border border-amber-300/20 bg-[linear-gradient(145deg,rgba(146,64,14,.17),rgba(40,29,18,.72))] px-1.5 py-1.5 text-center sm:rounded-2xl sm:px-3 sm:py-3">
                  <div className="text-[7px] font-bold uppercase tracking-wide text-amber-100/75 sm:text-[9px]">Diğer skorlar</div>
                  <div className="mt-0.5 text-sm font-black tabular-nums text-amber-100 sm:mt-1 sm:text-xl">{formatPercent(Math.max(0, 100 - displayedTotal))}</div>
                </div>
              </div>

              <div className="mt-2 flex items-start gap-1.5 rounded-xl border border-violet-300/10 bg-violet-400/[0.035] px-2 py-1.5 sm:mt-3 sm:gap-2 sm:px-3 sm:py-2.5">
                <svg className="mt-0.5 h-4 w-4 shrink-0 text-violet-300" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
                  <path d="M12 10.7v5.1m0-8h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
                <p className="text-[8px] leading-snug text-slate-400 sm:text-[10px] sm:leading-relaxed">
                  Yüzdeler beklenen goller ve favori ağırlığıyla hesaplanan model değeridir; kesin gerçekleşme oranı değildir. Bonuslar saf Poisson sıralamasından gelir.
                </p>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
