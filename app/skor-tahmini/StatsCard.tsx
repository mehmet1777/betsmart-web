'use client';

import React from 'react';

interface StatsCardProps {
  reasons: string[];
  homeTeam: string;
  awayTeam: string;
  probability?: number;
  predictedScores?: string[];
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
  const safeProbability = Math.max(0, Math.min(probability ?? 0, 100));
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - safeProbability / 100);
  const homeInitials = initials(homeTeam);
  const awayInitials = initials(awayTeam);
  const visibleReasons = reasons
    .filter((reason) => !reason.startsWith('Önerilen:'))
    .filter((reason) => !reason.startsWith('Lig sırası:'))
    .slice(0, 3);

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
                <span className="text-[9px] text-slate-500">Model sıralaması</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {predictedScores.slice(0, 3).map((score, index) => (
                  <div key={`${score}-${index}`} className={`rounded-xl border px-2 py-2.5 text-center ${index === 0 ? 'border-lime-300/30 bg-lime-300/[0.08]' : 'border-white/[0.07] bg-black/20'}`}>
                    <div className="text-[8px] uppercase tracking-wider text-slate-500">{index === 0 ? 'En olası' : `Seçenek ${index + 1}`}</div>
                    <div className={`mt-1 text-xl font-black tabular-nums ${index === 0 ? 'text-lime-300' : 'text-slate-100'}`}>{score}</div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="space-y-2 rounded-xl border border-white/[0.06] bg-black/20 px-3 py-2.5">
            <h3 className="text-[11px] font-semibold text-slate-200">Lig ve ek veriler</h3>
            {reasons.filter((reason) => !reason.startsWith('Önerilen:')).map((reason, index) => (
              <p key={`${reason}-${index}`} className="text-[10px] leading-relaxed text-slate-400">{reason}</p>
            ))}
            {seasonHomeAttack != null && seasonAwayAttack != null && (
              <div className="grid grid-cols-2 gap-2 border-t border-white/[0.06] pt-2 text-[9px] text-slate-500">
                <span>{homeTeam} sezon hücum / yeme: {formatGoals(seasonHomeAttack)} / {formatGoals(seasonHomeDefense)}</span>
                <span>{awayTeam} sezon hücum / yeme: {formatGoals(seasonAwayAttack)} / {formatGoals(seasonAwayDefense)}</span>
              </div>
            )}
            {firstHalfTotalExpected != null && firstHalfTotalExpected > 0 && (
              <div className="border-t border-white/[0.06] pt-2 text-[10px] text-slate-400">
                İlk yarı model toplamı: <span className="font-semibold text-blue-200">{formatGoals(firstHalfTotalExpected)}</span>
                <span className="ml-2">({formatGoals(firstHalfHomeExpected)} – {formatGoals(firstHalfAwayExpected)})</span>
              </div>
            )}
            {(firstHalfHomeAttack != null || firstHalfAwayAttack != null) && (
              <div className="text-[9px] text-slate-500">
                İlk yarı atılan: {formatGoals(firstHalfHomeAttack)} / {formatGoals(firstHalfAwayAttack)} · Yenen: {formatGoals(firstHalfHomeDefense)} / {formatGoals(firstHalfAwayDefense)}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
