'use client';

import { useState, useEffect } from 'react';
import { Zap, ChevronRight, Crown, Clock, Lock, Layers } from 'lucide-react';
import StatsCard from './StatsCard';
import AIModal from './AIModal';
import KombinasyonModal from './KombinasyonModal';
import { generateAICommentary } from './aiCommentary';
import { MAJOR_LEAGUES, isMajorLeague } from '@/lib/constants';

interface Prediction {
  match_uuid: string;
  home_team: string;
  away_team: string;
  league: string;
  datetime: string;
  probability: number;
  confidence: 'high' | 'medium' | 'low';
  reasons: string[];
  predicted_scores: string[];
  ai_commentary?: string;
  home_attack?: number;
  home_defense?: number;
  away_attack?: number;
  away_defense?: number;
  home_expected_goal?: number;
  away_expected_goal?: number;
  total_expected_goal?: number;
  odd_1?: number | null;
  odd_x?: number | null;
  odd_2?: number | null;
  first_half_home_attack?: number;
  first_half_home_defense?: number;
  first_half_away_attack?: number;
  first_half_away_defense?: number;
  first_half_home_expected?: number;
  first_half_away_expected?: number;
  first_half_total_expected?: number;
  // 🆕 Sezon istatistikleri
  season_home_attack?: number;
  season_home_defense?: number;
  season_away_attack?: number;
  season_away_defense?: number;
  season_expected_home?: number;
  season_expected_away?: number;
  season_expected_total?: number;
}

interface PredictionsResponse {
  success: boolean;
  total_matches: number;
  matches_with_details: number;
  predictions: Prediction[];
  error?: string;
}

export default function SkorTahmini() {
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedMatch, setExpandedMatch] = useState<string | null>(null);
  const [totalMatches, setTotalMatches] = useState(0);
  const [matchesWithDetails, setMatchesWithDetails] = useState(0);
  
  // AI Modal state
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [currentCommentary, setCurrentCommentary] = useState('');
  const [currentMatchTeams, setCurrentMatchTeams] = useState({ home: '', away: '' });
  const [currentAnalysis, setCurrentAnalysis] = useState<Prediction | null>(null);
  
  // Kombinasyon Modal state
  const [isKombinasyonModalOpen, setIsKombinasyonModalOpen] = useState(false);
  
  // Şifre koruması
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const CORRECT_PASSWORD = 'Bet17';

  useEffect(() => {
    // Session storage'dan kontrol et (tarayıcı kapanınca siler)
    const savedAuth = sessionStorage.getItem('skorTahminAuth');
    if (savedAuth === CORRECT_PASSWORD) {
      setIsAuthenticated(true);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      loadPredictions();
    }
  }, [isAuthenticated]);

  const loadPredictions = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/score-predictions', {
        cache: 'no-store' // Her zaman fresh data çek
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Tahminler yüklenemedi');
      }
      
      const data: PredictionsResponse = await response.json();
      
      if (data.success) {
        // Saate göre sırala
        const sortedPredictions = data.predictions.sort((a, b) => {
          const timeA = a.datetime.split(' ')[1] || '00:00';
          const timeB = b.datetime.split(' ')[1] || '00:00';
          return timeA.localeCompare(timeB);
        });
        
        setPredictions(sortedPredictions);
        setTotalMatches(data.total_matches || 0);
        setMatchesWithDetails(data.matches_with_details || 0);
      } else {
        throw new Error(data.error || 'Bilinmeyen hata');
      }
    } catch (err: any) {
      console.error('Tahmin yükleme hatası:', err);
      setError(err.message || 'Tahminler yüklenirken bir hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (datetime: string) => {
    if (!datetime) return '00:00';

    try {
      const value = datetime.trim();
      const hasTimezone = /(?:Z|[+-]\d{2}:\d{2})$/i.test(value);
      const isoValue = value.includes('T') ? value : value.replace(' ', 'T');
      const date = new Date(hasTimezone ? isoValue : `${isoValue}Z`);
      if (Number.isNaN(date.getTime())) return datetime;

      return new Intl.DateTimeFormat('tr-TR', {
        timeZone: 'Europe/Istanbul',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      }).format(date);
    } catch {
      return datetime;
    }
  };

  const formatDate = (datetime: string) => {
    return 'Bugün';
  };

  const separatePredictions = () => {
    const major: Prediction[] = [];
    const general: Prediction[] = [];
    
    predictions.forEach(pred => {
      if (isMajorLeague(pred.league)) {
        major.push(pred);
      } else {
        general.push(pred);
      }
    });
    
    return { major, general };
  };

  const isRecommendedLowGoalMatch = (pred: Prediction) => {
    const values = [
      pred.total_expected_goal,
      pred.home_attack,
      pred.away_attack,
      pred.home_defense,
      pred.away_defense,
    ];

    return values.every((value) => value != null && Number.isFinite(Number(value)))
      && Number(pred.total_expected_goal) <= 2
      && Number(pred.home_attack) <= 1.8
      && Number(pred.away_attack) <= 1.8
      && Number(pred.home_defense) <= 1.8
      && Number(pred.away_defense) <= 1.8;
  };

  const getFavoriteBadge = (pred: Prediction) => {
    const odds = [pred.odd_1, pred.odd_x, pred.odd_2];
    if (odds.some((odd) => typeof odd !== 'number' || !Number.isFinite(odd) || odd <= 1)) return null;

    const [homeOdds, drawOdds, awayOdds] = odds as [number, number, number];
    const homePressure = (
      (pred.home_attack || 0) +
      (pred.season_home_attack || 0) +
      (pred.away_defense || 0) +
      (pred.season_away_defense || 0)
    ) / 4;
    const awayPressure = (
      (pred.away_attack || 0) +
      (pred.season_away_attack || 0) +
      (pred.home_defense || 0) +
      (pred.season_home_defense || 0)
    ) / 4;

    const marketPick: 'home' | 'draw' | 'away' =
      homeOdds <= drawOdds && homeOdds <= awayOdds ? 'home' :
      awayOdds <= drawOdds && awayOdds <= homeOdds ? 'away' : 'draw';

    let pick: 'home' | 'draw' | 'away' = marketPick;
    if (Math.abs(homePressure - awayPressure) <= 0.1 && drawOdds <= 2.8) {
      pick = 'draw';
    }
    if (homePressure < 1 && awayPressure < 1 && Math.min(homeOdds, awayOdds) > 1.4) {
      pick = 'draw';
    }
    if (
      homePressure >= 1 &&
      awayPressure >= 1 &&
      Math.abs(homePressure - awayPressure) <= 0.4 &&
      Math.abs(drawOdds - Math.min(homeOdds, awayOdds)) <= 0.2
    ) {
      pick = 'draw';
    }

    if (pick === 'draw') return { type: 'draw' as const, label: 'Dengeli maç' };
    return {
      type: 'team' as const,
      label: `Sistem favorisi: ${pick === 'home' ? pred.home_team : pred.away_team}`,
    };
  };

  const translateReason = (reason: string): string => {
    // H2H çevirileri
    reason = reason.replace(/H2H:/g, 'Karşılıklı Geçmiş:');
    reason = reason.replace(/H2H Bonus:/g, '✓ Bonus:');
    reason = reason.replace(/H2H CEZA:/g, '⚠️ Dikkat:');
    
    // Ev sahibi çevirileri
    reason = reason.replace(/Ev sahibi:/g, '🏠 Ev Sahibi:');
    reason = reason.replace(/Ev sahibi CEZA:/g, '⚠️ Ev Sahibi:');
    reason = reason.replace(/Ev sahibi RED:/g, '❌ Ev Sahibi:');
    
    // Deplasman çevirileri
    reason = reason.replace(/Deplasman:/g, '✈️ Deplasman:');
    reason = reason.replace(/Deplasman CEZA:/g, '⚠️ Deplasman:');
    reason = reason.replace(/Deplasman RED:/g, '❌ Deplasman:');
    
    // Teknik terimler
    reason = reason.replace(/Son (\d+) macin (\d+) tanesi <=3 gol/g, 'Son $1 maçın $2\'ü düşük skorlu');
    reason = reason.replace(/<=3 gol/g, 'düşük skorlu (3 gol altı)');
    reason = reason.replace(/>3 gol/g, 'yüksek skorlu (3 gol üstü)');
    reason = reason.replace(/Ort ([\d.]+) gol\/mac/g, 'Ortalama $1 gol/maç');
    reason = reason.replace(/dusuk skorlu/g, 'düşük skorlu');
    reason = reason.replace(/yetersiz/g, 'yeterli değil');
    reason = reason.replace(/yuksek/g, 'yüksek');
    reason = reason.replace(/cok yuksek/g, 'çok yüksek');
    reason = reason.replace(/mactan/g, 'maçtan');
    reason = reason.replace(/tanesi/g, 'tanesi');
    reason = reason.replace(/macin/g, 'maçın');
    
    // Beklenen gol çevirileri
    reason = reason.replace(/Beklenen toplam:/g, '📊 Tahmini toplam gol:');
    reason = reason.replace(/Ev:(\d+\.?\d*)/g, 'Ev sahibi: $1');
    reason = reason.replace(/Depl:(\d+\.?\d*)/g, 'Deplasman: $1');
    reason = reason.replace(/sinirda/g, 'sınırda');
    
    // Bonus mesajları
    reason = reason.replace(/kez tam 2-1\/1-2 bitti/g, 'kez 2-1 veya 1-2 skoruyla bitti');
    reason = reason.replace(/\(\+(\d+) puan\)/g, '');
    reason = reason.replace(/-(\d+)p/g, '');
    
    return reason;
  };

  const getTeamNameSize = (name: string) => {
    const length = name.length;
    if (length <= 10) return 'text-sm'; // Normal
    if (length <= 15) return 'text-xs'; // Orta
    return 'text-[11px]'; // Küçük
  };

  const toggleExpand = (uuid: string) => {
    setExpandedMatch(expandedMatch === uuid ? null : uuid);
  };

  const handleAIAnalysis = (pred: Prediction) => {
    // Önce DB'den gelen yorumu kullan, yoksa dinamik üret
    let commentary = pred.ai_commentary || '';
    
    if (!commentary) {
      // Fallback: Frontend'de dinamik üret (eski maçlar için)
      commentary = generateAICommentary({
        homeTeam: pred.home_team,
        awayTeam: pred.away_team,
        homeAttack: pred.home_attack || 0,
        homeDefense: pred.home_defense || 0,
        awayAttack: pred.away_attack || 0,
        awayDefense: pred.away_defense || 0,
        homeExpected: pred.home_expected_goal || 0,
        awayExpected: pred.away_expected_goal || 0,
        totalExpected: pred.total_expected_goal || 0,
        firstHalfHomeAttack: pred.first_half_home_attack,
        firstHalfHomeDefense: pred.first_half_home_defense,
        firstHalfAwayAttack: pred.first_half_away_attack,
        firstHalfAwayDefense: pred.first_half_away_defense,
        firstHalfHomeExpected: pred.first_half_home_expected,
        firstHalfAwayExpected: pred.first_half_away_expected,
        firstHalfTotalExpected: pred.first_half_total_expected
      });
    }
    
    setCurrentCommentary(commentary);
    setCurrentMatchTeams({ home: pred.home_team, away: pred.away_team });
    setCurrentAnalysis(pred);
    setAiModalOpen(true);
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput === CORRECT_PASSWORD) {
      setIsAuthenticated(true);
      sessionStorage.setItem('skorTahminAuth', CORRECT_PASSWORD);
      setPasswordError('');
    } else {
      setPasswordError('Yanlış şifre! Lütfen tekrar deneyin.');
      setPasswordInput('');
    }
  };

  // Şifre ekranı
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-black relative overflow-hidden">
        {/* Background Gradient & Glows */}
        <div className="absolute inset-0">
          {/* Top purple glow */}
          <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-96 h-96 bg-purple-600/40 rounded-full blur-[120px]"></div>
          {/* Middle purple glow */}
          <div className="absolute top-1/2 -translate-y-1/2 left-0 w-80 h-80 bg-purple-700/30 rounded-full blur-[100px]"></div>
          {/* Bottom purple glow */}
          <div className="absolute -bottom-32 right-0 w-96 h-96 bg-purple-800/30 rounded-full blur-[120px]"></div>
          {/* Subtle grid pattern */}
          <div className="absolute inset-0 opacity-5" style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, rgba(139, 92, 246, 0.3) 1px, transparent 0)`,
            backgroundSize: '40px 40px'
          }}></div>
        </div>

        {/* Main Content */}
        <div className="relative z-10 flex flex-col items-center justify-center min-h-screen px-6 py-12">
          {/* Lock Icon with Crown */}
          <div className="mb-8 relative">
            {/* Crown */}
            <div className="absolute -top-8 left-1/2 -translate-x-1/2 z-20">
              <Crown className="w-10 h-10 text-amber-400 fill-amber-400 drop-shadow-[0_0_12px_rgba(251,191,36,0.6)]" />
            </div>
            
            {/* Glow effect */}
            <div className="absolute inset-0 bg-purple-600/30 rounded-full blur-3xl scale-125"></div>
            
            {/* Lock container */}
            <div className="relative w-24 h-24 bg-gradient-to-br from-purple-600 via-purple-700 to-purple-900 rounded-3xl flex items-center justify-center shadow-2xl shadow-purple-900/60 border border-purple-500/30">
              {/* Inner glow */}
              <div className="absolute inset-2 bg-purple-500/20 rounded-2xl blur-sm"></div>
              <Lock className="w-12 h-12 text-white relative z-10" strokeWidth={2.5} />
              
              {/* PRO Badge */}
              <div className="absolute -bottom-2 -right-2 px-2 py-0.5 bg-gradient-to-r from-amber-400 to-amber-500 rounded-full text-black text-[10px] font-bold shadow-lg flex items-center gap-1">
                <svg className="w-2.5 h-2.5" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
                PRO
              </div>
            </div>
          </div>

          {/* Title */}
          <h1 className="text-5xl sm:text-6xl font-bold text-center mb-2 tracking-tight">
            <span className="text-white">Skor</span>
            <span className="bg-gradient-to-r from-purple-400 via-purple-500 to-purple-600 bg-clip-text text-transparent">Tahmin</span>
          </h1>

          {/* Subtitle */}
          <p className="text-gray-400 text-base sm:text-lg mb-10">
            Premium içeriğe giriş yapın
          </p>

          {/* Password Input Form */}
          <form onSubmit={handlePasswordSubmit} className="w-full max-w-sm space-y-5">
            {/* Glass morphism input */}
            <div className="relative group">
              {/* Glow effect on focus */}
              <div className="absolute -inset-0.5 bg-gradient-to-r from-purple-600 to-purple-700 rounded-[22px] opacity-0 group-focus-within:opacity-30 blur transition-opacity"></div>
              
              <div className="relative">
                {/* User icon */}
                <div className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-purple-400 transition-colors">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                
                {/* Input */}
                <input
                  type={showPassword ? "text" : "password"}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Şifre girin"
                  className="w-full h-16 pl-14 pr-14 bg-white/5 backdrop-blur-xl border border-white/10 rounded-[20px] text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/50 focus:bg-white/10 transition-all"
                  autoFocus
                />
                
                {/* Eye icon */}
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-purple-400 transition-colors"
                >
                  {showPassword ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Error Message */}
            {passwordError && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-3 backdrop-blur-sm animate-shake">
                <p className="text-red-400 text-sm text-center">{passwordError}</p>
              </div>
            )}

            {/* Login Button */}
            <button
              type="submit"
              className="relative w-full h-16 bg-gradient-to-r from-purple-600 via-purple-700 to-purple-600 hover:from-purple-500 hover:via-purple-600 hover:to-purple-500 text-white text-lg font-semibold rounded-[20px] shadow-lg shadow-purple-900/50 transition-all group overflow-hidden"
            >
              {/* Shine effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-1000"></div>
              
              <div className="relative flex items-center justify-center gap-2">
                <span>Giriş Yap</span>
                <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </div>
            </button>

            {/* Divider */}
            <div className="flex items-center gap-4 py-2">
              <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent"></div>
              <span className="text-gray-500 text-sm">veya</span>
              <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent"></div>
            </div>

            {/* Premium Button */}
            <button
              type="button"
              onClick={() => window.location.href = '/premium'}
              className="relative w-full h-14 bg-gradient-to-r from-amber-500/10 to-amber-600/10 border-2 border-amber-500/60 hover:border-amber-400 hover:from-amber-500/20 hover:to-amber-600/20 text-amber-400 text-base font-semibold rounded-[20px] transition-all group overflow-hidden"
            >
              {/* Shine effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-amber-400/20 to-transparent translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-1000"></div>
              
              <div className="relative flex items-center justify-center gap-2">
                <Crown className="w-5 h-5" fill="currentColor" />
                <span>Premium'a Yükselt</span>
              </div>
            </button>
          </form>

          {/* Security Badge */}
          <div className="mt-12 flex items-center gap-3 text-sm text-gray-500">
            <div className="flex items-center gap-1.5">
              <svg className="w-4 h-4 text-purple-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span>Güvenli giriş</span>
            </div>
            <span className="text-gray-700">•</span>
            <div className="flex items-center gap-1.5">
              <svg className="w-4 h-4 text-purple-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
              </svg>
              <span>Hızlı erişim</span>
            </div>
          </div>
        </div>

        {/* iOS Home Indicator */}
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-32 h-1 bg-white/30 rounded-full"></div>

        <style jsx>{`
          @keyframes shake {
            0%, 100% { transform: translateX(0); }
            25% { transform: translateX(-10px); }
            75% { transform: translateX(10px); }
          }
          .animate-shake {
            animation: shake 0.4s ease-in-out;
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#090B14] pb-24">
      {/* Header */}
      <div className="px-5 pt-6 pb-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            {/* Back Button */}
            <button
              onClick={() => window.location.href = '/'}
              className="w-10 h-10 bg-white/5 hover:bg-white/10 rounded-xl flex items-center justify-center transition-colors border border-white/10"
            >
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>

            <div className="w-12 h-12 bg-gradient-to-br from-[#8B5CF6] to-[#7C3AED] rounded-2xl flex items-center justify-center">
              <Zap className="w-6 h-6 text-white" fill="white" strokeWidth={2} />
            </div>
            <h1 className="text-2xl font-bold">
              <span className="text-white">Skor</span>
              <span className="text-[#8B5CF6]">Tahmin</span>
            </h1>
          </div>

          <button className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-amber-500/10 to-amber-600/10 border border-amber-500/30 rounded-full">
            <Crown className="w-3 h-3 text-amber-400" fill="currentColor" />
            <span className="text-xs text-amber-400 font-semibold">PRO</span>
          </button>
        </div>

        {/* Kombinasyon Butonu */}
        {predictions.length >= 2 && (
          <div className="mt-4">
            <button
              onClick={() => setIsKombinasyonModalOpen(true)}
              className="w-full py-3 px-4 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 rounded-xl font-semibold text-white transition-all flex items-center justify-center gap-2 shadow-lg shadow-purple-900/30"
            >
              <Layers className="w-5 h-5" />
              <span>İY/MS Kombinasyon Oluştur</span>
            </button>
          </div>
        )}

        {/* Hero Card */}
        <div className="relative bg-gradient-to-br from-[#0B0B16] to-[#0A0A14] rounded-[20px] p-5 border border-[#8B5CF6]/20 overflow-hidden">
          {/* Subtle Glow Effect */}
          <div className="absolute -left-20 -bottom-20 w-40 h-40 bg-[#8B5CF6]/10 rounded-full blur-3xl"></div>
          <div className="absolute -right-10 -top-10 w-32 h-32 bg-[#8B5CF6]/5 rounded-full blur-2xl"></div>
          
          <div className="relative z-10">
            {/* Content */}
            <div className="flex items-start gap-4">
              {/* Football Illustration */}
              <div className="hidden sm:flex items-center justify-center w-20 h-20 flex-shrink-0">
                <div className="relative w-16 h-16">
                  <div className="absolute inset-0 bg-gradient-to-br from-[#8B5CF6] to-[#A855F7] rounded-full opacity-20 blur-xl"></div>
                  <div className="relative w-16 h-16 bg-gradient-to-br from-[#8B5CF6]/30 to-[#A855F7]/30 rounded-full flex items-center justify-center border border-[#8B5CF6]/20">
                    <svg className="w-10 h-10 text-[#8B5CF6]" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm0-14c-3.31 0-6 2.69-6 6s2.69 6 6 6 6-2.69 6-6-2.69-6-6-6z"/>
                    </svg>
                  </div>
                </div>
              </div>

              {/* Divider */}
              <div className="hidden sm:block w-px h-20 bg-gradient-to-b from-transparent via-[#8B5CF6]/30 to-transparent flex-shrink-0"></div>

              {/* Text Content */}
              <div className="flex-1 min-w-0">
                {/* Analiz Durumu */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-gray-300 text-sm sm:text-base font-semibold mb-3">
                    <span>📊</span>
                    <span>Analiz Durumu:</span>
                  </div>
                  
                  <div className="space-y-1.5 text-gray-400 text-[11px] sm:text-xs leading-relaxed">
                    <div className="flex items-start gap-2">
                      <span className="text-gray-600 mt-0.5">•</span>
                      <span>Oynanmamış <span className="text-white font-semibold">{totalMatches}</span> maç analiz edildi</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="text-gray-600 mt-0.5">•</span>
                      <span>
                        <span className="text-white font-semibold">{Math.min(matchesWithDetails, totalMatches)}</span> maçın detaylı verileri mevcut
                        {totalMatches > 0 && (
                          <span className="text-purple-400 font-semibold ml-1">
                            (%{Math.round((Math.min(matchesWithDetails, totalMatches) / totalMatches) * 100)})
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="text-gray-600 mt-0.5">•</span>
                      <span><span className="text-white font-semibold">{predictions.length}</span> maç kriterlere uygun</span>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-2 text-gray-500 text-[10px] sm:text-xs leading-relaxed mt-2 pt-2 border-t border-gray-800/30">
                    <span className="mt-0.5">⏱️</span>
                    <span>Sistem her 20 dakikada bir otomatik çalışarak kalan maçların istatistiklerini çekip yeni tahminler ekliyor.</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex justify-center items-center py-20">
          <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-[#8B5CF6]"></div>
        </div>
      )}

      {/* Error */}
      {error && !loading && (
        <div className="mx-5 p-4 bg-red-500/10 border border-red-500/30 rounded-2xl">
          <p className="text-red-400 text-sm">{error}</p>
        </div>
      )}

      {/* Match List */}
      {!loading && !error && predictions.length > 0 && (() => {
        const { major, general } = separatePredictions();
        
        return (
          <div className="px-5 pb-20">
            {/* Major Leagues Section */}
            {major.length > 0 && (
              <div className="mb-8">
                <h2 className="text-xl font-bold text-purple-300 mb-4 flex items-center gap-2 px-1">
                  <span>⭐</span>
                  <span>Majör Ligler ({major.length})</span>
                </h2>
                <div className="space-y-3">
                  {major.map((pred) => {
                    const isExpanded = expandedMatch === pred.match_uuid;
                    const time = formatTime(pred.datetime);
                    const date = formatDate(pred.datetime);
                    const isRecommended = isRecommendedLowGoalMatch(pred);
                    const favoriteBadge = getFavoriteBadge(pred);
                    
                    return (
                      <div
                        key={pred.match_uuid}
                        className="bg-gradient-to-br from-[#13111C] to-[#0D0B14] rounded-3xl overflow-hidden border border-[#8B5CF6]/20 hover:border-[#8B5CF6]/40 transition-all duration-300"
                      >
                        {/* Match Row */}
                        <div
                          onClick={() => toggleExpand(pred.match_uuid)}
                          className="p-3 cursor-pointer"
                        >
                          {/* Time + Teams Header */}
                          <div className="flex items-center justify-between">
                            {/* Time */}
                            <div className="flex flex-col items-center justify-center min-w-[48px]">
                              <Clock className="w-3 h-3 text-[#8B5CF6] mb-0.5" strokeWidth={2} />
                              <div className="text-white font-bold text-xs leading-none">{time}</div>
                              <div className="text-gray-500 text-[8px] leading-tight mt-0.5">{date}</div>
                            </div>

                            {/* Team Names Only */}
                            <div className="flex-1 flex items-center justify-center gap-3 mx-3 min-w-0">
                              {/* Home Team */}
                              <span className="text-white text-sm font-semibold text-right truncate max-w-[40%]">
                                {pred.home_team}
                              </span>

                              {/* VS */}
                              <span className="text-gray-500 text-xs font-medium flex-shrink-0">-</span>

                              {/* Away Team */}
                              <span className="text-white text-sm font-semibold text-left truncate max-w-[40%]">
                                {pred.away_team}
                              </span>
                            </div>

                            {/* Arrow */}
                            <div className="w-6 h-6 bg-[#8B5CF6]/10 rounded-full flex items-center justify-center flex-shrink-0">
                              <ChevronRight
                                className={`w-3 h-3 text-[#8B5CF6] transition-transform duration-200 ${
                                  isExpanded ? 'rotate-90' : ''
                                }`}
                                strokeWidth={2.5}
                              />
                            </div>
                          </div>
                          {(isRecommended || favoriteBadge) && (
                            <div className="mt-2 flex flex-wrap justify-end gap-1.5">
                              {favoriteBadge && (
                                <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold tracking-wide ${
                                  favoriteBadge.type === 'draw'
                                    ? 'border-amber-300/30 bg-amber-300/10 text-amber-200'
                                    : 'border-sky-300/30 bg-sky-300/10 text-sky-200'
                                }`}>
                                  {favoriteBadge.label}
                                </span>
                              )}
                              {isRecommended && (
                                <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-bold tracking-wide text-emerald-300">
                                  Önerilen
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Expanded Details */}
                        {isExpanded && (
                          <div className="border-t border-[#8B5CF6]/10 bg-black/20 px-3 py-3 space-y-2.5">
                            <div className="mb-0.5 flex items-center justify-between gap-2">
                              <span className="text-[10px] font-bold uppercase tracking-wide text-violet-200/75">{pred.league}</span>
                              <span className="rounded-full border border-white/[0.07] px-2 py-1 text-[9px] text-slate-400">Maç analizi</span>
                            </div>

                            {/* Gradient Divider */}
                            <div className="w-full h-px bg-gradient-to-r from-transparent via-purple-500/40 to-transparent my-2.5"></div>

                            {/* Stats Display */}
                            <StatsCard 
                              reasons={pred.reasons}
                              homeTeam={pred.home_team}
                              awayTeam={pred.away_team}
                              probability={pred.probability}
                              predictedScores={pred.predicted_scores}
                              homeAttack={pred.home_attack || 0}
                              homeDefense={pred.home_defense || 0}
                              awayAttack={pred.away_attack || 0}
                              awayDefense={pred.away_defense || 0}
                              homeExpectedGoal={pred.home_expected_goal || 0}
                              awayExpectedGoal={pred.away_expected_goal || 0}
                              totalExpectedGoal={pred.total_expected_goal || 0}
                              firstHalfHomeAttack={pred.first_half_home_attack || 0}
                              firstHalfHomeDefense={pred.first_half_home_defense || 0}
                              firstHalfAwayAttack={pred.first_half_away_attack || 0}
                              firstHalfAwayDefense={pred.first_half_away_defense || 0}
                              firstHalfHomeExpected={pred.first_half_home_expected || 0}
                              firstHalfAwayExpected={pred.first_half_away_expected || 0}
                              firstHalfTotalExpected={pred.first_half_total_expected || 0}
                              seasonHomeAttack={pred.season_home_attack || 0}
                              seasonHomeDefense={pred.season_home_defense || 0}
                              seasonAwayAttack={pred.season_away_attack || 0}
                              seasonAwayDefense={pred.season_away_defense || 0}
                              seasonExpectedHome={pred.season_expected_home || 0}
                              seasonExpectedAway={pred.season_expected_away || 0}
                              seasonExpectedTotal={pred.season_expected_total || 0}
                              onAIClick={() => handleAIAnalysis(pred)}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* General Leagues Section */}
            {general.length > 0 && (
              <div>
                <h2 className="text-xl font-bold text-blue-300 mb-4 flex items-center gap-2 px-1">
                  <span>🌍</span>
                  <span>Genel Ligler ({general.length})</span>
                </h2>
                <div className="space-y-3">
                  {general.map((pred) => {
                    const isExpanded = expandedMatch === pred.match_uuid;
                    const time = formatTime(pred.datetime);
                    const date = formatDate(pred.datetime);
                    const isRecommended = isRecommendedLowGoalMatch(pred);
                    const favoriteBadge = getFavoriteBadge(pred);
                    
                    return (
                      <div
                        key={pred.match_uuid}
                        className="bg-gradient-to-br from-[#13111C] to-[#0D0B14] rounded-3xl overflow-hidden border border-[#8B5CF6]/20 hover:border-[#8B5CF6]/40 transition-all duration-300"
                      >
                        {/* Match Row */}
                        <div
                          onClick={() => toggleExpand(pred.match_uuid)}
                          className="p-3 cursor-pointer"
                        >
                          {/* Time + Teams Header */}
                          <div className="flex items-center justify-between">
                            {/* Time */}
                            <div className="flex flex-col items-center justify-center min-w-[48px]">
                              <Clock className="w-3 h-3 text-[#8B5CF6] mb-0.5" strokeWidth={2} />
                              <div className="text-white font-bold text-xs leading-none">{time}</div>
                              <div className="text-gray-500 text-[8px] leading-tight mt-0.5">{date}</div>
                            </div>

                            {/* Team Names Only */}
                            <div className="flex-1 flex items-center justify-center gap-3 mx-3 min-w-0">
                              {/* Home Team */}
                              <span className="text-white text-sm font-semibold text-right truncate max-w-[40%]">
                                {pred.home_team}
                              </span>

                              {/* VS */}
                              <span className="text-gray-500 text-xs font-medium flex-shrink-0">-</span>

                              {/* Away Team */}
                              <span className="text-white text-sm font-semibold text-left truncate max-w-[40%]">
                                {pred.away_team}
                              </span>
                            </div>

                            {/* Arrow */}
                            <div className="w-6 h-6 bg-[#8B5CF6]/10 rounded-full flex items-center justify-center flex-shrink-0">
                              <ChevronRight
                                className={`w-3 h-3 text-[#8B5CF6] transition-transform duration-200 ${
                                  isExpanded ? 'rotate-90' : ''
                                }`}
                                strokeWidth={2.5}
                              />
                            </div>
                          </div>
                          {(isRecommended || favoriteBadge) && (
                            <div className="mt-2 flex flex-wrap justify-end gap-1.5">
                              {favoriteBadge && (
                                <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold tracking-wide ${
                                  favoriteBadge.type === 'draw'
                                    ? 'border-amber-300/30 bg-amber-300/10 text-amber-200'
                                    : 'border-sky-300/30 bg-sky-300/10 text-sky-200'
                                }`}>
                                  {favoriteBadge.label}
                                </span>
                              )}
                              {isRecommended && (
                                <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-bold tracking-wide text-emerald-300">
                                  Önerilen
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Expanded Details */}
                        {isExpanded && (
                          <div className="border-t border-[#8B5CF6]/10 bg-black/20 px-3 py-3 space-y-2.5">
                            <div className="mb-0.5 flex items-center justify-between gap-2">
                              <span className="text-[10px] font-bold uppercase tracking-wide text-violet-200/75">{pred.league}</span>
                              <span className="rounded-full border border-white/[0.07] px-2 py-1 text-[9px] text-slate-400">Maç analizi</span>
                            </div>

                            {/* Gradient Divider */}
                            <div className="w-full h-px bg-gradient-to-r from-transparent via-purple-500/40 to-transparent my-2.5"></div>

                            {/* Stats Display */}
                            <StatsCard 
                              reasons={pred.reasons}
                              homeTeam={pred.home_team}
                              awayTeam={pred.away_team}
                              probability={pred.probability}
                              predictedScores={pred.predicted_scores}
                              homeAttack={pred.home_attack || 0}
                              homeDefense={pred.home_defense || 0}
                              awayAttack={pred.away_attack || 0}
                              awayDefense={pred.away_defense || 0}
                              homeExpectedGoal={pred.home_expected_goal || 0}
                              awayExpectedGoal={pred.away_expected_goal || 0}
                              totalExpectedGoal={pred.total_expected_goal || 0}
                              firstHalfHomeAttack={pred.first_half_home_attack || 0}
                              firstHalfHomeDefense={pred.first_half_home_defense || 0}
                              firstHalfAwayAttack={pred.first_half_away_attack || 0}
                              firstHalfAwayDefense={pred.first_half_away_defense || 0}
                              firstHalfHomeExpected={pred.first_half_home_expected || 0}
                              firstHalfAwayExpected={pred.first_half_away_expected || 0}
                              firstHalfTotalExpected={pred.first_half_total_expected || 0}
                              seasonHomeAttack={pred.season_home_attack || 0}
                              seasonHomeDefense={pred.season_home_defense || 0}
                              seasonAwayAttack={pred.season_away_attack || 0}
                              seasonAwayDefense={pred.season_away_defense || 0}
                              seasonExpectedHome={pred.season_expected_home || 0}
                              seasonExpectedAway={pred.season_expected_away || 0}
                              seasonExpectedTotal={pred.season_expected_total || 0}
                              onAIClick={() => handleAIAnalysis(pred)}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* Empty State */}
      {!loading && !error && predictions.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
          <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-3">
            <Zap className="w-8 h-8 text-gray-600" />
          </div>
          <p className="text-gray-400 text-sm">Henüz yeterli istatistik yok</p>
          <p className="text-gray-600 text-xs mt-1">Lütfen daha sonra tekrar kontrol edin</p>
        </div>
      )}

      {/* AI Modal */}
      <AIModal
        isOpen={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        commentary={currentCommentary}
        homeTeam={currentMatchTeams.home}
        awayTeam={currentMatchTeams.away}
        homeColor="#2563EB"
        awayColor="#9333EA"
        league={currentAnalysis?.league}
        matchTime={currentAnalysis ? formatTime(currentAnalysis.datetime) : undefined}
        probability={currentAnalysis?.probability}
        predictedScores={currentAnalysis?.predicted_scores}
        homeAttack={currentAnalysis?.home_attack}
        homeDefense={currentAnalysis?.home_defense}
        awayAttack={currentAnalysis?.away_attack}
        awayDefense={currentAnalysis?.away_defense}
        firstHalfHomeExpected={currentAnalysis?.first_half_home_expected}
        firstHalfAwayExpected={currentAnalysis?.first_half_away_expected}
        firstHalfTotalExpected={currentAnalysis?.first_half_total_expected}
      />

      {/* Kombinasyon Modal */}
      <KombinasyonModal
        isOpen={isKombinasyonModalOpen}
        onClose={() => setIsKombinasyonModalOpen(false)}
        predictions={predictions}
      />
    </div>
  );
}
