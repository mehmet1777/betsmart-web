'use client';

import { motion } from 'framer-motion';
import { Home, Plane, TrendingUp, TrendingDown, Target, CheckCircle2, Clipboard } from 'lucide-react';

/**
 * Match Detail Card - Premium Glassmorphism Design
 * Koyu mor/lacivert tema, neon efektler, modern animasyonlar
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
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-2.5"
    >
      {/* 1. Takım Kartları - Yan Yana, Glassmorphism */}
      <div className="grid grid-cols-2 gap-2.5">
        {/* Ev Sahibi - Bordo/Kırmızı */}
        <motion.div
          whileHover={{ scale: 1.02 }}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-red-950/40 via-red-900/30 to-red-950/40 backdrop-blur-xl border border-red-500/20 p-3.5 shadow-lg shadow-red-900/20"
        >
          {/* Neon glow effect */}
          <div className="absolute inset-0 bg-gradient-to-br from-red-500/5 via-transparent to-transparent pointer-events-none" />
          <div className="absolute -top-10 -right-10 w-32 h-32 bg-red-500/10 rounded-full blur-2xl" />
          
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-6 h-6 bg-red-500/20 backdrop-blur-sm rounded-lg flex items-center justify-center border border-red-400/30">
                <Home className="w-3.5 h-3.5 text-red-400" strokeWidth={2.5} />
              </div>
              <span className="text-white font-bold text-xs truncate">{match.home_team}</span>
            </div>
            
            <div className="space-y-2.5">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-4 h-4 bg-green-500/20 rounded-md flex items-center justify-center">
                    <div className="w-2 h-2 rounded-full bg-green-400 shadow-lg shadow-green-400/50"></div>
                  </div>
                  <span className="text-green-400 text-2xl font-black tracking-tight drop-shadow-[0_0_8px_rgba(74,222,128,0.5)]">
                    {match.season_home_attack.toFixed(2)}
                  </span>
                </div>
                <div className="text-[9px] text-gray-400 leading-tight pl-6">Maç Başı<br/>Attığı Gol</div>
              </div>
              
              <div className="border-t border-white/10 pt-2.5">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-4 h-4 bg-red-500/20 rounded-md flex items-center justify-center">
                    <div className="w-2 h-2 rounded-full bg-red-400 shadow-lg shadow-red-400/50"></div>
                  </div>
                  <span className="text-red-400 text-2xl font-black tracking-tight drop-shadow-[0_0_8px_rgba(248,113,113,0.5)]">
                    {match.season_home_defense.toFixed(2)}
                  </span>
                </div>
                <div className="text-[9px] text-gray-400 leading-tight pl-6">Maç Başı<br/>Yediği Gol</div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Deplasman - Lacivert/Mavi */}
        <motion.div
          whileHover={{ scale: 1.02 }}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-950/40 via-blue-900/30 to-indigo-950/40 backdrop-blur-xl border border-blue-500/20 p-3.5 shadow-lg shadow-blue-900/20"
        >
          {/* Neon glow effect */}
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-transparent pointer-events-none" />
          <div className="absolute -top-10 -right-10 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl" />
          
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-6 h-6 bg-blue-500/20 backdrop-blur-sm rounded-lg flex items-center justify-center border border-blue-400/30">
                <Plane className="w-3.5 h-3.5 text-blue-400" strokeWidth={2.5} />
              </div>
              <span className="text-white font-bold text-xs truncate">{match.away_team}</span>
            </div>
            
            <div className="space-y-2.5">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-4 h-4 bg-green-500/20 rounded-md flex items-center justify-center">
                    <div className="w-2 h-2 rounded-full bg-green-400 shadow-lg shadow-green-400/50"></div>
                  </div>
                  <span className="text-green-400 text-2xl font-black tracking-tight drop-shadow-[0_0_8px_rgba(74,222,128,0.5)]">
                    {match.season_away_attack.toFixed(2)}
                  </span>
                </div>
                <div className="text-[9px] text-gray-400 leading-tight pl-6">Maç Başı<br/>Attığı Gol</div>
              </div>
              
              <div className="border-t border-white/10 pt-2.5">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-4 h-4 bg-red-500/20 rounded-md flex items-center justify-center">
                    <div className="w-2 h-2 rounded-full bg-red-400 shadow-lg shadow-red-400/50"></div>
                  </div>
                  <span className="text-red-400 text-2xl font-black tracking-tight drop-shadow-[0_0_8px_rgba(248,113,113,0.5)]">
                    {match.season_away_defense.toFixed(2)}
                  </span>
                </div>
                <div className="text-[9px] text-gray-400 leading-tight pl-6">Maç Başı<br/>Yediği Gol</div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* 2. Verilerin Özeti + Toplam Beklenti - Mor Glassmorphism */}
      <motion.div
        whileHover={{ scale: 1.01 }}
        className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-purple-950/40 via-purple-900/30 to-indigo-950/40 backdrop-blur-xl border border-purple-500/20 p-3.5 shadow-lg shadow-purple-900/20"
      >
        {/* Neon glow */}
        <div className="absolute -top-10 -left-10 w-40 h-40 bg-purple-500/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-indigo-500/10 rounded-full blur-3xl" />
        
        <div className="relative z-10 flex items-start gap-3">
          {/* Sol: Veriler */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2.5">
              <Clipboard className="w-4 h-4 text-purple-400" strokeWidth={2.5} />
              <span className="text-white font-bold text-xs">Verilerin Özeti</span>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-green-400 flex-shrink-0 mt-0.5" strokeWidth={2.5} />
                <span className="text-gray-300 text-[10px] leading-tight">
                  Toplam Beklenen: <span className="text-white font-bold">{match.expected_goals?.toFixed(2) || '0.00'}</span>
                </span>
              </div>
              <div className="flex items-start gap-2">
                <div className="w-3.5 h-3.5 bg-amber-500/20 rounded flex items-center justify-center flex-shrink-0 mt-0.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-amber-400"></div>
                </div>
                <span className="text-gray-300 text-[10px] leading-tight">
                  Kategori: <span className="text-amber-400 font-bold">ALTIN</span> <span className="text-gray-500">(75% güven)</span>
                </span>
              </div>
              <div className="flex items-start gap-2">
                <div className="w-3.5 h-3.5 bg-cyan-500/20 rounded flex items-center justify-center flex-shrink-0 mt-0.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-cyan-400"></div>
                </div>
                <span className="text-gray-300 text-[10px] leading-tight">
                  📊 DENGELI <span className="text-gray-500">(Ev:1.75 × Dep:1.62)</span>
                </span>
              </div>
            </div>
          </div>

          {/* Sağ: Toplam Gol - Yeşil Neon */}
          <motion.div
            whileHover={{ scale: 1.05 }}
            className="relative bg-gradient-to-br from-green-900/40 to-emerald-900/40 backdrop-blur-sm border border-green-500/40 rounded-xl px-4 py-3 text-center shadow-lg shadow-green-900/30"
          >
            <div className="absolute inset-0 bg-green-500/5 rounded-xl" />
            <div className="relative z-10">
              <div className="w-9 h-9 mx-auto mb-1.5 bg-green-500/20 rounded-full flex items-center justify-center backdrop-blur-sm border border-green-400/30">
                <Target className="w-5 h-5 text-green-400" strokeWidth={2.5} />
              </div>
              <div className="text-[9px] text-green-300 font-bold mb-1">Toplam Gol Beklentisi</div>
              <div className="text-green-400 text-3xl font-black leading-none drop-shadow-[0_0_12px_rgba(74,222,128,0.6)]">
                {match.expected_goals?.toFixed(2) || '0.00'}
              </div>
            </div>
          </motion.div>
        </div>
      </motion.div>

      {/* 3. Son 5 Maç Performansı - Turuncu/Kahverengi Glassmorphism */}
      {(match.form_home_attack || match.form_away_attack) && (
        <motion.div
          whileHover={{ scale: 1.01 }}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-orange-950/40 via-amber-900/30 to-orange-950/40 backdrop-blur-xl border border-orange-500/20 p-3.5 shadow-lg shadow-orange-900/20"
        >
          {/* Neon glow */}
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-orange-500/10 rounded-full blur-3xl" />
          
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-2.5">
              <TrendingUp className="w-4 h-4 text-orange-400" strokeWidth={2.5} />
              <span className="text-white font-bold text-xs">Son 5 Maç Performansı</span>
            </div>

            <div className="space-y-2.5">
              {/* Ev Sahibi */}
              <div className="flex items-center gap-2.5">
                <div className="w-6 h-6 bg-red-500/20 backdrop-blur-sm rounded-lg flex items-center justify-center flex-shrink-0 border border-red-400/30">
                  <Home className="w-3.5 h-3.5 text-red-400" strokeWidth={2.5} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[9px] text-gray-400 mb-0.5">Son 5 Maç</div>
                  <div className="flex items-center gap-2">
                    <span className="text-green-400 text-sm font-bold drop-shadow-[0_0_6px_rgba(74,222,128,0.4)]">
                      {match.form_home_attack?.toFixed(2) || '0.00'}
                    </span>
                    <span className="text-[9px] text-gray-500">Maç Başı Attığı Gol</span>
                  </div>
                </div>
                <div className="flex gap-1">
                  {homeFormDots.map((isGood, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: idx * 0.05 }}
                      className={`w-2 h-2 rounded-full ${
                        isGood 
                          ? 'bg-green-500 shadow-[0_0_6px_rgba(74,222,128,0.6)]' 
                          : 'bg-red-500 shadow-[0_0_6px_rgba(248,113,113,0.6)]'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Deplasman */}
              <div className="flex items-center gap-2.5">
                <div className="w-6 h-6 bg-blue-500/20 backdrop-blur-sm rounded-lg flex items-center justify-center flex-shrink-0 border border-blue-400/30">
                  <Plane className="w-3.5 h-3.5 text-blue-400" strokeWidth={2.5} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[9px] text-gray-400 mb-0.5">Son 5 Maç</div>
                  <div className="flex items-center gap-2">
                    <span className="text-green-400 text-sm font-bold drop-shadow-[0_0_6px_rgba(74,222,128,0.4)]">
                      {match.form_away_attack?.toFixed(2) || '0.00'}
                    </span>
                    <span className="text-[9px] text-gray-500">Maç Başı Attığı Gol</span>
                  </div>
                </div>
                <div className="flex gap-1">
                  {awayFormDots.map((isGood, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: idx * 0.05 }}
                      className={`w-2 h-2 rounded-full ${
                        isGood 
                          ? 'bg-green-500 shadow-[0_0_6px_rgba(74,222,128,0.6)]' 
                          : 'bg-red-500 shadow-[0_0_6px_rgba(248,113,113,0.6)]'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* 4. Analiz Sonucu - Yeşil Glassmorphism */}
      <motion.div
        whileHover={{ scale: 1.02 }}
        className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-green-950/40 via-emerald-900/30 to-green-950/40 backdrop-blur-xl border border-green-500/30 p-3.5 shadow-lg shadow-green-900/30"
      >
        {/* Neon glow */}
        <div className="absolute inset-0 bg-gradient-to-br from-green-500/10 via-transparent to-transparent" />
        <div className="absolute -top-10 -left-10 w-40 h-40 bg-green-500/10 rounded-full blur-3xl" />
        
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-green-500/20 backdrop-blur-sm rounded-full flex items-center justify-center border border-green-400/40">
              <CheckCircle2 className="w-5 h-5 text-green-400" strokeWidth={2.5} />
            </div>
            <span className="text-white font-bold text-xs">Analiz Sonucu</span>
          </div>
          <div className="text-right">
            <div className="text-green-400 text-xs font-bold drop-shadow-[0_0_8px_rgba(74,222,128,0.4)]">Gollü Maç</div>
            <div className="text-green-300 text-lg font-black leading-none drop-shadow-[0_0_12px_rgba(134,239,172,0.5)]">
              Potansiyeli YÜKSEK
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
