'use client';

import { useEffect, useState } from 'react';
import { Check, ChevronRight, Circle, X, Sparkles, Ticket, Target } from 'lucide-react';
import { getSmartCouponFilterOption, type SmartCouponFilterMode } from '@/lib/smartCouponFilter';

export interface SmartCouponRecommendation {
  match: {
    id: number;
    match_uuid?: string | null;
    home_team: string;
    away_team: string;
    league?: string;
    time?: string;
  };
  recommendation: 'MS1' | 'MSX' | 'MS2';
  selection_type: 'favorite' | 'balanced';
  selection_label: string;
  recommended_odds: number;
  home_expected_goal: number;
  away_expected_goal: number;
  model_gap: number;
  profile: {
    home_attack: number;
    away_attack: number;
    home_conceded: number;
    away_conceded: number;
  };
}

interface SmartCouponModalProps {
  isOpen: boolean;
  onClose: () => void;
  recommendations: SmartCouponRecommendation[];
  analyzedCount: number;
  filterMode: SmartCouponFilterMode;
  onAddToCoupon: (recommendations: SmartCouponRecommendation[]) => void;
}

function choiceLabel(recommendation: SmartCouponRecommendation['recommendation']) {
  if (recommendation === 'MS1') return 'Ev sahibi kazanır';
  if (recommendation === 'MS2') return 'Deplasman kazanır';
  return 'Beraberlik';
}

export default function SmartCouponModal({
  isOpen,
  onClose,
  recommendations,
  analyzedCount,
  filterMode,
  onAddToCoupon,
}: SmartCouponModalProps) {
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [selectedDetails, setSelectedDetails] = useState<SmartCouponRecommendation | null>(null);

  useEffect(() => {
    if (isOpen) setSelectedIds(new Set(recommendations.map((item) => item.match.id)));
  }, [isOpen, recommendations]);

  if (!isOpen) return null;

  const selectedRecommendations = recommendations.filter((item) => selectedIds.has(item.match.id));
  const totalOdds = selectedRecommendations.reduce((total, item) => total * item.recommended_odds, 1);
  const filterOption = getSmartCouponFilterOption(filterMode);

  const toggleSelection = (matchId: number) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(matchId)) next.delete(matchId);
      else next.add(matchId);
      return next;
    });
  };

  const addSelected = () => {
    if (selectedRecommendations.length === 0) return;
    onClose();
    window.setTimeout(() => onAddToCoupon(selectedRecommendations), 150);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4">
      <section className="flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-white/10 bg-[#101027] shadow-[0_0_60px_rgba(129,59,255,0.3)] sm:max-w-2xl sm:rounded-3xl">
        <header className="flex flex-shrink-0 items-center justify-between border-b border-white/10 bg-gradient-to-r from-[#5424a8] to-[#813BFF] px-4 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="rounded-xl bg-white/15 p-2"><Sparkles className="h-5 w-5 text-white" /></span>
            <div className="min-w-0">
              <h2 className="truncate text-base font-bold text-white">Akıllı Kupon Önerileri</h2>
              <p className="text-xs text-white/75">{analyzedCount} maç favori ve denge kuralıyla incelendi</p>
            </div>
          </div>
          <button onClick={onClose} aria-label="Kapat" className="rounded-full p-2 text-white/75 hover:bg-white/10 hover:text-white">
            <X size={20} />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {recommendations.length === 0 ? (
            <div className="flex min-h-56 flex-col items-center justify-center text-center">
              <Target className="mb-3 h-10 w-10 text-[#A78BFA]" />
              <h3 className="font-bold text-white">Öneri bulunamadı</h3>
              <p className="mt-2 max-w-sm text-sm text-[#A5A5C5]">
                Bu maçlarda favori veya dengeli seçim için yeterli maç detayı ya da oran bulunamadı.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-xl border border-[#8B5CF6]/25 bg-[#171633] px-3 py-2.5 text-xs text-[#C8C5DE]">
                {filterMode === 'all'
                  ? 'Bültendeki tüm maçlar skor tahmini sayfasındaki mevcut favori/beraberlik kurallarıyla analiz edildi. Ek seçicilik filtresi uygulanmadı.'
                  : `${filterOption.label}: ${filterOption.description}. Yalnızca bu eşikleri geçen favoriler gösterilir; beraberlik seçimleri bu kademelerde listelenmez.`}
                {' '}Toplam gol filtresi uygulanmadı.
              </div>
              {recommendations.map((item) => {
                const selected = selectedIds.has(item.match.id);
                const balanced = item.selection_type === 'balanced';
                return (
                  <article
                    key={item.match.id}
                    className={`overflow-hidden rounded-[19px] border transition-colors ${
                      selected
                        ? 'border-[#00E99A]/60 bg-[#101B21]'
                        : 'border-white/10 bg-[#10131E] hover:border-violet-300/30'
                    }`}
                  >
                    <div className="flex items-stretch gap-2.5 p-3">
                      <button
                        type="button"
                        onClick={() => toggleSelection(item.match.id)}
                        aria-pressed={selected}
                        aria-label={`${item.match.home_team} – ${item.match.away_team} maçını ${selected ? 'kupondan çıkar' : 'kupona seç'}`}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${
                          selected
                            ? 'border-[#00E99A]/40 bg-[#00E99A]/10 text-[#00E99A]'
                            : 'border-white/10 bg-white/[0.03] text-[#77758B]'
                        }`}>
                          {selected ? <Check size={16} /> : <Circle size={16} />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="mb-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="truncate text-[10px] font-medium text-slate-500">{item.match.league || 'Lig bilgisi yok'}</span>
                            {item.match.time && <span className="text-[10px] text-slate-500">· {item.match.time.split(' ').pop()}</span>}
                          </span>
                          <span className="block truncate text-sm font-extrabold tracking-tight text-slate-100">
                            {item.match.home_team} <span className="px-1 text-violet-300">vs</span> {item.match.away_team}
                          </span>
                          <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            <span className={`rounded-full border px-2 py-0.5 text-[9px] font-bold ${
                              balanced
                                ? 'border-amber-400/30 bg-amber-400/[0.08] text-amber-300'
                                : 'border-sky-400/30 bg-sky-400/[0.08] text-sky-300'
                            }`}>
                              {balanced ? 'Dengeli maç' : 'Favori'}
                            </span>
                            <span className="text-[10px] text-slate-400">{choiceLabel(item.recommendation)}</span>
                          </span>
                        </span>
                        <span className="shrink-0 self-center text-right">
                          <span className="block text-[9px] text-slate-500">Oran</span>
                          <span className="text-base font-extrabold text-violet-300">{item.recommended_odds.toFixed(2)}</span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedDetails(item)}
                        className="flex shrink-0 flex-col items-center justify-center gap-1 self-center rounded-xl border border-white/[0.08] bg-white/[0.035] px-2.5 py-2 text-[9px] font-bold text-slate-300 transition hover:border-violet-300/30 hover:bg-violet-400/10 hover:text-white"
                      >
                        Detay <ChevronRight size={13} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        <footer className="flex-shrink-0 border-t border-white/10 bg-[#101027] p-4">
          {recommendations.length > 0 && (
            <div className="mb-3 flex items-center justify-between gap-3 text-xs">
              <span className="text-[#A5A5C5]">Seçili maç: <b className="text-white">{selectedRecommendations.length}</b></span>
              <span className="text-[#00E99A]">Toplam oran: <b>{totalOdds.toFixed(2)}</b></span>
            </div>
          )}
          <button
            type="button"
            onClick={addSelected}
            disabled={selectedRecommendations.length === 0}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#813BFF] to-[#A04BFF] py-3 font-bold text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Ticket size={18} /> Kupona Ekle ({selectedRecommendations.length} maç)
          </button>
        </footer>
      </section>
      {selectedDetails && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setSelectedDetails(null)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedDetails.match.home_team} ve ${selectedDetails.match.away_team} maç detayı`}
            onClick={(event) => event.stopPropagation()}
            className="max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-[24px] border border-violet-300/20 bg-[#10131E] shadow-[0_20px_80px_rgba(0,0,0,0.6)]"
          >
            <header className="flex items-start justify-between gap-3 border-b border-white/[0.07] px-4 py-4">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-violet-300/75">{selectedDetails.match.league || 'Maç analizi'}</p>
                <h3 className="mt-1 text-base font-extrabold leading-snug text-white">
                  {selectedDetails.match.home_team} – {selectedDetails.match.away_team}
                </h3>
                {selectedDetails.match.time && <p className="mt-1 text-xs text-slate-500">{selectedDetails.match.time}</p>}
              </div>
              <button
                type="button"
                aria-label="Detay penceresini kapat"
                onClick={() => setSelectedDetails(null)}
                className="shrink-0 rounded-full border border-white/10 bg-white/[0.03] p-2 text-slate-400 hover:text-white"
              >
                <X size={16} />
              </button>
            </header>

            <div className="space-y-3 p-4">
              <div className="rounded-2xl border border-violet-300/15 bg-gradient-to-br from-violet-500/[0.12] to-transparent p-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-slate-500">Sistem kararı</p>
                    <p className="mt-1 font-bold text-white">{choiceLabel(selectedDetails.recommendation)}</p>
                  </div>
                  <span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${
                    selectedDetails.selection_type === 'balanced'
                      ? 'border-amber-400/30 bg-amber-400/10 text-amber-300'
                      : 'border-sky-400/30 bg-sky-400/10 text-sky-300'
                  }`}>
                    {selectedDetails.selection_type === 'balanced' ? 'Dengeli maç' : 'Favori'}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <div className="rounded-xl border border-white/[0.05] bg-black/20 p-2">
                    <p className="text-[9px] text-slate-500">Ev sahibi beklentisi</p>
                    <p className="mt-0.5 text-sm font-extrabold text-lime-300">{selectedDetails.home_expected_goal.toFixed(2)}</p>
                  </div>
                  <div className="rounded-xl border border-white/[0.05] bg-black/20 p-2">
                    <p className="text-[9px] text-slate-500">Deplasman beklentisi</p>
                    <p className="mt-0.5 text-sm font-extrabold text-lime-300">{selectedDetails.away_expected_goal.toFixed(2)}</p>
                  </div>
                  <div className="rounded-xl border border-white/[0.05] bg-black/20 p-2">
                    <p className="text-[9px] text-slate-500">Beklenti farkı</p>
                    <p className="mt-0.5 text-sm font-extrabold text-white">{selectedDetails.model_gap.toFixed(2)}</p>
                  </div>
                  <div className="rounded-xl border border-white/[0.05] bg-black/20 p-2">
                    <p className="text-[9px] text-slate-500">Maç oranı</p>
                    <p className="mt-0.5 text-sm font-extrabold text-violet-300">{selectedDetails.recommended_odds.toFixed(2)}</p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-3.5">
                <div className="mb-3 flex items-center justify-between">
                  <h4 className="text-xs font-bold text-white">Kurala göre takım profili</h4>
                  <span className="text-[10px] text-slate-500">gol / maç</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { name: selectedDetails.match.home_team, attack: selectedDetails.profile.home_attack, conceded: selectedDetails.profile.home_conceded },
                    { name: selectedDetails.match.away_team, attack: selectedDetails.profile.away_attack, conceded: selectedDetails.profile.away_conceded },
                  ].map((team, index) => (
                    <div key={`${team.name}-${index}`} className="rounded-xl border border-white/[0.06] bg-black/20 p-2.5">
                      <p className="truncate text-[10px] font-bold text-slate-200">{team.name}</p>
                      <div className="mt-2 flex items-center justify-between gap-2 text-[10px]">
                        <span className="text-slate-500">Attığı</span>
                        <b className="text-lime-300">{team.attack.toFixed(2)}</b>
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2 text-[10px]">
                        <span className="text-slate-500">Yediği</span>
                        <b className="text-violet-300">{team.conceded.toFixed(2)}</b>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <p className="text-[10px] leading-relaxed text-slate-500">
                Karar, skor tahminindeki gol atma/yeme ve beraberlik eşiği kurallarıyla verildi. Toplam gol sayısı için filtre uygulanmadı.
              </p>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
