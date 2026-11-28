interface StatsCardProps {
  reasons: string[];
}

export default function StatsCard({ reasons }: StatsCardProps) {
  // Parse istatistikleri
  const h2hMatch = reasons.find(r => r.includes('H2H: Son'))?.match(/Son (\d+) macin (\d+) tanesi/);
  const homeMatch = reasons.find(r => r.includes('Ev sahibi: Son'))?.match(/Son (\d+) macin (\d+) tanesi/);
  const awayMatch = reasons.find(r => r.includes('Deplasman: Son'))?.match(/Son (\d+) macin (\d+) tanesi/);
  const homeAvg = reasons.find(r => r.includes('Ev sahibi') && r.includes('Ort'))?.match(/Ort ([\d.]+) gol/)?.[1];
  const awayAvg = reasons.find(r => r.includes('Deplasman') && r.includes('Ort'))?.match(/Ort ([\d.]+) gol/)?.[1];
  
  // İlk yarı - yeni format: "Ilk yari: Ev X | Deplasman Y gol/mac"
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

      {/* Gol Ortalamaları Alt Bilgi */}
      {(homeAvg || awayAvg) && (
        <div className="flex items-center justify-center gap-1.5 text-[11px] text-gray-400 font-semibold mt-3 pt-3 border-t border-gray-800/50">
          <span className="text-blue-400 text-xs">ℹ️</span>
          <span className="whitespace-nowrap overflow-hidden text-ellipsis">
            {homeAvg && `Ev Sahibi: ${homeAvg}`}
            {homeAvg && awayAvg && ' | '}
            {awayAvg && `Deplasman: ${awayAvg}`}
          </span>
        </div>
      )}

      {/* İlk Yarı Ortalamaları - İkinci Satır */}
      {(halfHomeAvg || halfAwayAvg) && (
        <div className="flex items-center justify-center gap-1.5 text-[11px] text-gray-400 font-semibold pt-2">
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
