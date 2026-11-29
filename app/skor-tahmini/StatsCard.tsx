interface StatsCardProps {
  reasons: string[];
  homeAttack?: number;
  homeDefense?: number;
  awayAttack?: number;
  awayDefense?: number;
  homeExpectedGoal?: number;
  awayExpectedGoal?: number;
  totalExpectedGoal?: number;
}

export default function StatsCard({ 
  reasons, 
  homeAttack,
  homeDefense,
  awayAttack,
  awayDefense,
  homeExpectedGoal,
  awayExpectedGoal,
  totalExpectedGoal
}: StatsCardProps) {
  // Parse istatistikleri
  const h2hMatch = reasons.find(r => r.includes('H2H: Son'))?.match(/Son (\d+) macin (\d+) tanesi/);
  const homeMatch = reasons.find(r => r.includes('Ev sahibi: Son'))?.match(/Son (\d+) macin (\d+) tanesi/);
  const awayMatch = reasons.find(r => r.includes('Deplasman: Son'))?.match(/Son (\d+) macin (\d+) tanesi/);
  
  // İlk yarı
  const halfReason = reasons.find(r => r.includes('Ilk yari'));
  const halfHomeAvg = halfReason?.match(/Ev ([\d.]+)/)?.[1];
  const halfAwayAvg = halfReason?.match(/Deplasman ([\d.]+)/)?.[1];

  const h2hCount = h2hMatch ? parseInt(h2hMatch[2]) : 0;
  const h2hTotal = h2hMatch ? parseInt(h2hMatch[1]) : 0;
  const homeCount = homeMatch ? parseInt(homeMatch[2]) : 0;
  const homeTotal = homeMatch ? parseInt(homeMatch[1]) : 0;
  const awayCount = awayMatch ? parseInt(awayMatch[2]) : 0;
  const awayTotal = awayMatch ? parseInt(awayMatch[1]) : 0;

  const totalCount = h2hCount + homeCount + awayCount;
  const totalMatches = h2hTotal + homeTotal + awayTotal;

  return (
    <div className="space-y-2">
      {/* H2H */}
      {h2hMatch && (
        <div className="flex items-center justify-between py-2.5 px-3 bg-black/30 rounded-lg">
          <div className="flex items-center gap-3">
            <span className="text-purple-400 text-lg">⚔️</span>
            <span className="text-gray-300 text-sm">Aralarındaki Maçlar (İlk)</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-white font-bold text-base">{h2hCount} / {h2hTotal}</span>
            <span className="px-2.5 py-1 bg-purple-600 text-white text-xs rounded-md font-medium">2.5 Alt</span>
          </div>
        </div>
      )}

      {/* Ev Sahibi */}
      {homeMatch && (
        <div className="flex items-center justify-between py-2.5 px-3 bg-black/30 rounded-lg">
          <div className="flex items-center gap-3">
            <span className="text-purple-400 text-lg">🏠</span>
            <span className="text-gray-300 text-sm">Ev Sahibi</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-white font-bold text-base">{homeCount} / {homeTotal}</span>
            <span className="px-2.5 py-1 bg-purple-600 text-white text-xs rounded-md font-medium">2.5 Alt</span>
          </div>
        </div>
      )}

      {/* Deplasman */}
      {awayMatch && (
        <div className="flex items-center justify-between py-2.5 px-3 bg-black/30 rounded-lg">
          <div className="flex items-center gap-3">
            <span className="text-purple-400 text-lg">✈️</span>
            <span className="text-gray-300 text-sm">Deplasman</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-white font-bold text-base">{awayCount} / {awayTotal}</span>
            <span className="px-2.5 py-1 bg-purple-600 text-white text-xs rounded-md font-medium">2.5 Alt</span>
          </div>
        </div>
      )}

      {/* Toplam */}
      {h2hMatch && homeMatch && awayMatch && (
        <div className="flex items-center justify-between py-2.5 px-3 bg-black/30 rounded-lg border border-purple-500/30">
          <div className="flex items-center gap-3">
            <span className="text-purple-400 text-lg">⚽</span>
            <span className="text-gray-300 text-sm font-semibold">Toplam</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-white font-bold text-base">{totalCount} / {totalMatches}</span>
            <span className="px-2.5 py-1 bg-purple-600 text-white text-xs rounded-md font-medium">2.5 Alt</span>
          </div>
        </div>
      )}

      {/* YENİ: Hücum/Savunma Karşılaştırması (Mackolik tarzı) */}
      {(homeAttack !== undefined || homeDefense !== undefined || awayAttack !== undefined || awayDefense !== undefined) && (
        <div className="mt-4 pt-4 border-t border-gray-800/50">
          <div className="text-center text-xs text-gray-400 font-semibold mb-3">
            Hücum / Savunma Karşılaştırması
          </div>
          
          <div className="space-y-2">
            {/* Attığı gol */}
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-400 w-24">Attığı gol</span>
              <div className="flex items-center gap-4 flex-1 justify-end">
                <span className="text-white font-semibold w-12 text-right">{homeAttack?.toFixed(1) || '0.0'}</span>
                <span className="text-white font-semibold w-12 text-right">{awayAttack?.toFixed(1) || '0.0'}</span>
              </div>
            </div>

            {/* Yediği gol */}
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-400 w-24">Yediği gol</span>
              <div className="flex items-center gap-4 flex-1 justify-end">
                <span className="text-white font-semibold w-12 text-right">{homeDefense?.toFixed(1) || '0.0'}</span>
                <span className="text-white font-semibold w-12 text-right">{awayDefense?.toFixed(1) || '0.0'}</span>
              </div>
            </div>

            {/* Beklenen gol */}
            {(homeExpectedGoal !== undefined || awayExpectedGoal !== undefined) && (
              <div className="flex items-center justify-between text-xs pt-1 border-t border-gray-800/30">
                <span className="text-purple-400 w-24 font-semibold">Beklenen gol</span>
                <div className="flex items-center gap-4 flex-1 justify-end">
                  <span className="text-purple-300 font-bold w-12 text-right">{homeExpectedGoal?.toFixed(1) || '0.0'}</span>
                  <span className="text-purple-300 font-bold w-12 text-right">{awayExpectedGoal?.toFixed(1) || '0.0'}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Beklenen Toplam Gol */}
      {totalExpectedGoal !== undefined && totalExpectedGoal > 0 && (
        <div className="mt-3 pt-3 border-t border-purple-500/20">
          <div className="flex items-center justify-between py-2 px-3 bg-gradient-to-r from-purple-600/10 to-purple-500/10 rounded-lg border border-purple-500/20">
            <span className="text-purple-300 text-sm font-semibold">Beklenen toplam gol</span>
            <span className="text-purple-100 text-lg font-bold">{totalExpectedGoal.toFixed(1)}</span>
          </div>
        </div>
      )}

      {/* İlk Yarı Ortalamaları */}
      {(halfHomeAvg || halfAwayAvg) && (
        <div className="flex items-center justify-center gap-1.5 text-[11px] text-gray-400 font-semibold pt-3 mt-3 border-t border-gray-800/30">
          <span className="text-purple-400 text-xs">ℹ️</span>
          <span className="whitespace-nowrap overflow-hidden text-ellipsis">
            İlk Yarı → 
            {halfHomeAvg && ` Ev: ${halfHomeAvg}`}
            {halfHomeAvg && halfAwayAvg && ' | '}
            {halfAwayAvg && ` Deplasman: ${halfAwayAvg}`}
          </span>
        </div>
      )}
    </div>
  );
}
