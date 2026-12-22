'use client';

import { useEffect } from 'react';
import { Bot, CalendarDays, CheckCircle2, Cpu, X } from 'lucide-react';

interface AIModalProps {
  isOpen: boolean;
  onClose: () => void;
  commentary: string;
  homeTeam: string;
  awayTeam: string;
  homeColor?: string;
  awayColor?: string;
  league?: string;
  matchTime?: string;
  probability?: number;
  predictedScores?: string[];
  homeAttack?: number;
  homeDefense?: number;
  awayAttack?: number;
  awayDefense?: number;
  firstHalfHomeExpected?: number;
  firstHalfAwayExpected?: number;
  firstHalfTotalExpected?: number;
}

const goalValue = (value?: number) =>
  value == null ? '—' : value.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const cleanScore = (value?: string) => value?.match(/\d+\s*[-–]\s*\d+/)?.[0].replace(/\s/g, '') ?? null;

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? `${parts[0][0]}${parts[1][0]}` : name.slice(0, 2)).toUpperCase();
}

export default function AIModal({
  isOpen,
  onClose,
  commentary,
  homeTeam,
  awayTeam,
  homeColor = '#2563EB',
  awayColor = '#9333EA',
  league,
  matchTime,
  probability,
  predictedScores = [],
  homeAttack,
  homeDefense,
  awayAttack,
  awayDefense,
  firstHalfHomeExpected,
  firstHalfAwayExpected,
  firstHalfTotalExpected,
}: AIModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const homeInitials = initials(homeTeam);
  const awayInitials = initials(awayTeam);
  const paragraphs = commentary.split(/\n\s*\n/).map((part) => part.replace(/\*\*/g, '').trim()).filter(Boolean);
  const scenarioParagraph = paragraphs.find((part) => /maçın muhtemel akışı|maç senaryosu/i.test(part));
  const scenarioText = scenarioParagraph?.replace(/^(maçın muhtemel akışı|maç senaryosu)\s*:\s*/i, '')
    ?? paragraphs.find((part) => !/skor beklentisi/i.test(part))
    ?? 'Takımların hücum ve savunma ortalamaları karşılaştırılarak maç senaryosu oluşturuldu.';
  const firstHalfScore = cleanScore(paragraphs.find((part) => /ilk yarı skor beklentisi/i.test(part)));
  const mainScores = predictedScores.map(cleanScore).filter((score): score is string => Boolean(score));
  const scoreTiles = [
    {
      label: firstHalfScore ? 'İlk yarı tahmini' : 'İlk yarı gol beklentisi',
      value: firstHalfScore ?? (firstHalfTotalExpected != null && firstHalfTotalExpected > 0 ? goalValue(firstHalfTotalExpected) : null),
      color: 'border-cyan-300/25 bg-cyan-400/[0.06] text-cyan-100',
    },
    { label: 'En olası maç sonu', value: mainScores[0] ?? null, color: 'border-lime-300/30 bg-lime-400/[0.08] text-lime-200' },
    { label: 'Alternatif skor', value: mainScores[1] ?? mainScores[2] ?? null, color: 'border-fuchsia-300/25 bg-fuchsia-400/[0.07] text-fuchsia-100' },
  ].filter((tile) => tile.value != null);

  return (
    <>
      <button
        type="button"
        aria-label="Analizi kapat"
        className="fixed inset-0 z-50 bg-[#02040c]/80 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="fixed inset-x-0 bottom-0 z-50 animate-slide-up">
        <div className="mx-auto flex max-h-[92dvh] max-w-2xl flex-col overflow-hidden rounded-t-[28px] border-x border-t border-violet-400/30 bg-[#080b17] shadow-[0_-18px_80px_rgba(91,33,182,0.25)] sm:mb-4 sm:rounded-[28px]">
          <div className="flex justify-center pb-2 pt-2.5 sm:hidden"><div className="h-1 w-10 rounded-full bg-white/20" /></div>

          <div className="flex items-center justify-between border-b border-violet-400/15 px-4 py-3 sm:px-5">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-violet-300/30 bg-violet-500/15 text-violet-200 shadow-[0_0_18px_rgba(168,85,247,0.18)]">
                <Bot className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-sm font-extrabold text-white">AI Maç Analizi</h2>
                <p className="truncate text-[10px] text-slate-400">{homeTeam} – {awayTeam}</p>
              </div>
            </div>
            <div className="mr-2 hidden items-center gap-1.5 rounded-full border border-cyan-300/20 bg-blue-500/10 px-2.5 py-1 text-[9px] font-semibold text-cyan-100 sm:flex">
              <Cpu className="h-3 w-3" /> Poisson + Form + Sezon
            </div>
            <button type="button" onClick={onClose} aria-label="Kapat" className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-slate-300 transition hover:bg-white/10">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-3.5 overflow-y-auto px-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3.5 sm:px-5 sm:pt-4">
            {/* CSS-only stadium header: no photo asset required */}
            <section className="relative isolate overflow-hidden rounded-2xl border border-violet-400/25 bg-[linear-gradient(110deg,#140c2d,#071327_48%,#071932)] px-3 py-3.5">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-12 bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.2),transparent_68%)]" />
              <div className="pointer-events-none absolute -left-5 top-2 h-16 w-24 -rotate-[25deg] bg-[radial-gradient(ellipse,rgba(217,70,239,0.24),transparent_70%)] blur-md" />
              <div className="pointer-events-none absolute -right-5 top-2 h-16 w-24 rotate-[25deg] bg-[radial-gradient(ellipse,rgba(34,211,238,0.23),transparent_70%)] blur-md" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-7 border-t border-emerald-300/10 bg-[linear-gradient(180deg,rgba(16,185,129,0.08),rgba(16,185,129,0.01))]" />

              <div className="relative mb-3 flex flex-wrap items-center justify-center gap-1.5 text-[9px] text-slate-300">
                {league && <span className="max-w-[55%] truncate rounded-full border border-white/10 bg-black/20 px-2 py-1">{league}</span>}
                {matchTime && <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-black/20 px-2 py-1"><CalendarDays className="h-3 w-3 text-violet-200" />{matchTime}</span>}
                {probability != null && <span className="rounded-full border border-lime-300/25 bg-lime-300/10 px-2 py-1 font-bold text-lime-200">3 golü geçmeme %{probability.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</span>}
              </div>

              <div className="relative grid grid-cols-[1fr,auto,1fr] items-center gap-2">
                <div className="flex min-w-0 flex-col items-center text-center">
                  <span className="grid h-11 w-11 place-items-center rounded-xl border-2 border-white/50 text-sm font-black text-white shadow-[0_0_18px_rgba(59,130,246,0.3)]" style={{ backgroundColor: `${homeColor}88` }}>{homeInitials}</span>
                  <span className="mt-1.5 max-w-full truncate text-xs font-extrabold text-white">{homeTeam}</span>
                  <span className="text-[9px] text-slate-400">Ev sahibi</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-violet-200/70">VS</span>
                  <div className="h-7 w-px bg-gradient-to-b from-transparent via-violet-300/50 to-transparent" />
                </div>
                <div className="flex min-w-0 flex-col items-center text-center">
                  <span className="grid h-11 w-11 place-items-center rounded-xl border-2 border-white/50 text-sm font-black text-white shadow-[0_0_18px_rgba(168,85,247,0.3)]" style={{ backgroundColor: `${awayColor}88` }}>{awayInitials}</span>
                  <span className="mt-1.5 max-w-full truncate text-xs font-extrabold text-white">{awayTeam}</span>
                  <span className="text-[9px] text-slate-400">Deplasman</span>
                </div>
              </div>
            </section>

            <section className="overflow-hidden rounded-2xl border border-violet-300/20 bg-[linear-gradient(120deg,rgba(91,33,182,0.14),rgba(7,13,28,0.92)_48%,rgba(30,64,175,0.12))]">
              <div className="flex items-center gap-2 border-b border-white/[0.06] px-3.5 py-2.5">
                <div className="grid h-6 w-6 place-items-center rounded-md border border-violet-300/20 bg-violet-400/10 text-[9px] font-black text-violet-200">AI</div>
                <h3 className="text-xs font-bold text-white">AI Analizi – Detaylı yorum</h3>
              </div>
              <div className="space-y-2 px-3.5 py-3">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-lime-400" />
                  <p className="text-[11px] leading-relaxed text-slate-200"><b className="text-white">Hücum:</b> {homeTeam} maç başına {goalValue(homeAttack)} gol atarken, {awayTeam} {goalValue(awayAttack)} gol atıyor.</p>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-lime-400" />
                  <p className="text-[11px] leading-relaxed text-slate-200"><b className="text-white">Savunma:</b> {homeTeam} maç başına {goalValue(homeDefense)} gol yiyor; {awayTeam} {goalValue(awayDefense)} gol yiyor.</p>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-lime-400" />
                  <p className="text-[11px] leading-relaxed text-slate-200"><b className="text-white">Maç senaryosu:</b> {scenarioText}</p>
                </div>
              </div>
            </section>

            <section className="overflow-hidden rounded-2xl border border-blue-300/20 bg-[linear-gradient(120deg,rgba(30,64,175,0.12),rgba(7,13,28,0.92)_50%,rgba(124,58,237,0.12))]">
              <div className="flex items-center gap-2 border-b border-white/[0.06] px-3.5 py-2.5">
                <span className="grid h-6 w-6 place-items-center rounded-md bg-violet-400/10 text-sm text-violet-200">◎</span>
                <h3 className="text-xs font-bold text-white">Skor beklentileri</h3>
              </div>
              <div className={`grid gap-2 p-2.5 ${scoreTiles.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
                {scoreTiles.map((tile) => (
                  <div key={tile.label} className={`flex min-h-[78px] flex-col items-center justify-center rounded-xl border px-1.5 py-2 text-center ${tile.color}`}>
                    <span className="text-[8px] font-semibold leading-tight text-slate-400">{tile.label}</span>
                    <span className="mt-1 text-lg font-black tabular-nums">{tile.value ?? '—'}</span>
                    {!firstHalfScore && tile.label === 'İlk yarı gol beklentisi' && firstHalfTotalExpected != null && (
                      <span className="mt-0.5 text-[8px] text-slate-500">{goalValue(firstHalfHomeExpected)} + {goalValue(firstHalfAwayExpected)}</span>
                    )}
                  </div>
                ))}
              </div>
            </section>

            <div className="rounded-xl border border-violet-300/10 bg-violet-400/[0.04] px-3 py-2 text-[9px] leading-relaxed text-slate-500">
              Bu analiz, kayıtlı takım istatistikleri ve model skor sıralamasına dayanır. Skor yüzdeleri mevcut veride bulunmadığı için gösterilmez.
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes slide-up {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }
        .animate-slide-up { animation: slide-up 0.3s ease-out; }
      `}</style>
    </>
  );
}
