/**
 * Match Detail Card - Yeni Tasarım (Resme göre)
 * Stuttgart vs Union Berlin tarzı görsel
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
  // Son 5 maç performansı için dummy data (gerçek veriyle değiştirilecek)
  const homeFormDots = [true, true, false, true, true]; // yeşil=true, kırmızı=false
  const awayFormDots = [true, false, false, true, false];

  return (
    <div className="space-y-3">
      {/* 1. Takım Kartları - Yan Yana */}
      <div className="grid grid-cols-2 gap-3">
        {/* Ev Sahibi Kartı */}
        <div className="relative overflow-hidden rounded-2xl border-2 border-red-500/40 bg-gradient-to-br from-red-900/50 via-red-800/30 to-red-900/50 p-4">
          <div className="relative z-10">
            {/* Takım İsmi */}
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 bg-white/10 rounded-lg flex items-center justify-center">
                <span className="text-xs">🏠</span>
              </div>
              <span className="text-white font-bold text-sm">{match.home_team}</span>
            </div>

            {/* İstatistikler */}
            <div className="space-y-3">
              {/* Attığı Gol */}
              <div className="text-center">
                <div className="flex items-center justify-center gap-2 mb-1">
                  <div className="w-6 h-6 bg-green-500/30 rounded-lg flex items-center justify-center">
                    <svg className="w-4 h-4 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                      <circle cx="10" cy="10" r="8" />
                    </svg>
                  </div>
                  <span className="text-green-400 text-3xl font-bold">
                    {match.season_home_attack.toFixed(2)}
                  </span>
                </div>
                <div className="text-gray-300 text-xs">Maç Başı<br/>Attığı Gol</div>
              </div>

              {/* Yediği Gol */}
              <div className="text-center pt-3 border-t border-white/10">
                <div className="flex items-center justify-center gap-2 mb-1">
                  <div className="w-6 h-6 bg-red-500/30 rounded-lg flex items-center justify-center">
                    <svg className="w-4 h-4 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6z" />
                    </svg>
                  </div>
                  <span className="text-red-400 text-3xl font-bold">
                    {match.season_home_defense.toFixed(2)}
                  </span>
                </div>
                <div className="text-gray-300 text-xs">Maç Başı<br/>Yediği Gol</div>
              </div>
            </div>
          </div>
        </div>

        {/* Deplasman Kartı */}
        <div className="relative overflow-hidden rounded-2xl border-2 border-blue-500/40 bg-gradient-to-br from-blue-900/50 via-blue-800/30 to-blue-900/50 p-4">
          <div className="relative z-10">
            {/* Takım İsmi */}
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 bg-white/10 rounded-lg flex items-center justify-center">
                <span className="text-xs">✈️</span>
              </div>
              <span className="text-white font-bold text-sm">{match.away_team}</span>
            </div>

            {/* İstatistikler */}
            <div className="space-y-3">
              {/* Attığı Gol */}
              <div className="text-center">
                <div className="flex items-center justify-center gap-2 mb-1">
                  <div className="w-6 h-6 bg-green-500/30 rounded-lg flex items-center justify-center">
                    <svg className="w-4 h-4 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                      <circle cx="10" cy="10" r="8" />
                    </svg>
                  </div>
                  <span className="text-green-400 text-3xl font-bold">
                    {match.season_away_attack.toFixed(2)}
                  </span>
                </div>
                <div className="text-gray-300 text-xs">Maç Başı<br/>Attığı Gol</div>
              </div>

              {/* Yediği Gol */}
              <div className="text-center pt-3 border-t border-white/10">
                <div className="flex items-center justify-center gap-2 mb-1">
                  <div className="w-6 h-6 bg-red-500/30 rounded-lg flex items-center justify-center">
                    <svg className="w-4 h-4 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6z" />
                    </svg>
                  </div>
                  <span className="text-red-400 text-3xl font-bold">
                    {match.season_away_defense.toFixed(2)}
                  </span>
                </div>
                <div className="text-gray-300 text-xs">Maç Başı<br/>Yediği Gol</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Verilerin Özeti + Toplam Gol Beklentisi */}
      <div className="relative overflow-hidden rounded-2xl border-2 border-purple-500/40 bg-gradient-to-br from-purple-900/50 via-purple-800/30 to-purple-900/50 p-4">
        <div className="flex items-start justify-between gap-4">
          {/* Sol: AI Yorumu */}
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-2 mb-2">
              <svg className="w-5 h-5 text-purple-400" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd" />
              </svg>
              <span className="text-white font-bold text-sm">Verilerin Özeti</span>
            </div>

            {/* Analiz Nedenleri */}
            {match.analysis_reasons && match.analysis_reasons.length > 0 && (
              <div className="space-y-1.5">
                {match.analysis_reasons.slice(0, 3).map((reason, idx) => (
                  <div key={idx} className="flex items-start gap-2">
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                      reason.includes('✓') ? 'bg-green-500/20' : 'bg-yellow-500/20'
                    }`}>
                      <span className="text-xs">{reason.includes('✓') ? '✅' : '⚠️'}</span>
                    </div>
                    <span className="text-gray-200 text-xs leading-relaxed">{reason.replace('✓', '').trim()}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Sağ: Toplam Gol Beklentisi */}
          <div className="relative">
            <div className="absolute inset-0 bg-green-500/20 rounded-2xl blur-xl"></div>
            <div className="relative bg-gradient-to-br from-green-600/40 to-green-700/40 border-2 border-green-500/60 rounded-2xl px-6 py-4 text-center">
              <div className="mb-2">
                <svg className="w-8 h-8 text-green-400 mx-auto" fill="currentColor" viewBox="0 0 20 20">
                  <circle cx="10" cy="10" r="8" fill="white" opacity="0.2"/>
                  <circle cx="10" cy="10" r="6" />
                </svg>
              </div>
              <div className="text-green-300 text-xs font-semibold mb-1">Toplam Gol Beklentisi</div>
              <div className="text-green-400 text-4xl font-black leading-none">
                {match.expected_goals?.toFixed(2) || '0.00'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Son 5 Maç Performansı */}
      {(match.form_home_attack || match.form_away_attack) && (
        <div className="relative overflow-hidden rounded-2xl border-2 border-orange-500/40 bg-gradient-to-br from-orange-900/50 via-orange-800/30 to-orange-900/50 p-4">
          <div className="flex items-center gap-2 mb-3">
            <svg className="w-5 h-5 text-orange-400" fill="currentColor" viewBox="0 0 20 20">
              <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" />
            </svg>
            <span className="text-white font-bold text-sm">Son 5 Maç Performansı</span>
          </div>

          <div className="space-y-3">
            {/* Ev Sahibi */}
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-white/10 rounded-lg flex items-center justify-center flex-shrink-0">
                <span className="text-xs">🏠</span>
              </div>
              <div className="flex-1 grid grid-cols-3 gap-2">
                <div className="text-center">
                  <div className="text-xs text-gray-400 mb-1">Son 5 Maç</div>
                </div>
                <div className="text-center">
                  <div className="text-green-400 text-xl font-bold">{match.form_home_attack?.toFixed(2) || '0.00'}</div>
                  <div className="text-xs text-gray-400">Maç Başı Attığı Gol</div>
                </div>
                <div className="text-center">
                  <div className="text-red-400 text-xl font-bold">{match.form_home_defense?.toFixed(2) || '0.00'}</div>
                  <div className="text-xs text-gray-400">Maç Başı Yediği Gol</div>
                </div>
              </div>
              <div className="flex gap-1">
                {homeFormDots.map((isGood, idx) => (
                  <div key={idx} className={`w-3 h-3 rounded-full ${isGood ? 'bg-green-500' : 'bg-red-500'}`}></div>
                ))}
              </div>
            </div>

            {/* Deplasman */}
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-white/10 rounded-lg flex items-center justify-center flex-shrink-0">
                <span className="text-xs">✈️</span>
              </div>
              <div className="flex-1 grid grid-cols-3 gap-2">
                <div className="text-center">
                  <div className="text-xs text-gray-400 mb-1">Son 5 Maç</div>
                </div>
                <div className="text-center">
                  <div className="text-green-400 text-xl font-bold">{match.form_away_attack?.toFixed(2) || '0.00'}</div>
                  <div className="text-xs text-gray-400">Maç Başı Attığı Gol</div>
                </div>
                <div className="text-center">
                  <div className="text-red-400 text-xl font-bold">{match.form_away_defense?.toFixed(2) || '0.00'}</div>
                  <div className="text-xs text-gray-400">Maç Başı Yediği Gol</div>
                </div>
              </div>
              <div className="flex gap-1">
                {awayFormDots.map((isGood, idx) => (
                  <div key={idx} className={`w-3 h-3 rounded-full ${isGood ? 'bg-green-500' : 'bg-red-500'}`}></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. Analiz Sonucu */}
      <div className="relative overflow-hidden rounded-2xl border-2 border-green-500/60 bg-gradient-to-br from-green-900/60 via-green-800/40 to-green-900/60 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-500/30 rounded-full flex items-center justify-center">
              <svg className="w-6 h-6 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            </div>
            <span className="text-white font-bold">Analiz Sonucu</span>
          </div>
          <div>
            <span className="text-green-400 text-2xl font-black">Gollü Maç Potansiyeli</span>
            <span className="text-green-300 text-3xl font-black ml-2">YÜKSEK</span>
          </div>
        </div>
      </div>
    </div>
  );
}
