'use client';

import React from 'react';

interface StatsCardProps {
  reasons: string[];
  homeTeam: string;
  awayTeam: string;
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
              {seasonExpectedHome != null && <div className="mt-2 border-t border-white/[0.06] pt-1.5 text-[9px] text-slate-400">Sezon: <span className="font-semibold text-blue-200">{formatGoals(seasonExpectedHome)}</span></div>}
            </div>
            <div className="rounded-xl border border-violet-400/15 bg-violet-500/[0.06] p-2.5">
              <div className="flex items-center gap-2">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-violet-500/20 text-[10px] font-extrabold text-violet-200">{awayInitials}</span>
                <span className="truncate text-[11px] font-semibold text-slate-200">{awayTeam}</span>
              </div>
              <div className="mt-2 text-xl font-extrabold tabular-nums text-white">{formatGoals(awayExpectedGoal)}</div>
              <div className="text-[9px] text-slate-500">beklenen gol</div>
              {seasonExpectedAway != null && <div className="mt-2 border-t border-white/[0.06] pt-1.5 text-[9px] text-slate-400">Sezon: <span className="font-semibold text-violet-200">{formatGoals(seasonExpectedAway)}</span></div>}
            </div>
          </div>
          {seasonExpectedTotal != null && (
            <div className="mt-2 flex items-center justify-between rounded-lg bg-white/[0.035] px-2.5 py-2 text-[10px]">
              <span className="text-slate-400">Sezon toplam referansı</span>
              <span className="font-bold tabular-nums text-orange-300">{formatGoals(seasonExpectedTotal)}</span>
            </div>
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
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          onClick={() => setShowScoreProbabilities(false)}
          role="presentation"
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="score-probabilities-title"
            className="w-full max-w-sm overflow-hidden rounded-2xl border border-violet-300/20 bg-[#101522] shadow-[0_24px_80px_rgba(0,0,0,0.55)]"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="flex items-start justify-between border-b border-white/[0.07] px-4 py-3.5">
              <div>
                <div className="text-[9px] font-semibold uppercase tracking-[0.16em] text-violet-300/70">{homeTeam} – {awayTeam}</div>
                <h3 id="score-probabilities-title" className="mt-1 text-sm font-bold text-white">Skor olasılıkları</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowScoreProbabilities(false)}
                className="grid h-7 w-7 place-items-center rounded-full border border-white/[0.08] text-slate-400 transition hover:bg-white/[0.06] hover:text-white"
                aria-label="Pencereyi kapat"
              >
                ×
              </button>
            </header>

            <div className="max-h-[65vh] space-y-1 overflow-y-auto p-3">
              {predictedScores.slice(0, 7).map((score, index) => {
                const percent = scoreProbabilityMap[index] ?? 0;
                return (
                  <div key={`${score}-${index}`} className="rounded-xl border border-white/[0.055] bg-white/[0.02] px-3 py-2.5">
                    <div className="mb-1.5 flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-md text-[9px] font-bold ${index < 3 ? 'bg-violet-400/10 text-violet-200' : 'bg-sky-400/10 text-sky-200'}`}>
                          {index + 1}
                        </span>
                        <span className="text-[9px] font-medium text-slate-500">
                          {index === 0
                            ? 'En olası'
                            : index < 5
                              ? `Model sırası ${index + 1}`
                              : `Poisson bonusu ${index - 4}`}
                        </span>
                        <span className="text-sm font-extrabold tabular-nums text-white">{score}</span>
                      </div>
                      <span className="shrink-0 text-xs font-bold tabular-nums text-lime-200">%{percent.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</span>
                    </div>
                    <div className="h-1 overflow-hidden rounded-full bg-white/[0.07]">
                      <div className={`h-full rounded-full ${index < 3 ? 'bg-violet-400' : 'bg-sky-300'}`} style={{ width: `${Math.max(2, Math.min(percent, 100))}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="px-4 pb-4 text-[9px] leading-relaxed text-slate-500">
              Yüzdeler beklenen goller ve favoriye uygulanan ×3 ağırlıkla hesaplanır; kesin gerçekleşme oranı değildir. Son iki seçenek saf Poisson sıralamasından eklenir. Yalnızca 7 skor gösterildiği için yüzdelerin toplamı %100 olmayabilir.
            </p>
          </section>
        </div>
      )}
    </div>
  );
}
