'use client';

import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { 
  predictMatchScores, 
  calculateHTFTScenarios,
  formatScore,
  formatHTFTScenario,
  formatProbability,
  type ScorePredictionResult,
  type HalfTimeFullTimeScenario
} from './scorePredictor';

interface AIModalProps {
  isOpen: boolean;
  onClose: () => void;
  commentary: string;
  homeTeam: string;
  awayTeam: string;
  homeColor?: string;
  awayColor?: string;
  // Skor tahmini için gerekli veriler
  homeExpected?: number;
  awayExpected?: number;
  firstHalfHomeExpected?: number;
  firstHalfAwayExpected?: number;
}

export default function AIModal({ 
  isOpen, 
  onClose, 
  commentary, 
  homeTeam, 
  awayTeam, 
  homeColor = '#3B82F6', 
  awayColor = '#A855F7',
  homeExpected,
  awayExpected,
  firstHalfHomeExpected,
  firstHalfAwayExpected
}: AIModalProps) {
  // Takım isimlerini vurgulayan fonksiyon
  const highlightTeamNames = (text: string) => {
    // Önce takım isimlerini bul ve işaretle
    let highlighted = text;
    
    // Regex ile takım isimlerini bul (kelime sınırlarıyla)
    const homeRegex = new RegExp(`\\b${homeTeam}\\b`, 'g');
    const awayRegex = new RegExp(`\\b${awayTeam}\\b`, 'g');
    
    // Önce unique marker'larla değiştir (çakışmayı önlemek için)
    highlighted = highlighted.replace(homeRegex, '__HOME_TEAM__');
    highlighted = highlighted.replace(awayRegex, '__AWAY_TEAM__');
    
    // Şimdi JSX elementlerine dönüştür
    const parts = highlighted.split(/(__HOME_TEAM__|__AWAY_TEAM__)/);
    
    return parts.map((part, index) => {
      if (part === '__HOME_TEAM__') {
        return (
          <span
            key={index}
            style={{ color: homeColor }}
            className="font-semibold"
          >
            {homeTeam}
          </span>
        );
      } else if (part === '__AWAY_TEAM__') {
        return (
          <span
            key={index}
            style={{ color: awayColor }}
            className="font-semibold"
          >
            {awayTeam}
          </span>
        );
      }
      return part;
    });
  };

  // Skor tahminlerini hesapla
  const [showAllScores, setShowAllScores] = useState(false);
  const [showAllScenarios, setShowAllScenarios] = useState(false);
  const [scorePredictions, setScorePredictions] = useState<ScorePredictionResult | null>(null);
  const [htftScenarios, setHtftScenarios] = useState<{
    scenarios: HalfTimeFullTimeScenario[];
    hasSecondHalfData: boolean;
    dataQuality: 'full' | 'estimated' | 'insufficient';
  } | null>(null);

  useEffect(() => {
    if (isOpen && homeExpected !== undefined && awayExpected !== undefined) {
      // Maç sonu skor tahmini
      const predictions = predictMatchScores(homeExpected, awayExpected);
      setScorePredictions(predictions);
      
      // İY/MS Senaryoları
      const scenarios = calculateHTFTScenarios(
        homeExpected,
        awayExpected,
        firstHalfHomeExpected,
        firstHalfAwayExpected
      );
      setHtftScenarios(scenarios);
    }
  }, [isOpen, homeExpected, awayExpected, firstHalfHomeExpected, firstHalfAwayExpected]);

  // ESC tuşu ile kapatma
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    
    if (isOpen) {
      document.addEventListener('keydown', handleEsc);
      // Scroll'u engelle
      document.body.style.overflow = 'hidden';
    }
    
    return () => {
      document.removeEventListener('keydown', handleEsc);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 transition-opacity"
        onClick={onClose}
      />

      {/* Modal - Bottom Slide Up Drawer */}
      <div className="fixed inset-x-0 bottom-0 z-50 animate-slide-up">
        <div className="bg-gradient-to-br from-[#13111C] to-[#0D0B14] rounded-t-[28px] border-t border-x border-purple-500/30 shadow-2xl shadow-purple-900/50 max-h-[75vh] overflow-hidden flex flex-col">
          {/* Handle Bar */}
          <div className="flex justify-center pt-2.5 pb-1.5">
            <div className="w-10 h-1 bg-gray-600 rounded-full"></div>
          </div>

          {/* Header */}
          <div className="px-5 py-3 border-b border-purple-500/20 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              {/* AI Icon */}
              <div className="w-9 h-9 bg-gradient-to-br from-purple-600 to-purple-700 rounded-xl flex items-center justify-center">
                <svg className="w-4 h-4 text-yellow-300" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              </div>
              
              <div>
                <h3 className="text-white font-bold text-base">AI Analiz</h3>
                <p className="text-gray-400 text-[10px]">{homeTeam} - {awayTeam}</p>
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

          {/* Content - Scrollable */}
          <div className="flex-1 overflow-y-auto px-5 py-4">
            {/* Commentary Text */}
            <div className="space-y-3 text-gray-300 text-xs leading-relaxed">
              {commentary.split('\n\n').map((paragraph, idx) => {
                // **bold** markdown'ı işle
                const parts = paragraph.split(/(\*\*.*?\*\*)/g);
                
                return (
                  <p key={idx} className="text-left">
                    {parts.map((part, partIdx) => {
                      if (part.startsWith('**') && part.endsWith('**')) {
                        // Bold text - içindeki takım isimlerini de vurgula
                        const boldText = part.slice(2, -2);
                        return (
                          <strong key={partIdx} className="font-bold text-white text-[13px]">
                            {highlightTeamNames(boldText)}
                          </strong>
                        );
                      }
                      // Normal text - takım isimlerini vurgula
                      return <span key={partIdx}>{highlightTeamNames(part)}</span>;
                    })}
                  </p>
                );
              })}
            </div>

            {/* Score Predictions Section */}
            {scorePredictions && (
              <div className="mt-5 space-y-3">
                {/* Divider */}
                <div className="w-full h-px bg-gradient-to-r from-transparent via-purple-500/40 to-transparent"></div>
                
                {/* Title */}
                <div className="flex items-center gap-2">
                  <span className="text-lg">🎯</span>
                  <h4 className="text-white font-bold text-sm">Maç Sonu Skor Tahminleri</h4>
                  <span className="text-gray-500 text-[10px]">(Poisson modeli)</span>
                </div>

                {/* Top 3 Scores */}
                <div className="space-y-2">
                  {scorePredictions.topScores.map((score, idx) => (
                    <div
                      key={idx}
                      className={`flex items-center justify-between p-2.5 rounded-lg border transition-all ${
                        idx === 0
                          ? 'bg-purple-600/20 border-purple-500/50'
                          : 'bg-white/5 border-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {idx === 0 && <span className="text-yellow-400 text-xs">⭐</span>}
                        <span className="text-white font-bold text-sm">
                          {formatScore(score)}
                        </span>
                      </div>
                      <span className={`text-xs font-semibold ${
                        idx === 0 ? 'text-purple-300' : 'text-gray-400'
                      }`}>
                        %{formatProbability(score.probability)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Show All Scores Toggle */}
                {scorePredictions.allUnder35Scores.length > 3 && (
                  <button
                    onClick={() => setShowAllScores(!showAllScores)}
                    className="w-full py-2 text-purple-400 text-xs font-semibold hover:text-purple-300 transition-colors"
                  >
                    {showAllScores ? '▲ Daha Az Göster' : '▼ Tüm Skorları Göster'}
                  </button>
                )}

                {/* All Scores (Collapsible) */}
                {showAllScores && (
                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    {scorePredictions.allUnder35Scores.slice(3).map((score, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-2 rounded-lg bg-white/5 border border-white/10"
                      >
                        <span className="text-gray-300 text-xs">
                          {formatScore(score)}
                        </span>
                        <span className="text-gray-500 text-xs">
                          %{formatProbability(score.probability)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* 4+ Goal Risk */}
                {scorePredictions.over35Risk > 0.05 && (
                  <div className="p-2.5 bg-orange-500/10 border border-orange-500/30 rounded-lg">
                    <div className="flex items-start gap-2">
                      <span className="text-orange-400 text-xs mt-0.5">⚠️</span>
                      <div className="flex-1">
                        <p className="text-orange-300 text-[10px] font-semibold">
                          4+ Gol Riski: %{formatProbability(scorePredictions.over35Risk)}
                        </p>
                        <p className="text-orange-400/70 text-[9px] mt-0.5">
                          Maç 3.5 üst bitebilir
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* HT/FT Scenarios */}
            {htftScenarios && htftScenarios.scenarios.length > 0 && (
              <div className="mt-5 space-y-3">
                {/* Divider */}
                <div className="w-full h-px bg-gradient-to-r from-transparent via-blue-500/40 to-transparent"></div>
                
                {/* Title */}
                <div className="flex items-center gap-2">
                  <span className="text-lg">⏱️</span>
                  <h4 className="text-white font-bold text-sm">İY / MS Skor Senaryoları</h4>
                  {htftScenarios.dataQuality === 'estimated' && (
                    <span className="text-yellow-500 text-[9px]">⚠️ Tahmin</span>
                  )}
                </div>

                {/* Data Quality Warning */}
                {htftScenarios.dataQuality !== 'full' && (
                  <div className="p-2 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                    <p className="text-yellow-300 text-[9px] leading-relaxed">
                      İkinci yarı verisi sınırlı. Olasılıklar tam maç beklentisinden türetilmiştir.
                    </p>
                  </div>
                )}

                {/* Top 5 Scenarios */}
                <div className="space-y-1.5">
                  {htftScenarios.scenarios.slice(0, 5).map((scenario, idx) => (
                    <div
                      key={idx}
                      className={`p-2.5 rounded-lg border transition-all ${
                        idx === 0
                          ? 'bg-blue-600/20 border-blue-500/50'
                          : 'bg-white/5 border-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          {idx === 0 && <span className="text-yellow-400 text-xs">⭐</span>}
                          <span className="text-white font-bold text-xs">
                            {scenario.htHome}-{scenario.htAway}
                          </span>
                          <span className="text-gray-500 text-xs">→</span>
                          <span className="text-blue-200 font-bold text-xs">
                            {scenario.ftHome}-{scenario.ftAway}
                          </span>
                        </div>
                        <span className={`text-xs font-semibold ${
                          idx === 0 ? 'text-blue-300' : 'text-gray-400'
                        }`}>
                          %{formatProbability(scenario.combinedProbability)}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-[9px] text-gray-500">
                        <span>İY: %{formatProbability(scenario.htProbability)}</span>
                        <span>•</span>
                        <span>2.Yarı: {scenario.secondHalfHomeGoals}-{scenario.secondHalfAwayGoals}</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Show All Scenarios Toggle */}
                {htftScenarios.scenarios.length > 5 && (
                  <button
                    onClick={() => setShowAllScenarios(!showAllScenarios)}
                    className="w-full py-2 text-blue-400 text-xs font-semibold hover:text-blue-300 transition-colors"
                  >
                    {showAllScenarios ? '▲ Daha Az Göster' : '▼ Tüm Senaryoları Göster'}
                  </button>
                )}

                {/* All Scenarios (Collapsible) */}
                {showAllScenarios && (
                  <div className="space-y-1.5 max-h-64 overflow-y-auto">
                    {htftScenarios.scenarios.slice(5).map((scenario, idx) => (
                      <div
                        key={idx}
                        className="p-2 rounded-lg bg-white/5 border border-white/10"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-gray-300 text-xs">
                            {scenario.htHome}-{scenario.htAway} → {scenario.ftHome}-{scenario.ftAway}
                          </span>
                          <span className="text-gray-500 text-xs">
                            %{formatProbability(scenario.combinedProbability)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Footer Note */}
            <div className="mt-4 p-3 bg-purple-500/10 border border-purple-500/30 rounded-xl">
              <div className="flex items-start gap-2">
                <span className="text-purple-400 text-xs mt-0.5">ℹ️</span>
                <p className="text-gray-400 text-[10px] leading-relaxed">
                  Bu analiz, takımların istatistiksel verilerinin birbirleriyle etkileşimi değerlendirilerek oluşturulmuştur. 
                  Yalnızca bilgilendirme amaçlıdır, bahis tavsiyesi değildir.
                </p>
              </div>
            </div>
          </div>

          {/* Bottom Padding for iOS */}
          <div className="pb-4"></div>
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
