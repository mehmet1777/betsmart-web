import React from 'react';
import Image from 'next/image';

interface StatsCardProps {
  reasons: string[];
  homeTeam: string;
  awayTeam: string;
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
  // 🆕 Sezon istatistikleri
  seasonHomeAttack?: number;
  seasonHomeDefense?: number;
  seasonAwayAttack?: number;
  seasonAwayDefense?: number;
  seasonExpectedHome?: number;
  seasonExpectedAway?: number;
  seasonExpectedTotal?: number;
  onAIClick?: () => void;
}

export default function StatsCard({ 
  reasons,
  homeTeam,
  awayTeam,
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
  onAIClick
}: StatsCardProps) {
  // State for first half accordion
  const [isFirstHalfOpen, setIsFirstHalfOpen] = React.useState(false);

  // Parse istatistikleri
  const h2hMatch = reasons.find(r => r.includes('H2H: Son'))?.match(/Son (\d+) macin (\d+) tanesi/);
  const homeMatch = reasons.find(r => r.includes('Ev sahibi: Son'))?.match(/Son (\d+) macin (\d+) tanesi/);
  const awayMatch = reasons.find(r => r.includes('Deplasman: Son'))?.match(/Son (\d+) macin (\d+) tanesi/);
  
  // İlk yarı
  const halfReason = reasons.find(r => r.includes('Ilk yari'));
  const halfHomeAvg = halfReason?.match(/Ev ([\d.]+)/)?.[1];
  const halfAwayAvg = halfReason?.match(/Deplasman ([\d.]+)/)?.[1];

  // İlk yarı için basitleştirilmiş hesaplama
  // Backend'den gelen değerler zaten toplam (attığı + yediği)
  // Biz sadece gösteriyoruz, yeni hesaplama yapmıyoruz
  const halfHomeValue = halfHomeAvg ? parseFloat(halfHomeAvg) : 0;
  const halfAwayValue = halfAwayAvg ? parseFloat(halfAwayAvg) : 0;
  const halfTotalExpected = halfHomeValue + halfAwayValue;

  // H2H sayıları
  const h2hCount = h2hMatch ? parseInt(h2hMatch[2]) : 0;
  const h2hTotal = h2hMatch ? parseInt(h2hMatch[1]) : 0;
  const homeCount = homeMatch ? parseInt(homeMatch[2]) : 0;
  const homeTotal = homeMatch ? parseInt(homeMatch[1]) : 0;
  const awayCount = awayMatch ? parseInt(awayMatch[2]) : 0;
  const awayTotal = awayMatch ? parseInt(awayMatch[1]) : 0;
  const totalCount = h2hCount + homeCount + awayCount;
  const totalMatches = h2hTotal + homeTotal + awayTotal;

  // Takım kısaltmaları (ilk 2 harf)
  const getInitials = (name: string) => {
    const words = name.split(' ');
    if (words.length >= 2) {
      return words.map(w => w[0]).join('').substring(0, 2).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  const homeInitials = getInitials(homeTeam);
  const awayInitials = getInitials(awayTeam);

  return (
    <div className="space-y-2.5">
      {/* Gol Analizi Bölümü */}
      {(homeExpectedGoal !== undefined || awayExpectedGoal !== undefined || totalExpectedGoal !== undefined) && (
        <div className="space-y-2">
          {/* Başlık + Toplam */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="text-purple-400 text-base">📊</span>
              <span className="text-white text-xs font-semibold">Gol Analizi</span>
            </div>
            {totalExpectedGoal !== undefined && totalExpectedGoal > 0 && (
              <div className="px-3 py-1 bg-purple-600/20 border border-purple-500/40 rounded-lg">
                <span className="text-purple-300 text-xs font-bold">Beklenen Toplam: {totalExpectedGoal.toFixed(2)}</span>
              </div>
            )}
          </div>
          
          {/* 🆕 Sezon Ortalaması */}
          {seasonExpectedTotal !== undefined && seasonExpectedTotal > 0 && (
            <div className="flex items-center justify-between pt-1 border-t border-purple-500/10">
              <div className="flex items-center gap-1.5">
                <span className="text-orange-400 text-sm">📈</span>
                <span className="text-gray-400 text-xs">Sezon Ortalaması:</span>
              </div>
              <div className="px-3 py-1 bg-orange-600/20 border border-orange-500/40 rounded-lg">
                <span className="text-orange-300 text-xs font-bold">{seasonExpectedTotal.toFixed(2)}</span>
              </div>
            </div>
          )}

          {/* Takım Kartları */}
          <div className="grid grid-cols-2 gap-2">
            {/* Ev Sahibi */}
            <div className="bg-gradient-to-br from-blue-600/10 to-blue-500/5 border border-blue-500/30 rounded-xl p-2.5">
              <div className="flex items-center gap-1.5 mb-2">
                <div className="w-7 h-7 bg-blue-600 rounded-lg flex items-center justify-center">
                  <span className="text-white text-[10px] font-bold">{homeInitials}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-white text-[10px] font-semibold truncate">{homeTeam}</div>
                </div>
              </div>
              <div className="text-center">
                <div className="text-green-400 text-2xl font-bold">{homeExpectedGoal?.toFixed(2) || '0.00'}</div>
                <div className="text-gray-400 text-[9px] mt-0.5">Beklenen Gol</div>
              </div>
            </div>

            {/* Deplasman */}
            <div className="bg-gradient-to-br from-purple-600/10 to-purple-500/5 border border-purple-500/30 rounded-xl p-2.5">
              <div className="flex items-center gap-1.5 mb-2">
                <div className="w-7 h-7 bg-purple-600 rounded-lg flex items-center justify-center">
                  <span className="text-white text-[10px] font-bold">{awayInitials}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-white text-[10px] font-semibold truncate">{awayTeam}</div>
                </div>
              </div>
              <div className="text-center">
                <div className="text-red-400 text-2xl font-bold">{awayExpectedGoal?.toFixed(2) || '0.00'}</div>
                <div className="text-gray-400 text-[9px] mt-0.5">Beklenen Gol</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hücum/Savunma Karşılaştırması Tablosu */}
      {(homeAttack !== undefined || homeDefense !== undefined || awayAttack !== undefined || awayDefense !== undefined) && (
        <div className="space-y-2">
          <div className="flex items-center gap-1.5">
            <span className="text-purple-400 text-base">🎯</span>
            <span className="text-white text-xs font-semibold">Hücum / Savunma Karşılaştırması</span>
          </div>

          {/* Tablo */}
          <div className="bg-black/30 rounded-xl overflow-hidden border border-gray-800/50">
            {/* Header */}
            <div className="grid grid-cols-[1.2fr,1fr,1fr] gap-2 px-3 py-2 bg-gray-900/50 border-b border-gray-800/50">
              <div className="text-gray-400 text-[10px] font-semibold">Gösterge</div>
              <div className="text-blue-300 text-[10px] font-semibold text-center">{homeTeam}</div>
              <div className="text-purple-300 text-[10px] font-semibold text-center">{awayTeam}</div>
            </div>

            {/* Attığı Gol */}
            <div className="grid grid-cols-[1.2fr,1fr,1fr] gap-2 px-3 py-2 border-b border-gray-800/30">
              <div className="flex items-center gap-1.5">
                <span className="text-green-500 text-xs">⚽</span>
                <span className="text-gray-300 text-[10px]">Attığı Gol</span>
              </div>
              <div className="text-white text-xs font-bold text-center">{homeAttack?.toFixed(2) || '0.00'}</div>
              <div className="text-white text-xs font-bold text-center">{awayAttack?.toFixed(2) || '0.00'}</div>
            </div>

            {/* Yediği Gol */}
            <div className="grid grid-cols-[1.2fr,1fr,1fr] gap-2 px-3 py-2 border-b border-gray-800/30">
              <div className="flex items-center gap-1.5">
                <span className="text-red-500 text-xs">🛡️</span>
                <span className="text-gray-300 text-[10px]">Yediği Gol</span>
              </div>
              <div className="text-white text-xs font-bold text-center">{homeDefense?.toFixed(2) || '0.00'}</div>
              <div className="text-white text-xs font-bold text-center">{awayDefense?.toFixed(2) || '0.00'}</div>
            </div>

            {/* Beklenen Gol */}
            {(homeExpectedGoal !== undefined || awayExpectedGoal !== undefined) && (
              <div className="grid grid-cols-[1.2fr,1fr,1fr] gap-2 px-3 py-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-purple-400 text-xs">📊</span>
                  <span className="text-purple-300 text-[10px] font-semibold">Beklenen Gol</span>
                </div>
                <div className="text-green-400 text-xs font-bold text-center">{homeExpectedGoal?.toFixed(2) || '0.00'}</div>
                <div className="text-red-400 text-xs font-bold text-center">{awayExpectedGoal?.toFixed(2) || '0.00'}</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* İlk Yarı Accordion */}
      {(firstHalfTotalExpected !== undefined && firstHalfTotalExpected > 0) && (
        <div className="space-y-2">
          {/* Accordion Header */}
          <div 
            onClick={() => setIsFirstHalfOpen(!isFirstHalfOpen)}
            className="flex items-center justify-between py-2 px-3 bg-black/30 rounded-lg cursor-pointer hover:bg-black/40 transition-colors"
          >
            <div className="flex items-center gap-2">
              <span className="text-blue-400 text-xs">ℹ️</span>
              <span className="text-gray-300 text-xs font-semibold">
                İlk Yarı Toplam: {firstHalfTotalExpected.toFixed(2)} gol
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-gray-400 text-[10px]">Detaylar</span>
              <svg 
                className={`w-3 h-3 text-gray-400 transition-transform duration-200 ${isFirstHalfOpen ? 'rotate-180' : ''}`}
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>

          {/* Accordion Content */}
          {isFirstHalfOpen && (
            <div className="space-y-2 animate-in slide-in-from-top-2 duration-200">
              <div className="flex items-center gap-1.5">
                <span className="text-blue-400 text-base">🎯</span>
                <span className="text-white text-xs font-semibold">İlk Yarı Karşılaştırması</span>
              </div>

              {/* Tablo */}
              <div className="bg-black/30 rounded-xl overflow-hidden border border-gray-800/50">
                {/* Header */}
                <div className="grid grid-cols-[1.2fr,1fr,1fr] gap-2 px-3 py-2 bg-gray-900/50 border-b border-gray-800/50">
                  <div className="text-gray-400 text-[10px] font-semibold">Gösterge</div>
                  <div className="text-blue-300 text-[10px] font-semibold text-center">{homeTeam}</div>
                  <div className="text-purple-300 text-[10px] font-semibold text-center">{awayTeam}</div>
                </div>

                {/* Attığı Gol */}
                <div className="grid grid-cols-[1.2fr,1fr,1fr] gap-2 px-3 py-2 border-b border-gray-800/30">
                  <div className="flex items-center gap-1.5">
                    <span className="text-green-500 text-xs">⚽</span>
                    <span className="text-gray-300 text-[10px]">Attığı Gol</span>
                  </div>
                  <div className="text-white text-xs font-bold text-center">{firstHalfHomeAttack?.toFixed(2) || '0.00'}</div>
                  <div className="text-white text-xs font-bold text-center">{firstHalfAwayAttack?.toFixed(2) || '0.00'}</div>
                </div>

                {/* Yediği Gol */}
                <div className="grid grid-cols-[1.2fr,1fr,1fr] gap-2 px-3 py-2 border-b border-gray-800/30">
                  <div className="flex items-center gap-1.5">
                    <span className="text-red-500 text-xs">🛡️</span>
                    <span className="text-gray-300 text-[10px]">Yediği Gol</span>
                  </div>
                  <div className="text-white text-xs font-bold text-center">{firstHalfHomeDefense?.toFixed(2) || '0.00'}</div>
                  <div className="text-white text-xs font-bold text-center">{firstHalfAwayDefense?.toFixed(2) || '0.00'}</div>
                </div>

                {/* Beklenen Gol */}
                <div className="grid grid-cols-[1.2fr,1fr,1fr] gap-2 px-3 py-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-purple-400 text-xs">📊</span>
                    <span className="text-purple-300 text-[10px] font-semibold">Beklenen Gol</span>
                  </div>
                  <div className="text-green-400 text-xs font-bold text-center">{firstHalfHomeExpected?.toFixed(2) || '0.00'}</div>
                  <div className="text-red-400 text-xs font-bold text-center">{firstHalfAwayExpected?.toFixed(2) || '0.00'}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* AI Analiz Button Image */}
      {onAIClick && (
        <div className="mt-3">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onAIClick();
            }}
            className="w-full group relative overflow-hidden rounded-2xl transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-purple-900/30 hover:shadow-purple-900/50"
          >
            {/* Image */}
            <Image 
              src="/ai-button.png" 
              alt="AI Maç Analizi" 
              width={2170}
              height={725}
              className="w-full h-auto block"
              priority={false}
            />
            {/* Hover overlay */}
            <div className="absolute inset-0 bg-purple-500/0 group-hover:bg-purple-500/10 transition-colors duration-300"></div>
          </button>
        </div>
      )}
    </div>
  );
}
