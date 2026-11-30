'use client';

import { X } from 'lucide-react';
import { useState } from 'react';
import { calculateCombinations, generateShareCode, type CombinationResult } from './combinationCalculator';

interface Match {
  match_uuid: string;
  home_team: string;
  away_team: string;
  league: string;
  datetime: string;
  home_expected_goal?: number;
  away_expected_goal?: number;
  first_half_home_expected?: number;
  first_half_away_expected?: number;
}

interface CombinationModalProps {
  isOpen: boolean;
  onClose: () => void;
  matches: Match[];
  onCombinationCreated: (result: CombinationResult, shareCode: string) => void;
}

export default function CombinationModal({ isOpen, onClose, matches, onCombinationCreated }: CombinationModalProps) {
  const [selectedMatches, setSelectedMatches] = useState<Match[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [calculating, setCalculating] = useState(false);

  if (!isOpen) return null;

  const toggleMatchSelection = (match: Match) => {
    if (selectedMatches.find(m => m.match_uuid === match.match_uuid)) {
      // Seçimi kaldır
      setSelectedMatches(selectedMatches.filter(m => m.match_uuid !== match.match_uuid));
    } else if (selectedMatches.length < 2) {
      // Yeni maç ekle (maksimum 2)
      setSelectedMatches([...selectedMatches, match]);
    }
  };

  const isSelected = (uuid: string) => {
    return selectedMatches.some(m => m.match_uuid === uuid);
  };

  const filteredMatches = matches.filter(match => 
    match.home_team.toLowerCase().includes(searchTerm.toLowerCase()) ||
    match.away_team.toLowerCase().includes(searchTerm.toLowerCase()) ||
    match.league.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Majör ligler listesi (page.tsx'teki ile aynı)
  const majorLeagues = [
    'Türkiye Süper Lig', 'Türkiye 1. Lig',
    'Almanya Bundesliga', 'Almanya 2. Bundesliga',
    'İspanya LaLiga', 'İspanya LaLiga 2',
    'İtalya Serie A', 'İtalya Serie B',
    'İngiltere Premier Lig', 'İngiltere Championship',
    'Belçika Pro Lig', 'Belçika 1. Lig B',
    'Portekiz Premier Lig', 'Portekiz 2. Lig',
    'Brezilya Serie A', 'Brezilya Serie B',
    'Fransa Ligue 1', 'Fransa Ligue 2',
    'Hollanda Eredivisie', 'Hollanda Eerste Divisie',
    'Norveç Eliteserien', 'Norveç 1. Lig',
    'Meksika Liga MX', 'Meksika Liga de Expansión MX',
    'Arjantin Premier Lig',
    'Rusya Premier Lig'
  ];

  const isMajorLeague = (league: string): boolean => {
    return majorLeagues.includes(league);
  };

  // Majör ve genel ligleri ayır
  const majorMatches = filteredMatches.filter(match => isMajorLeague(match.league));
  const generalMatches = filteredMatches.filter(match => !isMajorLeague(match.league));

  const formatTime = (datetime: string) => {
    const parts = datetime.split(' ');
    return parts[1]?.substring(0, 5) || datetime;
  };

  const handleCalculate = async () => {
    if (selectedMatches.length !== 2) return;
    
    setCalculating(true);

    try {
      const match1 = selectedMatches[0];
      const match2 = selectedMatches[1];

      // Eksik veri kontrolü
      if (!match1.home_expected_goal || !match1.away_expected_goal ||
          !match1.first_half_home_expected || !match1.first_half_away_expected ||
          !match2.home_expected_goal || !match2.away_expected_goal ||
          !match2.first_half_home_expected || !match2.first_half_away_expected) {
        alert('Seçilen maçlarda yeterli istatistik verisi yok. Lütfen başka maçlar seçin.');
        setCalculating(false);
        return;
      }

      // Kombinasyonları hesapla
      const result = calculateCombinations(
        {
          match_uuid: match1.match_uuid,
          home_team: match1.home_team,
          away_team: match1.away_team,
          league: match1.league,
          datetime: match1.datetime,
          home_expected_goal: match1.home_expected_goal,
          away_expected_goal: match1.away_expected_goal,
          first_half_home_expected: match1.first_half_home_expected,
          first_half_away_expected: match1.first_half_away_expected
        },
        {
          match_uuid: match2.match_uuid,
          home_team: match2.home_team,
          away_team: match2.away_team,
          league: match2.league,
          datetime: match2.datetime,
          home_expected_goal: match2.home_expected_goal,
          away_expected_goal: match2.away_expected_goal,
          first_half_home_expected: match2.first_half_home_expected,
          first_half_away_expected: match2.first_half_away_expected
        }
      );

      if (result.allCoupons.length === 0) {
        alert('Kombinasyon oluşturulamadı. Maçlarda yeterli İY/MS senaryosu yok.');
        setCalculating(false);
        return;
      }

      // Paylaşım kodu oluştur
      const shareCode = generateShareCode();

      // Veritabanına kaydet
      const response = await fetch('/api/combinations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shareCode,
          match1_uuid: match1.match_uuid,
          match2_uuid: match2.match_uuid,
          match1_info: {
            home_team: match1.home_team,
            away_team: match1.away_team,
            league: match1.league,
            datetime: match1.datetime
          },
          match2_info: {
            home_team: match2.home_team,
            away_team: match2.away_team,
            league: match2.league,
            datetime: match2.datetime
          },
          coupons: result.allCoupons
        })
      });

      const saveResult = await response.json();

      if (!saveResult.success) {
        console.error('Save failed:', saveResult);
        alert(`Kaydetme hatası: ${saveResult.details || saveResult.error}`);
        // Yine de sonucu göster ama paylaşım olmayacak
        onCombinationCreated(result, '');
      } else {
        onCombinationCreated(result, shareCode);
      }

      onClose();
    } catch (error) {
      console.error('Calculation error:', error);
      alert('Kombinasyon hesaplanırken hata oluştu.');
    } finally {
      setCalculating(false);
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 transition-opacity"
        onClick={onClose}
      />

      {/* Modal - Bottom Slide Up Drawer */}
      <div className="fixed inset-x-0 bottom-0 z-50 animate-slide-up">
        <div className="bg-gradient-to-br from-[#13111C] to-[#0D0B14] rounded-t-[28px] border-t border-x border-purple-500/30 shadow-2xl shadow-purple-900/50 max-h-[85vh] overflow-hidden flex flex-col">
          {/* Handle Bar */}
          <div className="flex justify-center pt-2.5 pb-1.5">
            <div className="w-10 h-1 bg-gray-600 rounded-full"></div>
          </div>

          {/* Header */}
          <div className="px-5 py-3 border-b border-purple-500/20">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 bg-gradient-to-br from-purple-600 to-purple-700 rounded-xl flex items-center justify-center">
                  <span className="text-xl">⚡</span>
                </div>
                
                <div>
                  <h3 className="text-white font-bold text-base">İY / MS Kombinasyonları</h3>
                  <p className="text-gray-400 text-[10px]">
                    {selectedMatches.length}/2 maç seçildi
                  </p>
                </div>
              </div>

              {/* Close Button */}
              <button
                onClick={onClose}
                className="w-7 h-7 bg-white/5 hover:bg-white/10 rounded-full flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4 text-gray-400" strokeWidth={2} />
              </button>
            </div>

            {/* Search Bar */}
            <div className="relative mt-3">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Takım veya lig ara..."
                className="w-full h-10 pl-10 pr-4 bg-white/5 border border-white/10 rounded-xl text-white text-sm placeholder-gray-500 focus:outline-none focus:border-purple-500/50 transition-all"
              />
              <svg
                className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>

          {/* Content - Scrollable Match List */}
          <div className="flex-1 overflow-y-auto px-5 py-4">
            {/* Info Card */}
            <div className="mb-4 p-3 bg-purple-500/10 border border-purple-500/30 rounded-xl">
              <div className="flex items-start gap-2">
                <span className="text-purple-400 text-sm mt-0.5">ℹ️</span>
                <p className="text-gray-300 text-[10px] leading-relaxed">
                  İki maç seçin. Sistemimiz her iki maçın İY/MS skor senaryolarını birleştirerek en yüksek olasılıklı kombinasyonları size sunacak.
                </p>
              </div>
            </div>

            {/* Match List */}
            <div className="space-y-2">
              {/* Majör Ligler */}
              {majorMatches.length > 0 && (
                <div className="mb-4">
                  <h4 className="text-purple-300 text-xs font-bold mb-2 flex items-center gap-1.5 px-1">
                    <span>⭐</span>
                    <span>Majör Ligler ({majorMatches.length})</span>
                  </h4>
                  <div className="space-y-2">
                    {majorMatches.map((match) => {
                      const selected = isSelected(match.match_uuid);
                      const selectionIndex = selectedMatches.findIndex(m => m.match_uuid === match.match_uuid);
                      
                      return (
                        <button
                          key={match.match_uuid}
                          onClick={() => toggleMatchSelection(match)}
                          disabled={!selected && selectedMatches.length >= 2}
                          className={`w-full p-3 rounded-xl border transition-all text-left ${
                            selected
                              ? 'bg-purple-600/20 border-purple-500/50'
                              : selectedMatches.length >= 2
                              ? 'bg-white/5 border-white/5 opacity-40 cursor-not-allowed'
                              : 'bg-white/5 border-white/10 hover:border-purple-500/30'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            {/* Selection Badge */}
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 font-bold text-xs ${
                              selected
                                ? 'bg-purple-600 text-white'
                                : 'bg-white/10 text-gray-500'
                            }`}>
                              {selected ? selectionIndex + 1 : ''}
                            </div>

                            {/* Match Info */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="text-white text-xs font-semibold truncate">
                                  {match.home_team} - {match.away_team}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 text-[10px]">
                                <span className="text-gray-500">{formatTime(match.datetime)}</span>
                                <span className="text-gray-600">•</span>
                                <span className="text-purple-400 truncate">{match.league}</span>
                              </div>
                            </div>

                            {/* Checkmark */}
                            {selected && (
                              <div className="flex-shrink-0">
                                <svg className="w-5 h-5 text-purple-400" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                </svg>
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Genel Ligler */}
              {generalMatches.length > 0 && (
                <div>
                  <h4 className="text-blue-300 text-xs font-bold mb-2 flex items-center gap-1.5 px-1">
                    <span>🌍</span>
                    <span>Genel Ligler ({generalMatches.length})</span>
                  </h4>
                  <div className="space-y-2">
                    {generalMatches.map((match) => {
                      const selected = isSelected(match.match_uuid);
                      const selectionIndex = selectedMatches.findIndex(m => m.match_uuid === match.match_uuid);
                      
                      return (
                        <button
                          key={match.match_uuid}
                          onClick={() => toggleMatchSelection(match)}
                          disabled={!selected && selectedMatches.length >= 2}
                          className={`w-full p-3 rounded-xl border transition-all text-left ${
                            selected
                              ? 'bg-purple-600/20 border-purple-500/50'
                              : selectedMatches.length >= 2
                              ? 'bg-white/5 border-white/5 opacity-40 cursor-not-allowed'
                              : 'bg-white/5 border-white/10 hover:border-purple-500/30'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            {/* Selection Badge */}
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 font-bold text-xs ${
                              selected
                                ? 'bg-purple-600 text-white'
                                : 'bg-white/10 text-gray-500'
                            }`}>
                              {selected ? selectionIndex + 1 : ''}
                            </div>

                            {/* Match Info */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="text-white text-xs font-semibold truncate">
                                  {match.home_team} - {match.away_team}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 text-[10px]">
                                <span className="text-gray-500">{formatTime(match.datetime)}</span>
                                <span className="text-gray-600">•</span>
                                <span className="text-blue-400 truncate">{match.league}</span>
                              </div>
                            </div>

                            {/* Checkmark */}
                            {selected && (
                              <div className="flex-shrink-0">
                                <svg className="w-5 h-5 text-purple-400" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                </svg>
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {filteredMatches.length === 0 && (
              <div className="text-center py-12">
                <p className="text-gray-500 text-sm">Maç bulunamadı</p>
              </div>
            )}
          </div>

          {/* Footer - Continue Button */}
          <div className="px-5 py-4 border-t border-purple-500/20 bg-black/20">
            <button
              onClick={handleCalculate}
              disabled={selectedMatches.length !== 2 || calculating}
              className={`w-full h-14 rounded-xl font-bold text-sm transition-all ${
                selectedMatches.length === 2 && !calculating
                  ? 'bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 text-white shadow-lg shadow-purple-900/50'
                  : 'bg-white/5 text-gray-500 cursor-not-allowed'
              }`}
            >
              {calculating ? (
                <div className="flex items-center justify-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  <span>Hesaplanıyor...</span>
                </div>
              ) : selectedMatches.length === 2 ? (
                'Kombinasyonları Hesapla →'
              ) : (
                `${2 - selectedMatches.length} Maç Daha Seçin`
              )}
            </button>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes slide-up {
          from {
            transform: translateY(100%);
          }
          to {
            transform: translateY(0);
          }
        }
        
        .animate-slide-up {
          animation: slide-up 0.3s ease-out;
        }
      `}</style>
    </>
  );
}
