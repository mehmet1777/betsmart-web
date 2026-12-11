/**
 * Match Detail Card - Kompakt Mobil Tasarım
 * Referans görsele göre: Daha koyu renkler, kompakt layout
 */

interface MatchDetailCardProps {
  match: {
    home_team: string;
    away_team: string;
    season_home_attack: number;
    season_home_defense: number;
    season_away_attack: number;
    season_away_defense: number;
    form_home_attack?: number;
    form_home_defense?: number;
    form_away_attack?: number;
    form_away_defense?: number;
    expected_goals?: number;
    ai_commentary?: string;
    analysis_reasons?: string[];
  };
}

export default function MatchDetailCard({ match }: MatchDetailCardProps) {
  // Son 5 maç performansı için dummy data
  const homeFormDots = [true, true, false, true, true];
  const awayFormDots = [true, false, false, true, false];

  return (
    <div className="space-y-2">
      {/* 1. Takım Kartları - Yan Yana, Kompakt */}
      <div className="grid grid-cols-2 gap-2">
        {/* Ev Sahibi */}
        <div className="rounded-xl border border-red-900/60 bg-gradient-to-br from-[#4a1a1a] to-[#2d1010] p-3">
          <div className="flex items-center gap-1.5 mb-3">
            <div className="w-5 h-5 bg-white/10 rounded flex items-center justify-center">
              <span className="text-[10px]">🏠</span>
            </div>
            <span className="text-white font-semibold text-xs truncate">{match.home_team}</span>
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-green-500/20 rounded flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-green-400"></div>
              </div>
              <span className="text-green-400 text-2xl font-black">{match.season_home_attack.toFixed(2)}</span>
            </div>
            <div className="text-[10px] text-gray-400 leading-tight">Maç Başı<br/>Attığı Gol</div>
            
            <div className="border-t border-white/10 pt-2">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-red-500/20 rounded flex items-center justify-center">
                  <div className="w-2 h-2 rounded-full bg-red-400"></div>
                </div>
                <span className="text-red-400 text-2xl font-black">{match.season_home_defense.toFixed(2)}</span>
              </div>
              <div className="text-[10px] text-gray-400 leading-tight">Maç Başı<br/>Yediği Gol</div>
            </div>
          </div>
        </div>

        {/* Deplasman */}
        <div className="rounded-xl border border-blue-900/60 bg-gradient-to-br from-[#1a2a4a] to-[#101d2d] p-3">
          <div className="flex items-center gap-1.5 mb-3">
            <div className="w-5 h-5 bg-white/10 rounded flex items-center justify-center">
              <span className="text-[10px]">✈️</span>
            </div>
            <span className="text-white font-semibold text-xs truncate">{match.away_team}</span>
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-green-500/20 rounded flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-green-400"></div>
              </div>
              <span className="text-green-400 text-2xl font-black">{match.season_away_attack.toFixed(2)}</span>
            </div>
            <div className="text-[10px] text-gray-400 leading-tight">Maç Başı<br/>Attığı Gol</div>
            
            <div className="border-t border-white/10 pt-2">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-red-500/20 rounded flex items-center justify-center">
                  <div className="w-2 h-2 rounded-full bg-red-400"></div>
                </div>
                <span className="text-red-400 text-2xl font-black">{match.season_away_defense.toFixed(2)}</span>
              </div>
              <div className="text-[10px] text-gray-400 leading-tight">Maç Başı<br/>Yediği Gol</div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Verilerin Özeti + Toplam Beklenti */}
      <div className="rounded-xl border border-purple-900/60 bg-gradient-to-br from-[#2a1a4a] to-[#1d102d] p-3">
        <div className="flex items-start gap-3">
          {/* Sol: Veriler */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-2">
              <span className="text-[10px]">📋</span>
              <span className="text-white font-semibold text-xs">Verilerin Özeti</span>
            </div>
            <div className="space-y-1">
              <div className="flex items-start gap-1.5">
                <span className="text-[10px]">✅</span>
                <span className="text-gray-300 text-[10px] leading-tight">Toplam Beklenen: <span className="text-white font-semibold">{match.expected_goals?.toFixed(2) || '0.00'}</span></span>
              </div>
              <div className="flex items-start gap-1.5">
                <span className="text-[10px]">⚠️</span>
                <span className="text-gray-300 text-[10px] leading-tight">Kategori: <span className="text-amber-400 font-semibold">ALTIN</span> (75% güven)</span>
              </div>
              <div className="flex items-start gap-1.5">
                <span className="text-[10px]">⚠️</span>
                <span className="text-gray-300 text-[10px] leading-tight">📊 DENGELI (Ev:1.75 × Dep:1.62)</span>
              </div>
            </div>
          </div>

          {/* Sağ: Toplam Gol */}
          <div className="bg-gradient-to-br from-green-600/30 to-green-700/30 border border-green-500/50 rounded-lg px-3 py-2 text-center">
            <div className="w-8 h-8 mx-auto mb-1 bg-green-500/20 rounded-full flex items-center justify-center">
              <div className="w-4 h-4 rounded-full bg-green-400"></div>
            </div>
            <div className="text-[9px] text-green-300 font-semibold mb-0.5">Toplam Gol Beklentisi</div>
            <div className="text-green-400 text-3xl font-black leading-none">
              {match.expected_goals?.toFixed(2) || '0.00'}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Son 5 Maç Performansı - Kompakt */}
      {(match.form_home_attack || match.form_away_attack) && (
        <div className="rounded-xl border border-orange-900/60 bg-gradient-to-br from-[#4a2a1a] to-[#2d1d10] p-3">
          <div className="flex items-center gap-1.5 mb-2">
            <span className="text-[10px]">📊</span>
            <span className="text-white font-semibold text-xs">Son 5 Maç Performansı</span>
          </div>

          <div className="space-y-2">
            {/* Ev Sahibi */}
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 bg-white/10 rounded flex items-center justify-center flex-shrink-0">
                <span className="text-[8px]">🏠</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[9px] text-gray-400 mb-0.5">Son 5 Maç</div>
                <div className="flex items-center gap-2">
                  <span className="text-green-400 text-sm font-bold">{match.form_home_attack?.toFixed(2) || '0.00'}</span>
                  <span className="text-[9px] text-gray-500">Maç Başı Attığı Gol</span>
                </div>
              </div>
              <div className="flex gap-0.5">
                {homeFormDots.map((isGood, idx) => (
                  <div key={idx} className={`w-2 h-2 rounded-full ${isGood ? 'bg-green-500' : 'bg-red-500'}`}></div>
                ))}
              </div>
            </div>

            {/* Deplasman */}
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 bg-white/10 rounded flex items-center justify-center flex-shrink-0">
                <span className="text-[8px]">✈️</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[9px] text-gray-400 mb-0.5">Son 5 Maç</div>
                <div className="flex items-center gap-2">
                  <span className="text-green-400 text-sm font-bold">{match.form_away_attack?.toFixed(2) || '0.00'}</span>
                  <span className="text-[9px] text-gray-500">Maç Başı Attığı Gol</span>
                </div>
              </div>
              <div className="flex gap-0.5">
                {awayFormDots.map((isGood, idx) => (
                  <div key={idx} className={`w-2 h-2 rounded-full ${isGood ? 'bg-green-500' : 'bg-red-500'}`}></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. Analiz Sonucu - Kompakt */}
      <div className="rounded-xl border border-green-900/60 bg-gradient-to-br from-[#1a4a2a] to-[#102d1d] p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-green-500/20 rounded-full flex items-center justify-center">
              <svg className="w-4 h-4 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            </div>
            <span className="text-white font-semibold text-xs">Analiz Sonucu</span>
          </div>
          <div className="text-right">
            <div className="text-green-400 text-sm font-bold">Gollü Maç</div>
            <div className="text-green-300 text-lg font-black leading-none">Potansiyeli YÜKSEK</div>
          </div>
        </div>
      </div>
    </div>
  );
}
