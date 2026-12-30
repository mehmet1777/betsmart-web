'use client';

import { useEffect, useState } from 'react';
import { Check, Circle, X, Sparkles, Ticket, Target } from 'lucide-react';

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
  onAddToCoupon,
}: SmartCouponModalProps) {
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (isOpen) setSelectedIds(new Set(recommendations.map((item) => item.match.id)));
  }, [isOpen, recommendations]);

  if (!isOpen) return null;

  const selectedRecommendations = recommendations.filter((item) => selectedIds.has(item.match.id));
  const totalOdds = selectedRecommendations.reduce((total, item) => total * item.recommended_odds, 1);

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
                Maçlar skor tahmini sayfasındaki favori/beraberlik kurallarıyla sıralandı. Toplam gol filtresi uygulanmadı.
              </div>
              {recommendations.map((item) => {
                const selected = selectedIds.has(item.match.id);
                const balanced = item.selection_type === 'balanced';
                return (
                  <button
                    type="button"
                    key={item.match.id}
                    onClick={() => toggleSelection(item.match.id)}
                    aria-pressed={selected}
                    className={`w-full rounded-2xl border p-3 text-left transition-colors ${
                      selected
                        ? 'border-[#00E99A]/70 bg-[#102522]'
                        : 'border-white/10 bg-[#171633] hover:border-[#8B5CF6]/50'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span className={`mt-0.5 shrink-0 ${selected ? 'text-[#00E99A]' : 'text-[#77758B]'}`}>
                        {selected ? <Check size={19} /> : <Circle size={19} />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-white">{item.match.home_team} – {item.match.away_team}</span>
                          <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                            balanced
                              ? 'border-amber-400/30 bg-amber-400/10 text-amber-300'
                              : 'border-sky-400/30 bg-sky-400/10 text-sky-300'
                          }`}>
                            {balanced ? 'Dengeli maç' : 'Favori'}
                          </span>
                        </span>
                        <span className="mt-1 block text-xs text-[#A5A5C5]">
                          {[item.match.league, item.match.time].filter(Boolean).join(' · ')}
                        </span>

                        <span className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/5 bg-black/20 px-3 py-2">
                          <span>
                            <span className="block text-[10px] uppercase tracking-wide text-[#8886A0]">Sistem seçimi</span>
                            <span className="text-sm font-bold text-white">{choiceLabel(item.recommendation)}</span>
                          </span>
                          <span className="text-right">
                            <span className="block text-[10px] text-[#8886A0]">Maç oranı</span>
                            <span className="font-bold text-[#A78BFA]">{item.recommended_odds.toFixed(2)}</span>
                          </span>
                        </span>

                        <span className="mt-2 grid grid-cols-3 gap-2 text-[10px]">
                          <span className="rounded-lg bg-black/20 px-2 py-1.5 text-[#C8C5DE]">
                            Ev sahibi beklentisi <b className="ml-1 text-white">{item.home_expected_goal.toFixed(2)}</b>
                          </span>
                          <span className="rounded-lg bg-black/20 px-2 py-1.5 text-[#C8C5DE]">
                            Deplasman beklentisi <b className="ml-1 text-white">{item.away_expected_goal.toFixed(2)}</b>
                          </span>
                          <span className="rounded-lg bg-black/20 px-2 py-1.5 text-[#C8C5DE]">
                            Fark <b className="ml-1 text-white">{item.model_gap.toFixed(2)}</b>
                          </span>
                        </span>
                      </span>
                    </div>
                  </button>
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
    </div>
  );
}
