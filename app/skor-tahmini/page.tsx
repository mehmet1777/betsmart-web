'use client';

import { useState, useEffect } from 'react';
import { Zap, ChevronRight, Crown, Clock, Lock } from 'lucide-react';
import StatsCard from './StatsCard';
import AIModal from './AIModal';
import { generateAICommentary } from './aiCommentary';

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
  first_half_home_attack?: number;
  first_half_home_defense?: number;
  first_half_away_attack?: number;
  first_half_away_defense?: number;
  first_half_home_expected?: number;
  first_half_away_expected?: number;
  first_half_total_expected?: number;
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
  
  // Şifre koruması
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [passwordError, setPasswordError] = useState('');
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
    const parts = datetime.split(' ');
    return parts[1]?.substring(0, 5) || datetime;
  };

  const formatDate = (datetime: string) => {
    return 'Bugün';
  };

  // Majör ligler listesi
  const majorLeagues = [
    'Türkiye Süper Lig', 'Türkiye 1. Lig',
    'Almanya Bundesliga', 'Almanya 2. Bundesliga',
    'İspanya LaLiga', 'İspanya LaLiga 2',
    'İtalya Serie A', 'İtalya Serie B',
    'İngiltere Premier Lig', 'İngiltere Championship',
    'Belçika Pro Lig', 'Belçika 1. Lig B',
    'Portekiz Premier Lig', 'Portekiz 2. Lig',
    'Brezilya Serie A', 'Brezilya Serie B',
    'Fransa Ligue 1', 'Fransa Ligue 2',
    'Hollanda Eredivisie', 'Hollanda Eerste Divisie',
    'Norveç Eliteserien', 'Norveç 1. Lig',
    'Meksika Liga MX', 'Meksika Liga de Expansión MX',
    'Arjantin Premier Lig',
    'Rusya Premier Lig'
  ];

  const isMajorLeague = (league: string): boolean => {
    return majorLeagues.includes(league);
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
          {/* Top left purple glow */}
          <div className="absolute -top-32 -left-32 w-96 h-96 bg-purple-600 rounded-full opacity-40 blur-[120px]"></div>
          {/* Bottom right purple glow */}
          <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-purple-600 rounded-full opacity-30 blur-[120px]"></div>
          {/* Curved lines */}
          <div className="absolute top-0 left-0 w-full h-full">
            <div className="absolute top-20 left-0 w-[600px] h-[600px] border border-purple-500/10 rounded-[40%] -translate-x-1/2 -translate-y-1/2"></div>
            <div className="absolute bottom-0 right-0 w-[500px] h-[500px] border border-purple-500/10 rounded-[40%] translate-x-1/3 translate-y-1/3"></div>
          </div>
        </div>

        {/* iOS Status Bar */}
        <div className="relative z-50 pt-3 px-6 flex justify-between items-center text-white text-sm">
          <span className="font-semibold">9:41</span>
          <div className="flex items-center gap-1">
            <div className="flex gap-[2px]">
              <div className="w-[3px] h-[10px] bg-white rounded-sm"></div>
              <div className="w-[3px] h-[13px] bg-white rounded-sm"></div>
              <div className="w-[3px] h-[16px] bg-white rounded-sm"></div>
              <div className="w-[3px] h-[10px] bg-white/50 rounded-sm"></div>
            </div>
            <svg className="w-4 h-4" fill="white" viewBox="0 0 16 16">
              <path d="M11.5 1a3.5 3.5 0 0 1 3.5 3.5v7a3.5 3.5 0 0 1-3.5 3.5h-7A3.5 3.5 0 0 1 1 11.5v-7A3.5 3.5 0 0 1 4.5 1h7zm0 1h-7A2.5 2.5 0 0 0 2 4.5v7A2.5 2.5 0 0 0 4.5 14h7a2.5 2.5 0 0 0 2.5-2.5v-7A2.5 2.5 0 0 0 11.5 2z"/>
              <path d="M4.5 7a.5.5 0 0 1 .5.5v3a.5.5 0 0 1-1 0v-3a.5.5 0 0 1 .5-.5zm7 0a.5.5 0 0 1 .5.5v3a.5.5 0 0 1-1 0v-3a.5.5 0 0 1 .5-.5z"/>
            </svg>
            <div className="w-6 h-3 border-2 border-white rounded-sm relative">
              <div className="absolute right-[-3px] top-1/2 -translate-y-1/2 w-[2px] h-[6px] bg-white rounded-r-sm"></div>
              <div className="absolute inset-[1px] bg-white rounded-[1px]"></div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="relative z-10 flex flex-col items-center justify-center min-h-screen px-6 pb-20">
          {/* Lock Icon */}
          <div className="mb-12 relative">
            <div className="absolute inset-0 bg-purple-600/30 rounded-[32px] blur-2xl scale-110"></div>
            <div className="relative w-28 h-28 bg-gradient-to-br from-purple-600 to-purple-800 rounded-[32px] flex items-center justify-center shadow-2xl shadow-purple-900/50">
              <Lock className="w-14 h-14 text-white" strokeWidth={2.5} />
            </div>
          </div>

          {/* Title */}
          <h1 className="text-5xl font-bold text-center mb-3 tracking-tight">
            <span className="text-white">Skor</span>
            <span className="text-purple-500">Tahmin</span>
          </h1>

          {/* Subtitle */}
          <p className="text-gray-400 text-base mb-12">
            Premium içeriğe giriş yapın
          </p>

          {/* Password Input */}
          <form onSubmit={handlePasswordSubmit} className="w-full max-w-sm space-y-5">
            <div className="relative">
              <div className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <input
                type={passwordInput ? "text" : "password"}
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Şifre girin"
                className="w-full h-14 pl-14 pr-14 bg-white/5 backdrop-blur-xl border border-white/10 rounded-[20px] text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/50 transition-all"
                autoFocus
              />
              <button
                type="button"
                onClick={() => {/* Toggle visibility */}}
                className="absolute right-5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-300 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              </button>
            </div>

            {passwordError && (
              <p className="text-red-400 text-sm text-center">{passwordError}</p>
            )}

            {/* Login Button */}
            <button
              type="submit"
              className="w-full h-16 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 text-white text-lg font-semibold rounded-[20px] shadow-lg shadow-purple-900/50 transition-all flex items-center justify-center gap-2"
            >
              <span>Giriş Yap</span>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </button>

            {/* Divider */}
            <div className="flex items-center gap-4 py-2">
              <div className="flex-1 h-[1px] bg-white/10"></div>
              <span className="text-gray-500 text-sm">veya</span>
              <div className="flex-1 h-[1px] bg-white/10"></div>
            </div>

            {/* Premium Button */}
            <button
              type="button"
              className="w-full h-14 bg-transparent border-2 border-amber-500/60 hover:border-amber-500 text-amber-500 text-base font-semibold rounded-[20px] transition-all flex items-center justify-center gap-2"
            >
              <Crown className="w-5 h-5" fill="currentColor" />
              <span>Premium'a Yükselt</span>
            </button>
          </form>

          {/* Security Badge */}
          <div className="mt-16 flex items-center gap-2 text-sm text-gray-500">
            <svg className="w-5 h-5 text-purple-500" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            <span>Güvenli giriş</span>
            <span className="text-gray-600">•</span>
            <span>Hızlı erişim</span>
          </div>
        </div>

        {/* iOS Home Indicator */}
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-32 h-1 bg-white/30 rounded-full"></div>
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
                        </div>

                        {/* Expanded Details */}
                        {isExpanded && (
                          <div className="border-t border-[#8B5CF6]/10 bg-black/20 px-3 py-3 space-y-2.5">
                            {/* League & Probability */}
                            <div className="flex items-center justify-between gap-2 mb-0.5">
                              <span className="text-purple-300 text-xs font-bold">{pred.league}</span>
                              <div className="px-2.5 py-1 bg-gradient-to-r from-green-500/20 to-emerald-500/20 border border-green-500/40 rounded-lg flex-shrink-0">
                                <span className="text-green-400 text-xs font-bold">%{pred.probability}</span>
                              </div>
                            </div>

                            {/* Gradient Divider */}
                            <div className="w-full h-px bg-gradient-to-r from-transparent via-purple-500/40 to-transparent my-2.5"></div>

                            {/* Stats Display */}
                            <StatsCard 
                              reasons={pred.reasons}
                              homeTeam={pred.home_team}
                              awayTeam={pred.away_team}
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
                            />

                            {/* AI Assistant Button - Premium Style */}
                            <div className="relative pt-2">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleAIAnalysis(pred);
                                }}
                                className="relative w-full bg-gradient-to-r from-purple-600 via-purple-500 to-purple-600 hover:from-purple-500 hover:via-purple-400 hover:to-purple-500 rounded-2xl p-[2px] transition-all group overflow-hidden"
                              >
                                {/* Glow effect */}
                                <div className="absolute inset-0 bg-gradient-to-r from-purple-400/0 via-purple-300/30 to-purple-400/0 blur-xl opacity-50 group-hover:opacity-80 transition-opacity"></div>
                                
                                {/* Inner content */}
                                <div className="relative bg-gradient-to-br from-[#1a0b2e] to-[#0f0820] rounded-2xl px-3 py-2.5 flex items-center justify-between">
                                  {/* Left side - Icon + Title */}
                                  <div className="flex items-center gap-2.5">
                                    {/* AI Robot Icon */}
                                    <div className="relative w-9 h-9 flex-shrink-0">
                                      {/* Glow circle */}
                                      <div className="absolute inset-0 bg-purple-500/40 rounded-full blur-md group-hover:blur-lg transition-all"></div>
                                      {/* Icon container */}
                                      <div className="relative w-9 h-9 bg-gradient-to-br from-purple-500 to-purple-700 rounded-full flex items-center justify-center">
                                        {/* Simple AI robot face */}
                                        <div className="relative">
                                          {/* Eyes */}
                                          <div className="flex gap-1.5 mb-0.5">
                                            <div className="w-1.5 h-1.5 bg-cyan-300 rounded-full animate-pulse"></div>
                                            <div className="w-1.5 h-1.5 bg-cyan-300 rounded-full animate-pulse" style={{animationDelay: '0.2s'}}></div>
                                          </div>
                                          {/* Antenna */}
                                          <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-0.5 h-1.5 bg-purple-300"></div>
                                          <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-1 h-1 bg-cyan-400 rounded-full"></div>
                                        </div>
                                      </div>
                                    </div>
                                    
                                    {/* Text */}
                                    <div className="flex flex-col items-start">
                                      <span className="text-white font-bold text-sm">AI Maç Analizi</span>
                                      <span className="text-purple-300 text-[9px] leading-tight">Performans • Skor Beklentisi</span>
                                    </div>
                                  </div>
                                  
                                  {/* Right side - CTA Button */}
                                  <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-purple-600/30 hover:bg-purple-600/50 rounded-lg transition-colors border border-purple-400/30">
                                    <span className="text-white text-[11px] font-semibold">Analiz Oluştur</span>
                                    <svg className="w-3 h-3 text-white group-hover:translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={3}>
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                                    </svg>
                                  </div>
                                </div>
                              </button>
                            </div>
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
                        </div>

                        {/* Expanded Details */}
                        {isExpanded && (
                          <div className="border-t border-[#8B5CF6]/10 bg-black/20 px-3 py-3 space-y-2.5">
                            {/* League & Probability */}
                            <div className="flex items-center justify-between gap-2 mb-0.5">
                              <span className="text-purple-300 text-xs font-bold">{pred.league}</span>
                              <div className="px-2.5 py-1 bg-gradient-to-r from-green-500/20 to-emerald-500/20 border border-green-500/40 rounded-lg flex-shrink-0">
                                <span className="text-green-400 text-xs font-bold">%{pred.probability}</span>
                              </div>
                            </div>

                            {/* Gradient Divider */}
                            <div className="w-full h-px bg-gradient-to-r from-transparent via-purple-500/40 to-transparent my-2.5"></div>

                            {/* Stats Display */}
                            <StatsCard 
                              reasons={pred.reasons}
                              homeTeam={pred.home_team}
                              awayTeam={pred.away_team}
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
                            />

                            {/* AI Assistant Button - Premium Style */}
                            <div className="relative pt-2">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleAIAnalysis(pred);
                                }}
                                className="relative w-full bg-gradient-to-r from-purple-600 via-purple-500 to-purple-600 hover:from-purple-500 hover:via-purple-400 hover:to-purple-500 rounded-2xl p-[2px] transition-all group overflow-hidden"
                              >
                                {/* Glow effect */}
                                <div className="absolute inset-0 bg-gradient-to-r from-purple-400/0 via-purple-300/30 to-purple-400/0 blur-xl opacity-50 group-hover:opacity-80 transition-opacity"></div>
                                
                                {/* Inner content */}
                                <div className="relative bg-gradient-to-br from-[#1a0b2e] to-[#0f0820] rounded-2xl px-3 py-2.5 flex items-center justify-between">
                                  {/* Left side - Icon + Title */}
                                  <div className="flex items-center gap-2.5">
                                    {/* AI Robot Icon */}
                                    <div className="relative w-9 h-9 flex-shrink-0">
                                      {/* Glow circle */}
                                      <div className="absolute inset-0 bg-purple-500/40 rounded-full blur-md group-hover:blur-lg transition-all"></div>
                                      {/* Icon container */}
                                      <div className="relative w-9 h-9 bg-gradient-to-br from-purple-500 to-purple-700 rounded-full flex items-center justify-center">
                                        {/* Simple AI robot face */}
                                        <div className="relative">
                                          {/* Eyes */}
                                          <div className="flex gap-1.5 mb-0.5">
                                            <div className="w-1.5 h-1.5 bg-cyan-300 rounded-full animate-pulse"></div>
                                            <div className="w-1.5 h-1.5 bg-cyan-300 rounded-full animate-pulse" style={{animationDelay: '0.2s'}}></div>
                                          </div>
                                          {/* Antenna */}
                                          <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-0.5 h-1.5 bg-purple-300"></div>
                                          <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-1 h-1 bg-cyan-400 rounded-full"></div>
                                        </div>
                                      </div>
                                    </div>
                                    
                                    {/* Text */}
                                    <div className="flex flex-col items-start">
                                      <span className="text-white font-bold text-sm">AI Maç Analizi</span>
                                      <span className="text-purple-300 text-[9px] leading-tight">Performans • Skor Beklentisi</span>
                                    </div>
                                  </div>
                                  
                                  {/* Right side - CTA Button */}
                                  <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-purple-600/30 hover:bg-purple-600/50 rounded-lg transition-colors border border-purple-400/30">
                                    <span className="text-white text-[11px] font-semibold">Analiz Oluştur</span>
                                    <svg className="w-3 h-3 text-white group-hover:translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={3}>
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                                    </svg>
                                  </div>
                                </div>
                              </button>
                            </div>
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
      />
    </div>
  );
}
