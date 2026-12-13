'use client';

import { motion } from 'framer-motion';
import { Home, Plane, BarChart3, Target, CheckCircle2, TrendingUp } from 'lucide-react';

/**
 * Match Detail Card - Kompakt Mobil Neon Tasarım
 * Referans görsele göre: Çok kompakt, güçlü neon efektler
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
    // Gol oranları
    odd_over_15?: number;
    odd_under_15?: number;
    odd_over_25?: number;
    odd_under_25?: number;
    odd_over_35?: number;
    odd_under_35?: number;
    odd_over_45?: number;
    odd_under_45?: number;
  };
}

export default function MatchDetailCard({ match }: MatchDetailCardProps) {
  // Son 5 maç performansı için dummy data
  const homeFormDots = [true, true, false, true, true];
  const awayFormDots = [true, false, false, true, false];

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-2"
    >
      {/* 1. Takım Kartları - Çok Kompakt */}
      <div className="grid grid-cols-2 gap-2">
        {/* Ev Sahibi */}
        <motion.div
          whileHover={{ scale: 1.01 }}
          className="relative overflow-hidden rounded-xl bg-gradient-to-br from-red-950/90 via-red-900/80 to-black p-2.5 shadow-xl"
          style={{
            boxShadow: '0 0 20px rgba(220, 38, 38, 0.3)',
            border: '1.5px solid rgba(220, 38, 38, 0.4)',
          }}
        >
          <div className="absolute -top-16 -left-16 w-32 h-32 bg-red-600/25 rounded-full blur-3xl" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
          
          <div className="relative z-10">
            <div className="flex items-center gap-1.5 mb-2">
              <div className="w-5 h-5 bg-red-500/20 rounded-md flex items-center justify-center border border-red-400/30">
                <Home className="w-3 h-3 text-red-400" strokeWidth={2.5} />
              </div>
              <span className="text-white font-bold text-xs truncate">{match.home_team}</span>
            </div>
            
            <div className="space-y-2">
              <div className="bg-black/40 rounded-lg p-2 border border-green-500/25"
                style={{ boxShadow: '0 0 15px rgba(34, 197, 94, 0.15)' }}
              >
                <div className="flex items-center gap-1.5 mb-0.5">
                  <div className="w-3.5 h-3.5 bg-green-500/30 rounded-full flex items-center justify-center">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-400"
                      style={{ boxShadow: '0 0 8px rgba(74, 222, 128, 0.8)' }}
                    />
                  </div>
                  <span 
                    className="text-green-400 text-2xl font-black tracking-tight"
                    style={{ textShadow: '0 0 15px rgba(74, 222, 128, 0.8), 0 0 30px rgba(74, 222, 128, 0.4)' }}
                  >
                    {match.season_home_attack.toFixed(2)}
                  </span>
                </div>
                <div className="text-[9px] text-gray-400 leading-tight">Maç Başı Attığı Gol</div>
              </div>
              
              <div className="bg-black/40 rounded-lg p-2 border border-red-500/25"
                style={{ boxShadow: '0 0 15px rgba(239, 68, 68, 0.15)' }}
              >
                <div className="flex items-center gap-1.5 mb-0.5">
                  <div className="w-3.5 h-3.5 bg-red-500/30 rounded-full flex items-center justify-center">
                    <div className="w-1.5 h-1.5 rounded-full bg-red-400"
                      style={{ boxShadow: '0 0 8px rgba(248, 113, 113, 0.8)' }}
                    />
                  </div>
                  <span 
                    className="text-red-400 text-2xl font-black tracking-tight"
                    style={{ textShadow: '0 0 15px rgba(248, 113, 113, 0.8), 0 0 30px rgba(248, 113, 113, 0.4)' }}
                  >
                    {match.season_home_defense.toFixed(2)}
                  </span>
                </div>
                <div className="text-[9px] text-gray-400 leading-tight">Maç Başı Yediği Gol</div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Deplasman */}
        <motion.div
          whileHover={{ scale: 1.01 }}
          className="relative overflow-hidden rounded-xl bg-gradient-to-br from-blue-950/90 via-blue-900/80 to-black p-2.5 shadow-xl"
          style={{
            boxShadow: '0 0 20px rgba(37, 99, 235, 0.3)',
            border: '1.5px solid rgba(59, 130, 246, 0.4)',
          }}
        >
          <div className="absolute -top-16 -right-16 w-32 h-32 bg-blue-600/25 rounded-full blur-3xl" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
          
          <div className="relative z-10">
            <div className="flex items-center gap-1.5 mb-2">
              <div className="w-5 h-5 bg-blue-500/20 rounded-md flex items-center justify-center border border-blue-400/30">
                <Plane className="w-3 h-3 text-blue-400" strokeWidth={2.5} />
              </div>
              <span className="text-white font-bold text-xs truncate">{match.away_team}</span>
            </div>
            
            <div className="space-y-2">
              <div className="bg-black/40 rounded-lg p-2 border border-green-500/25"
                style={{ boxShadow: '0 0 15px rgba(34, 197, 94, 0.15)' }}
              >
                <div className="flex items-center gap-1.5 mb-0.5">
                  <div className="w-3.5 h-3.5 bg-green-500/30 rounded-full flex items-center justify-center">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-400"
                      style={{ boxShadow: '0 0 8px rgba(74, 222, 128, 0.8)' }}
                    />
                  </div>
                  <span 
                    className="text-green-400 text-2xl font-black tracking-tight"
                    style={{ textShadow: '0 0 15px rgba(74, 222, 128, 0.8), 0 0 30px rgba(74, 222, 128, 0.4)' }}
                  >
                    {match.season_away_attack.toFixed(2)}
                  </span>
                </div>
                <div className="text-[9px] text-gray-400 leading-tight">Maç Başı Attığı Gol</div>
              </div>
              
              <div className="bg-black/40 rounded-lg p-2 border border-red-500/25"
                style={{ boxShadow: '0 0 15px rgba(239, 68, 68, 0.15)' }}
              >
                <div className="flex items-center gap-1.5 mb-0.5">
                  <div className="w-3.5 h-3.5 bg-red-500/30 rounded-full flex items-center justify-center">
                    <div className="w-1.5 h-1.5 rounded-full bg-red-400"
                      style={{ boxShadow: '0 0 8px rgba(248, 113, 113, 0.8)' }}
                    />
                  </div>
                  <span 
                    className="text-red-400 text-2xl font-black tracking-tight"
                    style={{ textShadow: '0 0 15px rgba(248, 113, 113, 0.8), 0 0 30px rgba(248, 113, 113, 0.4)' }}
                  >
                    {match.season_away_defense.toFixed(2)}
                  </span>
                </div>
                <div className="text-[9px] text-gray-400 leading-tight">Maç Başı Yediği Gol</div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* 2. Verilerin Özeti - Dinamik Analiz */}
      <motion.div
        whileHover={{ scale: 1.005 }}
        className="relative overflow-hidden rounded-xl bg-gradient-to-br from-purple-950/90 via-purple-900/80 to-black p-2.5 shadow-xl"
        style={{
          boxShadow: '0 0 25px rgba(168, 85, 247, 0.35)',
          border: '1.5px solid rgba(168, 85, 247, 0.5)',
        }}
      >
        <div className="absolute -top-16 -left-16 w-40 h-40 bg-purple-600/30 rounded-full blur-3xl" />
        <div className="absolute -bottom-16 -right-16 w-40 h-40 bg-fuchsia-600/25 rounded-full blur-3xl" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
        
        <div className="relative z-10 flex items-start gap-2.5">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-2">
              <BarChart3 className="w-4 h-4 text-purple-400" strokeWidth={2.5} 
                style={{ filter: 'drop-shadow(0 0 6px rgba(168, 85, 247, 0.6))' }}
              />
              <span className="text-white font-bold text-xs">Verilerin Özeti</span>
            </div>
            <div className="space-y-1.5">
              {/* Dinamik Analiz 1 - Her iki takım attack kontrolü */}
              {match.season_home_attack >= 1.3 && match.season_away_attack >= 1.3 ? (
                <div className="flex items-start gap-1.5">
                  <div className="w-4 h-4 bg-green-500/30 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <CheckCircle2 className="w-3 h-3 text-green-400" strokeWidth={3}
                      style={{ filter: 'drop-shadow(0 0 6px rgba(74, 222, 128, 0.8))' }}
                    />
                  </div>
                  <span className="text-gray-200 text-[10px] leading-tight">
                    İki takımın da gol üretme formu güçlü.
                  </span>
                </div>
              ) : (
                <div className="flex items-start gap-1.5">
                  <div className="w-4 h-4 bg-amber-500/30 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <div className="w-2 h-2 rounded-full bg-amber-400"
                      style={{ boxShadow: '0 0 8px rgba(251, 191, 36, 0.9)' }}
                    />
                  </div>
                  <span className="text-gray-200 text-[10px] leading-tight">
                    Takımların ofansif performansı orta düzeyde.
                  </span>
                </div>
              )}
              
              {/* Dinamik Analiz 2 - Ev sahibi defense kontrolü */}
              {match.season_home_defense >= 1.3 ? (
                <div className="flex items-start gap-1.5">
                  <div className="w-4 h-4 bg-amber-500/30 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <div className="w-2 h-2 rounded-full bg-amber-400"
                      style={{ boxShadow: '0 0 8px rgba(251, 191, 36, 0.9)' }}
                    />
                  </div>
                  <span className="text-gray-200 text-[10px] leading-tight">
                    {match.home_team} savunmada daha fazla gol yiyor.
                  </span>
                </div>
              ) : (
                <div className="flex items-start gap-1.5">
                  <div className="w-4 h-4 bg-green-500/30 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <CheckCircle2 className="w-3 h-3 text-green-400" strokeWidth={3}
                      style={{ filter: 'drop-shadow(0 0 6px rgba(74, 222, 128, 0.8))' }}
                    />
                  </div>
                  <span className="text-gray-200 text-[10px] leading-tight">
                    {match.home_team} savunmada istikrarlı performans gösteriyor.
                  </span>
                </div>
              )}
              
              {/* Dinamik Analiz 3 - Deplasman attack + defense kontrolü */}
              {match.season_away_attack >= 1.3 && match.season_away_defense >= 1.3 ? (
                <div className="flex items-start gap-1.5">
                  <div className="w-4 h-4 bg-green-500/30 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <CheckCircle2 className="w-3 h-3 text-green-400" strokeWidth={3}
                      style={{ filter: 'drop-shadow(0 0 6px rgba(74, 222, 128, 0.8))' }}
                    />
                  </div>
                  <span className="text-gray-200 text-[10px] leading-tight">
                    {match.away_team} hem gol atıyor hem de rakibine fırsat veriyor.
                  </span>
                </div>
              ) : match.season_away_attack >= 1.3 ? (
                <div className="flex items-start gap-1.5">
                  <div className="w-4 h-4 bg-green-500/30 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <CheckCircle2 className="w-3 h-3 text-green-400" strokeWidth={3}
                      style={{ filter: 'drop-shadow(0 0 6px rgba(74, 222, 128, 0.8))' }}
                    />
                  </div>
                  <span className="text-gray-200 text-[10px] leading-tight">
                    {match.away_team} deplasmanda etkili ofans sergiliyor.
                  </span>
                </div>
              ) : (
                <div className="flex items-start gap-1.5">
                  <div className="w-4 h-4 bg-amber-500/30 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <div className="w-2 h-2 rounded-full bg-amber-400"
                      style={{ boxShadow: '0 0 8px rgba(251, 191, 36, 0.9)' }}
                    />
                  </div>
                  <span className="text-gray-200 text-[10px] leading-tight">
                    {match.away_team} deplasmanda gol bulmakta zorlanıyor.
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Toplam Gol Beklentisi - Parlak Yeşil Neon */}
          <motion.div
            whileHover={{ scale: 1.03 }}
            className="relative bg-gradient-to-br from-green-900/60 to-emerald-900/60 rounded-xl px-3 py-2 text-center"
            style={{
              boxShadow: '0 0 30px rgba(34, 197, 94, 0.5), inset 0 0 20px rgba(34, 197, 94, 0.2)',
              border: '2px solid rgba(74, 222, 128, 0.6)',
            }}
          >
            <div className="absolute -top-8 -right-8 w-24 h-24 bg-green-500/40 rounded-full blur-2xl" />
            <div className="relative z-10">
              <div className="w-7 h-7 mx-auto mb-1 bg-green-500/30 rounded-full flex items-center justify-center border border-green-400/50">
                <Target className="w-4 h-4 text-green-400" strokeWidth={2.5}
                  style={{ filter: 'drop-shadow(0 0 8px rgba(74, 222, 128, 0.9))' }}
                />
              </div>
              <div className="text-[8px] text-green-300 font-bold mb-1"
                style={{ textShadow: '0 0 8px rgba(134, 239, 172, 0.6)' }}
              >
                Toplam Gol Beklentisi
              </div>
              <div 
                className="text-green-400 text-3xl font-black leading-none"
                style={{ 
                  textShadow: '0 0 25px rgba(74, 222, 128, 1), 0 0 50px rgba(74, 222, 128, 0.7)'
                }}
              >
                {match.expected_goals?.toFixed(2) || '0.00'}
              </div>
            </div>
          </motion.div>
        </div>
      </motion.div>

      {/* 3. Son 5 Maç - Çok Kompakt */}
      {(match.form_home_attack || match.form_away_attack) && (
        <motion.div
          whileHover={{ scale: 1.005 }}
          className="relative overflow-hidden rounded-xl bg-gradient-to-br from-purple-950/90 via-purple-900/80 to-black p-2.5 shadow-xl"
          style={{
            boxShadow: '0 0 25px rgba(192, 132, 252, 0.3)',
            border: '1.5px solid rgba(192, 132, 252, 0.4)',
          }}
        >
          <div className="absolute -top-16 -left-16 w-40 h-40 bg-purple-600/25 rounded-full blur-3xl" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
          
          <div className="relative z-10">
            <div className="flex items-center gap-1.5 mb-2">
              <TrendingUp className="w-4 h-4 text-purple-400" strokeWidth={2.5}
                style={{ filter: 'drop-shadow(0 0 6px rgba(192, 132, 252, 0.6))' }}
              />
              <span className="text-white font-bold text-xs">Son 5 Maç Performansı</span>
            </div>

            <div className="space-y-1.5">
              {/* Ev Sahibi */}
              <div className="bg-black/40 rounded-lg p-2 border border-white/10">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 bg-red-500/20 rounded-md flex items-center justify-center flex-shrink-0 border border-red-400/30">
                    <Home className="w-3 h-3 text-red-400" strokeWidth={2.5} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span 
                      className="text-green-400 text-base font-bold"
                      style={{ textShadow: '0 0 10px rgba(74, 222, 128, 0.6)' }}
                    >
                      {match.form_home_attack?.toFixed(2) || '0.00'}
                    </span>
                    <span className="text-[9px] text-gray-500 ml-1.5">Maç Başı</span>
                  </div>
                  <div className="flex gap-0.5">
                    {homeFormDots.map((isGood, idx) => (
                      <motion.div
                        key={idx}
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: idx * 0.04 }}
                        className={`w-2 h-2 rounded-full ${isGood ? 'bg-green-500' : 'bg-red-500'}`}
                        style={{
                          boxShadow: isGood 
                            ? '0 0 8px rgba(74, 222, 128, 0.8)' 
                            : '0 0 8px rgba(248, 113, 113, 0.8)'
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Deplasman */}
              <div className="bg-black/40 rounded-lg p-2 border border-white/10">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 bg-blue-500/20 rounded-md flex items-center justify-center flex-shrink-0 border border-blue-400/30">
                    <Plane className="w-3 h-3 text-blue-400" strokeWidth={2.5} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span 
                      className="text-green-400 text-base font-bold"
                      style={{ textShadow: '0 0 10px rgba(74, 222, 128, 0.6)' }}
                    >
                      {match.form_away_attack?.toFixed(2) || '0.00'}
                    </span>
                    <span className="text-[9px] text-gray-500 ml-1.5">Maç Başı</span>
                  </div>
                  <div className="flex gap-0.5">
                    {awayFormDots.map((isGood, idx) => (
                      <motion.div
                        key={idx}
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: idx * 0.04 }}
                        className={`w-2 h-2 rounded-full ${isGood ? 'bg-green-500' : 'bg-red-500'}`}
                        style={{
                          boxShadow: isGood 
                            ? '0 0 8px rgba(74, 222, 128, 0.8)' 
                            : '0 0 8px rgba(248, 113, 113, 0.8)'
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* 4. Gol Oranları Tablosu */}
      {(match.odd_over_15 || match.odd_over_25 || match.odd_over_35 || match.odd_over_45) && (
        <motion.div
          whileHover={{ scale: 1.005 }}
          className="relative overflow-hidden rounded-xl bg-gradient-to-br from-indigo-950/90 via-indigo-900/80 to-black p-3 shadow-xl"
          style={{
            boxShadow: '0 0 25px rgba(99, 102, 241, 0.3)',
            border: '1.5px solid rgba(129, 140, 248, 0.4)',
          }}
        >
          <div className="absolute -top-16 -right-16 w-40 h-40 bg-indigo-600/25 rounded-full blur-3xl" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
          
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-3">
              <BarChart3 className="w-4 h-4 text-indigo-400" strokeWidth={2.5}
                style={{ filter: 'drop-shadow(0 0 6px rgba(129, 140, 248, 0.6))' }}
              />
              <span className="text-white font-bold text-sm">Gol Oranları</span>
            </div>

            {/* Tablo */}
            <div className="bg-black/40 rounded-lg overflow-hidden border border-indigo-500/20">
              {/* Header */}
              <div className="grid grid-cols-3 bg-indigo-500/10 border-b border-indigo-500/20">
                <div className="p-2 text-center">
                  <span className="text-gray-400 text-xs font-semibold"></span>
                </div>
                <div className="p-2 text-center border-x border-indigo-500/20">
                  <span className="text-indigo-300 text-xs font-bold">Alt</span>
                </div>
                <div className="p-2 text-center">
                  <span className="text-indigo-300 text-xs font-bold">Üst</span>
                </div>
              </div>

              {/* Rows */}
              {match.odd_over_15 && (
                <div className="grid grid-cols-3 border-b border-indigo-500/10 hover:bg-indigo-500/5 transition-colors">
                  <div className="p-2 text-center">
                    <span className="text-white text-sm font-bold">1.5</span>
                  </div>
                  <div className="p-2 text-center border-x border-indigo-500/10">
                    <span className="text-amber-400 text-sm font-bold">{match.odd_under_15?.toFixed(2) || '-'}</span>
                  </div>
                  <div className="p-2 text-center">
                    <span className="text-green-400 text-sm font-bold">{match.odd_over_15?.toFixed(2) || '-'}</span>
                  </div>
                </div>
              )}

              {match.odd_over_25 && (
                <div className="grid grid-cols-3 border-b border-indigo-500/10 hover:bg-indigo-500/5 transition-colors bg-indigo-500/5">
                  <div className="p-2 text-center">
                    <span className="text-white text-sm font-bold">2.5</span>
                  </div>
                  <div className="p-2 text-center border-x border-indigo-500/10">
                    <span className="text-amber-400 text-sm font-bold">{match.odd_under_25?.toFixed(2) || '-'}</span>
                  </div>
                  <div className="p-2 text-center">
                    <span className="text-green-400 text-sm font-bold">{match.odd_over_25?.toFixed(2) || '-'}</span>
                  </div>
                </div>
              )}

              {match.odd_over_35 && (
                <div className="grid grid-cols-3 border-b border-indigo-500/10 hover:bg-indigo-500/5 transition-colors">
                  <div className="p-2 text-center">
                    <span className="text-white text-sm font-bold">3.5</span>
                  </div>
                  <div className="p-2 text-center border-x border-indigo-500/10">
                    <span className="text-amber-400 text-sm font-bold">{match.odd_under_35?.toFixed(2) || '-'}</span>
                  </div>
                  <div className="p-2 text-center">
                    <span className="text-green-400 text-sm font-bold">{match.odd_over_35?.toFixed(2) || '-'}</span>
                  </div>
                </div>
              )}

              {match.odd_over_45 && (
                <div className="grid grid-cols-3 hover:bg-indigo-500/5 transition-colors">
                  <div className="p-2 text-center">
                    <span className="text-white text-sm font-bold">4.5</span>
                  </div>
                  <div className="p-2 text-center border-x border-indigo-500/10">
                    <span className="text-amber-400 text-sm font-bold">{match.odd_under_45?.toFixed(2) || '-'}</span>
                  </div>
                  <div className="p-2 text-center">
                    <span className="text-green-400 text-sm font-bold">{match.odd_over_45?.toFixed(2) || '-'}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
