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
      {/* ÜST BÖLÜM: Klasik İstatistikler */}
      <div className="space-y-1.5">
        {/* H2H - Aralarındaki Maçlar */}
        {h2hMatch && (
          <div className="flex items-center justify-between py-2 px-2.5 bg-black/30 rounded-lg">
            <div className="flex items-center gap-2">
              <span className="text-purple-400 text-base">⚔️</span>
              <span className="text-gray-300 text-xs">Aralarındaki Maçlar</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-white font-bold text-sm">{h2hCount}/{h2hTotal}</span>
              <span className="px-2 py-0.5 bg-purple-600 text-white text-[10px] rounded font-medium">2.5 Alt</span>
            </div>
          </div>
        )}

        {/* Ev Sahibi */}
        {homeMatch && (
          <div className="flex items-center justify-between py-2 px-2.5 bg-black/30 rounded-lg">
            <div className="flex items-center gap-2">
              <span className="text-purple-400 text-base">🏠</span>
              <span className="text-gray-300 text-xs">Ev Sahibi</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-white font-bold text-sm">{homeCount}/{homeTotal}</span>
              <span className="px-2 py-0.5 bg-purple-600 text-white text-[10px] rounded font-medium">2.5 Alt</span>
            </div>
          </div>
        )}

        {/* Deplasman */}
        {awayMatch && (
          <div className="flex items-center justify-between py-2 px-2.5 bg-black/30 rounded-lg">
            <div className="flex items-center gap-2">
              <span className="text-purple-400 text-base">✈️</span>
              <span className="text-gray-300 text-xs">Deplasman</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-white font-bold text-sm">{awayCount}/{awayTotal}</span>
              <span className="px-2 py-0.5 bg-purple-600 text-white text-[10px] rounded font-medium">2.5 Alt</span>
            </div>
          </div>
        )}

        {/* Toplam */}
        {h2hMatch && homeMatch && awayMatch && (
          <div className="flex items-center justify-between py-2 px-2.5 bg-black/30 rounded-lg border border-purple-500/30">
            <div className="flex items-center gap-2">
              <span className="text-purple-400 text-base">⚽</span>
              <span className="text-gray-300 text-xs font-semibold">Toplam</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-white font-bold text-sm">{totalCount}/{totalMatches}</span>
              <span className="px-2 py-0.5 bg-purple-600 text-white text-[10px] rounded font-medium">2.5 Alt</span>
            </div>
          </div>
        )}
      </div>

      {/* ALT BÖLÜM: Gol Analizi */}
      {(homeExpectedGoal !== undefined || awayExpectedGoal !== undefined || totalExpectedGoal !== undefined) && (
        <div className="space-y-2">
          {/* Başlık + Toplam */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="text-purple-400 text-base">📊</span>
              <span className="text-white text-xs font-semibold">Gol Analizi</span>
            </div>
            {totalExpectedGoal !== undefined && totalExpectedGoal > 0 && (
              <div className="px-2 py-1 bg-purple-600/20 border border-purple-500/40 rounded-lg">
                <span className="text-purple-300 text-[10px] font-semibold">Toplam: {totalExpectedGoal.toFixed(2)}</span>
              </div>
            )}
          </div>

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

      {/* İlk Yarı Ortalamaları */}
      {(halfHomeAvg || halfAwayAvg) && (
        <div className="flex items-center justify-center gap-1 text-[10px] text-gray-400 font-semibold pt-1.5">
          <span className="text-blue-400 text-xs">ℹ️</span>
          <span className="whitespace-nowrap overflow-hidden text-ellipsis">
            İlk Yarı → 
            {halfHomeAvg && ` Ev: ${halfHomeAvg}`}
            {halfHomeAvg && halfAwayAvg && ' | '}
            {halfAwayAvg && ` Depl: ${halfAwayAvg}`}
          </span>
        </div>
      )}
    </div>
  );
}
