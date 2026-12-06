'use client';

import { useState, useEffect } from 'react';
import { TrendingUp, Lock, Crown, ChevronRight, Clock } from 'lucide-react';
import { MAJOR_LEAGUES, isMajorLeague } from '@/lib/constants';

interface Match {
  id: string;
  home_team: string;
  away_team: string;
  match_datetime: string;
  league: string;
  season_home_attack: number;
  season_home_defense: number;
  season_away_attack: number;
  season_away_defense: number;
  form_home_attack?: number;
  form_home_defense?: number;
  form_away_attack?: number;
  form_away_defense?: number;
  home_btts: number;
  away_btts: number;
  home_over25: number;
  away_over25: number;
  expected_goals?: number;
  confidence_score?: number;
  analysis_reasons?: any;
  ai_commentary?: string;
  available_modes?: string[]; // 🆕 Hangi modlarda var
}

interface APIResponse {
  success: boolean;
  total: number;
  mode: string;
  matches: Match[];
}

type Mode = 'elmas' | 'altin' | 'gumus';

export default function IkiBucutUst() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [mode, setMode] = useState<Mode>('altin');
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(false);
  const [expandedMatch, setExpandedMatch] = useState<string | null>(null);
  const [totalMatches, setTotalMatches] = useState(0);
  
  // Her mod için ayrı sayaç
  const [modeCounts, setModeCounts] = useState({
    elmas: 0,
    altin: 0,
    gumus: 0
  });
  
  // 🆕 Sıralama state'i (badge'e göre filtre)
  const [sortByBadge, setSortByBadge] = useState<'elmas' | 'altin' | 'gumus' | null>(null);
  
  // 🆕 Ayarlar modal state
  const [showSettings, setShowSettings] = useState(false);
  const [selectedFilterMode, setSelectedFilterMode] = useState<'strict' | 'balanced'>('strict'); // Modal içinde seçim
  
  const CORRECT_PASSWORD = 'Bet17';

  useEffect(() => {
    const savedAuth = sessionStorage.getItem('ikiBucutUstAuth');
    if (savedAuth === CORRECT_PASSWORD) {
      setIsAuthenticated(true);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      fetchAllModeCounts();
      fetchMatches();
    }
  }, [isAuthenticated, mode]);

  // 🆕 İlk yüklemede KATKI moduyla otomatik analiz
  useEffect(() => {
    const hasRunInitialAnalysis = sessionStorage.getItem('over25InitialAnalysisV2');
    
    if (isAuthenticated && !hasRunInitialAnalysis) {
      console.log('🔄 İlk yükleme: KATI (strict) modu ile otomatik analiz yapılıyor...');
      sessionStorage.setItem('over25InitialAnalysisV2', 'true');
      
      setLoading(true);
      
      fetch('/api/over-25-predictions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filterMode: 'strict' })
      })
        .then(res => res.json())
        .then(() => {
          return Promise.all([fetchAllModeCounts(), fetchMatches()]);
        })
        .finally(() => {
          setLoading(false);
        });
    } else if (isAuthenticated) {
      // Zaten analiz yapılmışsa sadece verileri çek
      fetchAllModeCounts();
      fetchMatches();
    }
  }, [isAuthenticated]);

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (passwordInput === CORRECT_PASSWORD) {
      setIsAuthenticated(true);
      sessionStorage.setItem('ikiBucutUstAuth', CORRECT_PASSWORD);
      setPasswordError('');
    } else {
      setPasswordError('Yanlış şifre! Lütfen tekrar deneyin.');
      setPasswordInput('');
    }
  };

  const fetchAllModeCounts = async () => {
    // Her mod için paralel istek at
    const modes: Mode[] = ['elmas', 'altin', 'gumus'];
    const timestamp = Date.now(); // Cache bypass
    const promises = modes.map(m => 
      fetch(`/api/over-25-predictions?mode=${m}&_t=${timestamp}`, { cache: 'no-store' })
        .then(res => res.json())
        .then(data => ({ mode: m, count: data.total || 0 }))
        .catch(() => ({ mode: m, count: 0 }))
    );
    
    const results = await Promise.all(promises);
    const counts = results.reduce((acc, { mode, count }) => {
      acc[mode as Mode] = count;
      return acc;
    }, { elmas: 0, altin: 0, gumus: 0 });
    
    setModeCounts(counts);
  };

  const fetchMatches = async () => {
    setLoading(true);
    try {
      const timestamp = Date.now(); // Cache bypass
      const response = await fetch(`/api/over-25-predictions?mode=${mode}&_t=${timestamp}`, {
        cache: 'no-store'
      });
      const data: APIResponse = await response.json();
      
      if (data.success) {
        setMatches(data.matches || []);
        setTotalMatches(data.total || 0);
      }
    } catch (error) {
      console.error('Veri çekme hatası:', error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilterAndReanalyze = async () => {
    setLoading(true);
    setShowSettings(false);
    
    try {
      // 1. Backend'e Python analizini tetikle
      console.log(`🔄 Yeniden analiz başlatılıyor: filterMode=${selectedFilterMode}`);
      
      const response = await fetch('/api/over-25-predictions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filterMode: selectedFilterMode })
      });
      
      const result = await response.json();
      
      if (result.success) {
        console.log('✅ Analiz tamamlandı, veriler çekiliyor...');
        
        // 2. Mod sayaçlarını ve maçları yenile
        await fetchAllModeCounts();
        await fetchMatches();
      } else {
        console.error('❌ Analiz hatası:', result.error);
        alert('Analiz sırasında bir hata oluştu. Lütfen tekrar deneyin.');
      }
    } catch (error) {
      console.error('❌ İstek hatası:', error);
      alert('Bağlantı hatası. Lütfen tekrar deneyin.');
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (datetime: string) => {
    // Supabase'den gelen format: "2026-12-05T18:15:00+00:00" (UTC)
    if (!datetime) return '00:00';
    
    try {
      // ISO formatı kontrolü
      if (datetime.includes('T')) {
        // Parse UTC datetime
        const utcDate = new Date(datetime);
        
        // Türkiye saatine çevir (+3 saat)
        const turkeyDate = new Date(utcDate.getTime() + (3 * 60 * 60 * 1000));
        
        // HH:MM formatında döndür
        const hours = turkeyDate.getUTCHours().toString().padStart(2, '0');
        const minutes = turkeyDate.getUTCMinutes().toString().padStart(2, '0');
        
        return `${hours}:${minutes}`;
      }
      
      // Space formatı kontrolü (eski format)
      if (datetime.includes(' ')) {
        const parts = datetime.split(' ');
        return parts[1] ? parts[1].substring(0, 5) : '00:00';
      }
      
      return datetime;
    } catch (e) {
      return '00:00';
    }
  };

  const formatDate = (datetime: string) => {
    return 'Bugün';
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

  const getModeInfo = (selectedMode: Mode) => {
    switch (selectedMode) {
      case 'elmas':
        return { 
          name: 'Elmas', 
          emoji: '💎',
          count: modeCounts.elmas,
          desc: 'En güvenilir',
          color: 'from-purple-500 to-blue-600'
        };
      case 'altin':
        return { 
          name: 'Altın',
          emoji: '🥇',
          count: modeCounts.altin,
          desc: 'Önerilen',
          color: 'from-yellow-500 to-amber-600'
        };
      case 'gumus':
        return { 
          name: 'Gümüş',
          emoji: '🥈',
          count: modeCounts.gumus,
          desc: 'Geniş',
          color: 'from-gray-400 to-gray-600'
        };
    }
  };

  const separateMatches = () => {
    const major: Match[] = [];
    const general: Match[] = [];
    
    matches.forEach(match => {
      if (isMajorLeague(match.league)) {
        major.push(match);
      } else {
        general.push(match);
      }
    });
    
    // 🆕 Badge'e göre sıralama (EXCLUSIVE)
    const sortByBadgeFilter = (list: Match[]) => {
      if (!sortByBadge) return list;
      
      return [...list].sort((a, b) => {
        const aModes = a.available_modes || [];
        const bModes = b.available_modes || [];
        
        // Exclusive: Sadece bu badge'de OLUP diğerlerinde OLMAYAN
        let aIsExclusive = false;
        let bIsExclusive = false;
        
        if (sortByBadge === 'elmas') {
          // Elmas'ta var, ama Altın/Gümüş'te yok mu?
          aIsExclusive = aModes.includes('elmas') && !aModes.includes('altin') && !aModes.includes('gumus');
          bIsExclusive = bModes.includes('elmas') && !bModes.includes('altin') && !bModes.includes('gumus');
        } else if (sortByBadge === 'altin') {
          // Altın'da var, ama Elmas/Gümüş'te yok mu?
          aIsExclusive = aModes.includes('altin') && !aModes.includes('elmas') && !aModes.includes('gumus');
          bIsExclusive = bModes.includes('altin') && !bModes.includes('elmas') && !bModes.includes('gumus');
        } else if (sortByBadge === 'gumus') {
          // Gümüş'te var, ama Elmas/Altın'da yok mu?
          aIsExclusive = aModes.includes('gumus') && !aModes.includes('elmas') && !aModes.includes('altin');
          bIsExclusive = bModes.includes('gumus') && !bModes.includes('elmas') && !bModes.includes('altin');
        }
        
        // Exclusive olanlar üstte
        if (aIsExclusive && !bIsExclusive) return -1;
        if (!aIsExclusive && bIsExclusive) return 1;
        return 0;
      });
    };
    
    return { 
      major: sortByBadgeFilter(major), 
      general: sortByBadgeFilter(general) 
    };
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-black relative overflow-hidden">
        {/* Background Gradient & Glows */}
        <div className="absolute inset-0">
          <div className="absolute -top-32 -left-32 w-96 h-96 bg-orange-600 rounded-full opacity-40 blur-[120px]"></div>
          <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-orange-600 rounded-full opacity-30 blur-[120px]"></div>
          <div className="absolute top-0 left-0 w-full h-full">
            <div className="absolute top-20 left-0 w-[600px] h-[600px] border border-orange-500/10 rounded-[40%] -translate-x-1/2 -translate-y-1/2"></div>
            <div className="absolute bottom-0 right-0 w-[500px] h-[500px] border border-orange-500/10 rounded-[40%] translate-x-1/3 translate-y-1/3"></div>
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
            <div className="absolute inset-0 bg-orange-600/30 rounded-[32px] blur-2xl scale-110"></div>
            <div className="relative w-28 h-28 bg-gradient-to-br from-orange-600 to-orange-800 rounded-[32px] flex items-center justify-center shadow-2xl shadow-orange-900/50">
              <Lock className="w-14 h-14 text-white" strokeWidth={2.5} />
            </div>
          </div>

          {/* Title */}
          <h1 className="text-5xl font-bold text-center mb-3 tracking-tight">
            <span className="text-white">2.5 </span>
            <span className="text-orange-500">Üst</span>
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
                className="w-full h-14 pl-14 pr-14 bg-white/5 backdrop-blur-xl border border-white/10 rounded-[20px] text-white placeholder-gray-500 focus:outline-none focus:border-orange-500/50 transition-all"
                autoFocus
              />
            </div>

            {passwordError && (
              <p className="text-red-400 text-sm text-center">{passwordError}</p>
            )}

            {/* Login Button */}
            <button
              type="submit"
              className="w-full h-16 bg-gradient-to-r from-orange-600 to-orange-700 hover:from-orange-500 hover:to-orange-600 text-white text-lg font-semibold rounded-[20px] shadow-lg shadow-orange-900/50 transition-all flex items-center justify-center gap-2"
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
            <svg className="w-5 h-5 text-orange-500" fill="currentColor" viewBox="0 0 20 20">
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

  const currentMode = getModeInfo(mode);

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

            <div className="w-12 h-12 bg-gradient-to-br from-[#F59E0B] to-[#D97706] rounded-2xl flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-white" fill="white" strokeWidth={2} />
            </div>
            <h1 className="text-2xl font-bold">
              <span className="text-white">2.5 </span>
              <span className="text-[#F59E0B]">Üst</span>
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {/* Ayarlar Butonu */}
            <button 
              onClick={() => setShowSettings(true)}
              className="w-10 h-10 bg-white/5 hover:bg-white/10 rounded-xl flex items-center justify-center transition-colors border border-white/10"
              title="Filtre Ayarları"
            >
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>

            {/* PRO Badge */}
            <button className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-amber-500/10 to-amber-600/10 border border-amber-500/30 rounded-full">
              <Crown className="w-3 h-3 text-amber-400" fill="currentColor" />
              <span className="text-xs text-amber-400 font-semibold">PRO</span>
            </button>
          </div>
        </div>

        {/* Hero Card - CSS Based Design */}
        <div className="relative bg-gradient-to-br from-[#0f1621] via-[#1a2332] to-[#0f1621] rounded-[20px] p-3.5 md:p-6 border-2 border-purple-500/20 overflow-hidden mb-6">
          {/* Background effects */}
          <div className="absolute inset-0 bg-gradient-to-br from-blue-900/5 via-transparent to-purple-900/5"></div>
          <div className="absolute -left-20 -top-20 w-64 h-64 bg-orange-500/10 rounded-full blur-3xl"></div>
          <div className="absolute -right-20 -bottom-20 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl"></div>
          
          <div className="relative z-10">
            {/* Header with Icon */}
            <div className="flex items-center gap-2.5 mb-4">
              <div className="relative flex-shrink-0">
                <div className="absolute inset-0 bg-gradient-to-br from-orange-500 to-red-600 rounded-[14px] blur-lg opacity-50"></div>
                <div className="relative w-11 h-11 md:w-14 md:h-14 bg-gradient-to-br from-orange-500 to-red-600 rounded-[14px] flex items-center justify-center shadow-2xl">
                  <svg className="w-5 h-5 md:w-7 md:h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                  </svg>
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-base md:text-xl font-bold text-white mb-0.5 leading-tight">Tahmin Modu Seçin</h2>
                <p className="text-[11px] md:text-xs text-gray-400 leading-tight">Analiz derinliğini ve kullanılacak maç sayısını belirleyin.</p>
              </div>
            </div>

            {/* Mode Cards */}
            <div className="grid grid-cols-3 gap-2 md:gap-4 mb-3.5">
              {(['elmas', 'altin', 'gumus'] as Mode[]).map((m) => {
                const info = getModeInfo(m);
                const isActive = mode === m;
                
                // Renk tanımlamaları
                const styles = {
                  elmas: {
                    gradient: 'from-cyan-500/10 via-blue-600/10 to-blue-800/15',
                    border: isActive ? 'border-cyan-400/80' : 'border-cyan-700/40',
                    glow: isActive ? 'shadow-[0_0_25px_rgba(34,211,238,0.35)]' : '',
                    icon: '💎',
                    iconBg: 'from-cyan-400 to-blue-500',
                    badgeBg: 'from-cyan-600/30 to-blue-700/30',
                    badgeBorder: 'border-cyan-500/50',
                    badgeText: 'text-cyan-200',
                    circleStroke: 'stroke-cyan-400/30'
                  },
                  altin: {
                    gradient: 'from-amber-500/10 via-yellow-600/10 to-orange-800/15',
                    border: isActive ? 'border-amber-400/80' : 'border-amber-700/40',
                    glow: isActive ? 'shadow-[0_0_35px_rgba(251,191,36,0.5)]' : '',
                    icon: '🥇',
                    iconBg: 'from-amber-400 to-yellow-500',
                    badgeBg: 'from-amber-600/30 to-yellow-700/30',
                    badgeBorder: 'border-amber-500/50',
                    badgeText: 'text-amber-200',
                    circleStroke: 'stroke-amber-400/30'
                  },
                  gumus: {
                    gradient: 'from-slate-500/10 via-gray-600/10 to-slate-800/15',
                    border: isActive ? 'border-slate-400/80' : 'border-slate-700/40',
                    glow: isActive ? 'shadow-[0_0_25px_rgba(148,163,184,0.35)]' : '',
                    icon: '🥈',
                    iconBg: 'from-slate-400 to-gray-500',
                    badgeBg: 'from-slate-600/30 to-gray-700/30',
                    badgeBorder: 'border-slate-500/50',
                    badgeText: 'text-slate-200',
                    circleStroke: 'stroke-slate-400/30'
                  }
                };
                
                const style = styles[m];
                
                return (
                  <button
                    key={m}
                    onClick={() => setMode(m)}
                    className={`relative bg-gradient-to-br ${style.gradient} backdrop-blur-sm rounded-[18px] border-2 ${style.border} ${style.glow} transition-all duration-500 p-2.5 md:p-4 group overflow-hidden ${
                      isActive ? 'scale-105' : 'hover:scale-102 hover:border-opacity-60'
                    }`}
                  >
                    {/* Decorative circle top right */}
                    <svg className="absolute top-1.5 right-1.5 w-5 h-5 md:w-7 md:h-7 opacity-40" viewBox="0 0 32 32">
                      <circle cx="16" cy="16" r="14" fill="none" className={style.circleStroke} strokeWidth="2" />
                    </svg>
                    
                    {/* Active Checkmark */}
                    {isActive && (
                      <div className="absolute top-1.5 right-1.5 w-5 h-5 md:w-7 md:h-7 bg-gradient-to-br from-yellow-400 to-amber-500 rounded-full flex items-center justify-center shadow-lg shadow-yellow-500/60 border-2 border-[#0f1621] z-10">
                        <svg className="w-3 h-3 md:w-4 md:h-4 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={3.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                    )}
                    
                    {/* Icon with glow */}
                    <div className="relative mx-auto mb-1.5 md:mb-3 w-12 h-12 md:w-20 md:h-20 flex items-center justify-center">
                      <div className={`absolute inset-0 bg-gradient-to-br ${style.iconBg} rounded-xl md:rounded-2xl blur-lg opacity-40`}></div>
                      <div className="relative text-3xl md:text-5xl filter drop-shadow-2xl">
                        {style.icon}
                      </div>
                    </div>
                    
                    {/* Title */}
                    <h3 className={`text-sm md:text-xl font-bold mb-1.5 md:mb-2 transition-all leading-tight ${isActive ? 'text-white' : 'text-gray-300'}`}>
                      {info.name}
                    </h3>
                    
                    {/* Match Count Badge */}
                    <div className={`inline-flex items-center justify-center px-2.5 py-1 md:px-4 md:py-2 rounded-full border-2 bg-gradient-to-r ${style.badgeBg} ${style.badgeBorder} backdrop-blur-sm`}>
                      <span className={`text-[11px] md:text-sm font-bold ${style.badgeText} whitespace-nowrap leading-none`}>
                        ~ {info.count} Maç
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Info Banner */}
            <div className="relative bg-gradient-to-r from-slate-800/40 to-slate-900/40 backdrop-blur-sm border-2 border-amber-500/30 rounded-[16px] p-2.5 md:p-3.5 overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-r from-amber-500/5 to-transparent"></div>
              <div className="relative flex items-center gap-2.5">
                <div className="relative flex-shrink-0">
                  <div className="absolute inset-0 bg-gradient-to-br from-amber-500 to-yellow-600 rounded-full blur-md opacity-50"></div>
                  <div className="relative w-8 h-8 md:w-10 md:h-10 bg-gradient-to-br from-amber-500 to-yellow-600 rounded-full flex items-center justify-center border-2 border-amber-400/50">
                    <svg className="w-4 h-4 md:w-5 md:h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                    </svg>
                  </div>
                </div>
                <p className="text-[11px] md:text-sm text-gray-300 leading-relaxed">
                  <span className="font-bold text-amber-400">Otomatik Güncelleme:</span> Sistem her 20 dakikada bir otomatik çalışarak yeni tahminler ekliyor.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex justify-center items-center py-20">
          <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-[#F59E0B]"></div>
        </div>
      )}

      {/* Match List */}
      {!loading && matches.length > 0 && (() => {
        const { major, general } = separateMatches();
        
        return (
          <div className="px-5 pb-20">
            {/* Major Leagues Section */}
            {major.length > 0 && (
              <div className="mb-8">
                <div className="flex items-center justify-between mb-4 px-1">
                  <h2 className="text-xl font-bold text-orange-300 flex items-center gap-2">
                    <span>⭐</span>
                    <span>Majör Ligler ({major.length})</span>
                  </h2>
                  
                  {/* 🆕 Sıralama Butonları */}
                  <div className="flex gap-1">
                    <button
                      onClick={() => setSortByBadge(sortByBadge === 'elmas' ? null : 'elmas')}
                      className={`px-2 py-1 rounded-lg text-xs font-semibold transition-all ${
                        sortByBadge === 'elmas'
                          ? 'bg-cyan-500/30 text-cyan-300 border border-cyan-400/50'
                          : 'bg-white/5 text-gray-400 border border-white/10 hover:bg-white/10'
                      }`}
                      title="Sadece Elmas olanları üstte göster"
                    >
                      💎
                    </button>
                    <button
                      onClick={() => setSortByBadge(sortByBadge === 'altin' ? null : 'altin')}
                      className={`px-2 py-1 rounded-lg text-xs font-semibold transition-all ${
                        sortByBadge === 'altin'
                          ? 'bg-amber-500/30 text-amber-300 border border-amber-400/50'
                          : 'bg-white/5 text-gray-400 border border-white/10 hover:bg-white/10'
                      }`}
                      title="Sadece Altın olanları üstte göster"
                    >
                      🥇
                    </button>
                    <button
                      onClick={() => setSortByBadge(sortByBadge === 'gumus' ? null : 'gumus')}
                      className={`px-2 py-1 rounded-lg text-xs font-semibold transition-all ${
                        sortByBadge === 'gumus'
                          ? 'bg-gray-500/30 text-gray-300 border border-gray-400/50'
                          : 'bg-white/5 text-gray-400 border border-white/10 hover:bg-white/10'
                      }`}
                      title="Sadece Gümüş olanları üstte göster"
                    >
                      🥈
                    </button>
                  </div>
                </div>
                <div className="space-y-3">
                  {major.map((match) => {
                    const isExpanded = expandedMatch === match.id;
                    const time = formatTime(match.match_datetime);
                    const date = formatDate(match.match_datetime);
                    
                    // 🆕 Mode badge'lerini hazırla
                    const availableModes = match.available_modes || [mode];
                    const hasElmas = availableModes.includes('elmas');
                    const hasAltin = availableModes.includes('altin');
                    const hasGumus = availableModes.includes('gumus');
                    
                    return (
                      <div
                        key={match.id}
                        className="bg-gradient-to-br from-[#13111C] to-[#0D0B14] rounded-3xl overflow-hidden border border-[#F59E0B]/20 hover:border-[#F59E0B]/40 transition-all duration-300 relative"
                      >
                        {/* Match Row */}
                        <div
                          onClick={() => toggleExpand(match.id)}
                          className="p-3 cursor-pointer flex items-center gap-2"
                        >
                          {/* 🆕 Sol Kenar Badge'ler */}
                          <div className="flex flex-col gap-0.5 flex-shrink-0">
                            {hasElmas && (
                              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-cyan-500/30 to-cyan-600/20 border border-cyan-400/60 flex items-center justify-center shadow-lg shadow-cyan-500/20" title="Elmas modunda">
                                <span className="text-xs">💎</span>
                              </div>
                            )}
                            {hasAltin && (
                              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-amber-500/30 to-amber-600/20 border border-amber-400/60 flex items-center justify-center shadow-lg shadow-amber-500/20" title="Altın modunda">
                                <span className="text-xs">🥇</span>
                              </div>
                            )}
                            {hasGumus && (
                              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-gray-500/30 to-gray-600/20 border border-gray-400/60 flex items-center justify-center shadow-lg shadow-gray-500/20" title="Gümüş modunda">
                                <span className="text-xs">🥈</span>
                              </div>
                            )}
                          </div>
                          
                          <div className="flex items-center justify-between flex-1 min-w-0">
                            <div className="flex flex-col items-center justify-center min-w-[48px]">
                              <Clock className="w-3 h-3 text-[#F59E0B] mb-0.5" strokeWidth={2} />
                              <div className="text-white font-bold text-xs leading-none">{time}</div>
                              <div className="text-gray-500 text-[8px] leading-tight mt-0.5">{date}</div>
                            </div>

                            <div className="flex-1 flex flex-col items-center justify-center mx-3 min-w-0">
                              {/* Takım İsimleri */}
                              <div className="flex items-center justify-center gap-3 w-full min-w-0">
                                <span className={`text-white font-semibold text-right truncate max-w-[40%] ${getTeamNameSize(match.home_team)}`}>
                                  {match.home_team}
                                </span>
                                <span className="text-gray-500 text-xs font-medium flex-shrink-0">-</span>
                                <span className={`text-white font-semibold text-left truncate max-w-[40%] ${getTeamNameSize(match.away_team)}`}>
                                  {match.away_team}
                                </span>
                              </div>
                              {/* Lig Bilgisi */}
                              <div className="text-gray-400 text-[10px] mt-1 truncate max-w-full text-center">
                                {match.league}
                              </div>
                            </div>

                            <div className="w-6 h-6 bg-[#F59E0B]/10 rounded-full flex items-center justify-center flex-shrink-0">
                              <ChevronRight
                                className={`w-3 h-3 text-[#F59E0B] transition-transform duration-200 ${
                                  isExpanded ? 'rotate-90' : ''
                                }`}
                                strokeWidth={2.5}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Expanded Details */}
                        {isExpanded && (
                          <div className="border-t border-[#F59E0B]/10 bg-black/20 px-3 py-4 space-y-3">
                            {/* Section 1: Sezon Ortalamaları */}
                            <div className="bg-gradient-to-br from-purple-900/40 to-purple-800/20 rounded-2xl p-4 border border-purple-500/30">
                              <div className="flex items-center gap-2 mb-3">
                                <svg className="w-4 h-4 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                                </svg>
                                <span className="text-white font-bold text-sm">Sezon Ortalamaları</span>
                                <span className="text-purple-400 text-xs">(Maç Başına)</span>
                              </div>
                              
                              <div className="grid grid-cols-2 gap-4">
                                {/* Home Team */}
                                <div className="space-y-2">
                                  <div className="flex items-center gap-2">
                                    <div className="w-7 h-7 bg-blue-500/20 rounded-lg flex items-center justify-center">
                                      <svg className="w-4 h-4 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                                        <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
                                      </svg>
                                    </div>
                                    <span className="text-white font-semibold text-xs">{match.home_team}</span>
                                  </div>
                                  <div className="space-y-1.5">
                                    <div className="flex items-center justify-between bg-black/30 rounded-lg px-2.5 py-1.5">
                                      <div className="flex items-center gap-1.5">
                                        <div className="w-5 h-5 bg-green-500/20 rounded-md flex items-center justify-center">
                                          <svg className="w-3 h-3 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-8.707l-3-3a1 1 0 00-1.414 1.414L10.586 9H7a1 1 0 100 2h3.586l-1.293 1.293a1 1 0 101.414 1.414l3-3a1 1 0 000-1.414z" clipRule="evenodd" />
                                          </svg>
                                        </div>
                                        <span className="text-gray-400 text-xs">Attığı Gol:</span>
                                      </div>
                                      <span className="text-green-400 font-bold text-sm">{match.season_home_attack.toFixed(2)}</span>
                                    </div>
                                    <div className="flex items-center justify-between bg-black/30 rounded-lg px-2.5 py-1.5">
                                      <div className="flex items-center gap-1.5">
                                        <div className="w-5 h-5 bg-red-500/20 rounded-md flex items-center justify-center">
                                          <svg className="w-3 h-3 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                                            <path fillRule="evenodd" d="M3 6a3 3 0 013-3h10a1 1 0 01.8 1.6L14.25 8l2.55 3.4A1 1 0 0116 13H6a1 1 0 00-1 1v3a1 1 0 11-2 0V6z" clipRule="evenodd" />
                                          </svg>
                                        </div>
                                        <span className="text-gray-400 text-xs">Yediği Gol:</span>
                                      </div>
                                      <span className="text-red-400 font-bold text-sm">{match.season_home_defense.toFixed(2)}</span>
                                    </div>
                                  </div>
                                </div>

                                {/* Away Team */}
                                <div className="space-y-2">
                                  <div className="flex items-center gap-2">
                                    <div className="w-7 h-7 bg-cyan-500/20 rounded-lg flex items-center justify-center">
                                      <svg className="w-4 h-4 text-cyan-400" fill="currentColor" viewBox="0 0 20 20">
                                        <path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" />
                                      </svg>
                                    </div>
                                    <span className="text-white font-semibold text-xs">{match.away_team}</span>
                                  </div>
                                  <div className="space-y-1.5">
                                    <div className="flex items-center justify-between bg-black/30 rounded-lg px-2.5 py-1.5">
                                      <div className="flex items-center gap-1.5">
                                        <div className="w-5 h-5 bg-green-500/20 rounded-md flex items-center justify-center">
                                          <svg className="w-3 h-3 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-8.707l-3-3a1 1 0 00-1.414 1.414L10.586 9H7a1 1 0 100 2h3.586l-1.293 1.293a1 1 0 101.414 1.414l3-3a1 1 0 000-1.414z" clipRule="evenodd" />
                                          </svg>
                                        </div>
                                        <span className="text-gray-400 text-xs">Attığı Gol:</span>
                                      </div>
                                      <span className="text-green-400 font-bold text-sm">{match.season_away_attack.toFixed(2)}</span>
                                    </div>
                                    <div className="flex items-center justify-between bg-black/30 rounded-lg px-2.5 py-1.5">
                                      <div className="flex items-center gap-1.5">
                                        <div className="w-5 h-5 bg-red-500/20 rounded-md flex items-center justify-center">
                                          <svg className="w-3 h-3 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                                            <path fillRule="evenodd" d="M3 6a3 3 0 013-3h10a1 1 0 01.8 1.6L14.25 8l2.55 3.4A1 1 0 0116 13H6a1 1 0 00-1 1v3a1 1 0 11-2 0V6z" clipRule="evenodd" />
                                          </svg>
                                        </div>
                                        <span className="text-gray-400 text-xs">Yediği Gol:</span>
                                      </div>
                                      <span className="text-red-400 font-bold text-sm">{match.season_away_defense.toFixed(2)}</span>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Section 2: 2.5 Üst & KG */}
                            <div className="bg-gradient-to-br from-purple-900/40 to-purple-800/20 rounded-2xl p-3 border border-purple-500/30">
                              <div className="flex items-center gap-2 mb-2.5">
                                <svg className="w-4 h-4 text-purple-400" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                </svg>
                                <span className="text-white font-bold text-sm">2.5 Üst & Karşılıklı Gol (KG)</span>
                              </div>
                              
                              <div className="space-y-2.5">
                                {/* Home Team Stats */}
                                <div>
                                  <div className="flex items-center gap-1.5 mb-1.5">
                                    <div className="w-5 h-5 bg-blue-500/20 rounded-lg flex items-center justify-center">
                                      <svg className="w-3 h-3 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                                        <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
                                      </svg>
                                    </div>
                                    <span className="text-gray-300 font-semibold text-xs">Ev Sahibi</span>
                                  </div>
                                  <div className="flex gap-2">
                                    <div className="flex-1 bg-green-500/10 border-2 border-green-500/40 rounded-xl px-2 py-1.5 flex items-center justify-center gap-1.5">
                                      <span className="text-gray-400 text-xs">2.5 Üst:</span>
                                      <span className="text-green-400 font-bold text-sm">{match.home_over25.toFixed(1)}</span>
                                    </div>
                                    <div className="flex-1 bg-blue-500/10 border-2 border-blue-500/40 rounded-xl px-2 py-1.5 flex items-center justify-center gap-1.5">
                                      <span className="text-gray-400 text-xs">KG Var:</span>
                                      <span className="text-blue-400 font-bold text-sm">{match.home_btts.toFixed(1)}</span>
                                    </div>
                                  </div>
                                </div>

                                {/* Away Team Stats */}
                                <div>
                                  <div className="flex items-center gap-1.5 mb-1.5">
                                    <div className="w-5 h-5 bg-cyan-500/20 rounded-lg flex items-center justify-center">
                                      <svg className="w-3 h-3 text-cyan-400" fill="currentColor" viewBox="0 0 20 20">
                                        <path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" />
                                      </svg>
                                    </div>
                                    <span className="text-gray-300 font-semibold text-xs">Deplasman</span>
                                  </div>
                                  <div className="flex gap-2">
                                    <div className="flex-1 bg-green-500/10 border-2 border-green-500/40 rounded-xl px-2 py-1.5 flex items-center justify-center gap-1.5">
                                      <span className="text-gray-400 text-xs">2.5 Üst:</span>
                                      <span className="text-green-400 font-bold text-sm">{match.away_over25.toFixed(1)}</span>
                                    </div>
                                    <div className="flex-1 bg-blue-500/10 border-2 border-blue-500/40 rounded-xl px-2 py-1.5 flex items-center justify-center gap-1.5">
                                      <span className="text-gray-400 text-xs">KG Var:</span>
                                      <span className="text-blue-400 font-bold text-sm">{match.away_btts.toFixed(1)}</span>
                                    </div>
                                  </div>
                                </div>
                              </div>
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
                <div className="flex items-center justify-between mb-4 px-1">
                  <h2 className="text-xl font-bold text-blue-300 flex items-center gap-2">
                    <span>🌍</span>
                    <span>Genel Ligler ({general.length})</span>
                  </h2>
                  
                  {/* 🆕 Sıralama Butonları */}
                  <div className="flex gap-1">
                    <button
                      onClick={() => setSortByBadge(sortByBadge === 'elmas' ? null : 'elmas')}
                      className={`px-2 py-1 rounded-lg text-xs font-semibold transition-all ${
                        sortByBadge === 'elmas'
                          ? 'bg-cyan-500/30 text-cyan-300 border border-cyan-400/50'
                          : 'bg-white/5 text-gray-400 border border-white/10 hover:bg-white/10'
                      }`}
                      title="Sadece Elmas olanları üstte göster"
                    >
                      💎
                    </button>
                    <button
                      onClick={() => setSortByBadge(sortByBadge === 'altin' ? null : 'altin')}
                      className={`px-2 py-1 rounded-lg text-xs font-semibold transition-all ${
                        sortByBadge === 'altin'
                          ? 'bg-amber-500/30 text-amber-300 border border-amber-400/50'
                          : 'bg-white/5 text-gray-400 border border-white/10 hover:bg-white/10'
                      }`}
                      title="Sadece Altın olanları üstte göster"
                    >
                      🥇
                    </button>
                    <button
                      onClick={() => setSortByBadge(sortByBadge === 'gumus' ? null : 'gumus')}
                      className={`px-2 py-1 rounded-lg text-xs font-semibold transition-all ${
                        sortByBadge === 'gumus'
                          ? 'bg-gray-500/30 text-gray-300 border border-gray-400/50'
                          : 'bg-white/5 text-gray-400 border border-white/10 hover:bg-white/10'
                      }`}
                      title="Sadece Gümüş olanları üstte göster"
                    >
                      🥈
                    </button>
                  </div>
                </div>
                <div className="space-y-3">
                  {general.map((match) => {
                    const isExpanded = expandedMatch === match.id;
                    const time = formatTime(match.match_datetime);
                    const date = formatDate(match.match_datetime);
                    
                    // 🆕 Mode badge'lerini hazırla
                    const availableModes = match.available_modes || [mode];
                    const hasElmas = availableModes.includes('elmas');
                    const hasAltin = availableModes.includes('altin');
                    const hasGumus = availableModes.includes('gumus');
                    
                    return (
                      <div
                        key={match.id}
                        className="bg-gradient-to-br from-[#13111C] to-[#0D0B14] rounded-3xl overflow-hidden border border-blue-500/20 hover:border-blue-500/40 transition-all duration-300 relative"
                      >
                        <div
                          onClick={() => toggleExpand(match.id)}
                          className="p-3 cursor-pointer flex items-center gap-2"
                        >
                          {/* 🆕 Sol Kenar Badge'ler */}
                          <div className="flex flex-col gap-0.5 flex-shrink-0">
                            {hasElmas && (
                              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-cyan-500/30 to-cyan-600/20 border border-cyan-400/60 flex items-center justify-center shadow-lg shadow-cyan-500/20" title="Elmas modunda">
                                <span className="text-xs">💎</span>
                              </div>
                            )}
                            {hasAltin && (
                              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-amber-500/30 to-amber-600/20 border border-amber-400/60 flex items-center justify-center shadow-lg shadow-amber-500/20" title="Altın modunda">
                                <span className="text-xs">🥇</span>
                              </div>
                            )}
                            {hasGumus && (
                              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-gray-500/30 to-gray-600/20 border border-gray-400/60 flex items-center justify-center shadow-lg shadow-gray-500/20" title="Gümüş modunda">
                                <span className="text-xs">🥈</span>
                              </div>
                            )}
                          </div>
                          
                          <div className="flex items-center justify-between flex-1 min-w-0">
                            <div className="flex flex-col items-center justify-center min-w-[48px]">
                              <Clock className="w-3 h-3 text-blue-500 mb-0.5" strokeWidth={2} />
                              <div className="text-white font-bold text-xs leading-none">{time}</div>
                              <div className="text-gray-500 text-[8px] leading-tight mt-0.5">{date}</div>
                            </div>

                            <div className="flex-1 flex flex-col items-center justify-center mx-3 min-w-0">
                              {/* Takım İsimleri */}
                              <div className="flex items-center justify-center gap-3 w-full min-w-0">
                                <span className={`text-white font-semibold text-right truncate max-w-[40%] ${getTeamNameSize(match.home_team)}`}>
                                  {match.home_team}
                                </span>
                                <span className="text-gray-500 text-xs font-medium flex-shrink-0">-</span>
                                <span className={`text-white font-semibold text-left truncate max-w-[40%] ${getTeamNameSize(match.away_team)}`}>
                                  {match.away_team}
                                </span>
                              </div>
                              {/* Lig Bilgisi */}
                              <div className="text-gray-400 text-[10px] mt-1 truncate max-w-full text-center">
                                {match.league}
                              </div>
                            </div>

                            <div className="w-6 h-6 bg-blue-500/10 rounded-full flex items-center justify-center flex-shrink-0">
                              <ChevronRight
                                className={`w-3 h-3 text-blue-500 transition-transform duration-200 ${
                                  isExpanded ? 'rotate-90' : ''
                                }`}
                                strokeWidth={2.5}
                              />
                            </div>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="border-t border-blue-500/10 bg-black/20 px-3 py-4 space-y-3">
                            {/* Section 1: Sezon Ortalamaları */}
                            <div className="bg-gradient-to-br from-purple-900/40 to-purple-800/20 rounded-2xl p-4 border border-purple-500/30">
                              <div className="flex items-center gap-2 mb-3">
                                <svg className="w-4 h-4 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                                </svg>
                                <span className="text-white font-bold text-sm">Sezon Ortalamaları</span>
                                <span className="text-purple-400 text-xs">(Maç Başına)</span>
                              </div>
                              
                              <div className="grid grid-cols-2 gap-4">
                                {/* Home Team */}
                                <div className="space-y-2">
                                  <div className="flex items-center gap-2">
                                    <div className="w-7 h-7 bg-blue-500/20 rounded-lg flex items-center justify-center">
                                      <svg className="w-4 h-4 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                                        <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
                                      </svg>
                                    </div>
                                    <span className="text-white font-semibold text-xs">{match.home_team}</span>
                                  </div>
                                  <div className="space-y-1.5">
                                    <div className="flex items-center justify-between bg-black/30 rounded-lg px-2.5 py-1.5">
                                      <div className="flex items-center gap-1.5">
                                        <div className="w-5 h-5 bg-green-500/20 rounded-md flex items-center justify-center">
                                          <svg className="w-3 h-3 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-8.707l-3-3a1 1 0 00-1.414 1.414L10.586 9H7a1 1 0 100 2h3.586l-1.293 1.293a1 1 0 101.414 1.414l3-3a1 1 0 000-1.414z" clipRule="evenodd" />
                                          </svg>
                                        </div>
                                        <span className="text-gray-400 text-xs">Attığı Gol:</span>
                                      </div>
                                      <span className="text-green-400 font-bold text-sm">{match.season_home_attack.toFixed(2)}</span>
                                    </div>
                                    <div className="flex items-center justify-between bg-black/30 rounded-lg px-2.5 py-1.5">
                                      <div className="flex items-center gap-1.5">
                                        <div className="w-5 h-5 bg-red-500/20 rounded-md flex items-center justify-center">
                                          <svg className="w-3 h-3 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                                            <path fillRule="evenodd" d="M3 6a3 3 0 013-3h10a1 1 0 01.8 1.6L14.25 8l2.55 3.4A1 1 0 0116 13H6a1 1 0 00-1 1v3a1 1 0 11-2 0V6z" clipRule="evenodd" />
                                          </svg>
                                        </div>
                                        <span className="text-gray-400 text-xs">Yediği Gol:</span>
                                      </div>
                                      <span className="text-red-400 font-bold text-sm">{match.season_home_defense.toFixed(2)}</span>
                                    </div>
                                  </div>
                                </div>

                                {/* Away Team */}
                                <div className="space-y-2">
                                  <div className="flex items-center gap-2">
                                    <div className="w-7 h-7 bg-cyan-500/20 rounded-lg flex items-center justify-center">
                                      <svg className="w-4 h-4 text-cyan-400" fill="currentColor" viewBox="0 0 20 20">
                                        <path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" />
                                      </svg>
                                    </div>
                                    <span className="text-white font-semibold text-xs">{match.away_team}</span>
                                  </div>
                                  <div className="space-y-1.5">
                                    <div className="flex items-center justify-between bg-black/30 rounded-lg px-2.5 py-1.5">
                                      <div className="flex items-center gap-1.5">
                                        <div className="w-5 h-5 bg-green-500/20 rounded-md flex items-center justify-center">
                                          <svg className="w-3 h-3 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-8.707l-3-3a1 1 0 00-1.414 1.414L10.586 9H7a1 1 0 100 2h3.586l-1.293 1.293a1 1 0 101.414 1.414l3-3a1 1 0 000-1.414z" clipRule="evenodd" />
                                          </svg>
                                        </div>
                                        <span className="text-gray-400 text-xs">Attığı Gol:</span>
                                      </div>
                                      <span className="text-green-400 font-bold text-sm">{match.season_away_attack.toFixed(2)}</span>
                                    </div>
                                    <div className="flex items-center justify-between bg-black/30 rounded-lg px-2.5 py-1.5">
                                      <div className="flex items-center gap-1.5">
                                        <div className="w-5 h-5 bg-red-500/20 rounded-md flex items-center justify-center">
                                          <svg className="w-3 h-3 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                                            <path fillRule="evenodd" d="M3 6a3 3 0 013-3h10a1 1 0 01.8 1.6L14.25 8l2.55 3.4A1 1 0 0116 13H6a1 1 0 00-1 1v3a1 1 0 11-2 0V6z" clipRule="evenodd" />
                                          </svg>
                                        </div>
                                        <span className="text-gray-400 text-xs">Yediği Gol:</span>
                                      </div>
                                      <span className="text-red-400 font-bold text-sm">{match.season_away_defense.toFixed(2)}</span>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Section 2: 2.5 Üst & KG */}
                            <div className="bg-gradient-to-br from-purple-900/40 to-purple-800/20 rounded-2xl p-3 border border-purple-500/30">
                              <div className="flex items-center gap-2 mb-2.5">
                                <svg className="w-4 h-4 text-purple-400" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                </svg>
                                <span className="text-white font-bold text-sm">2.5 Üst & Karşılıklı Gol (KG)</span>
                              </div>
                              
                              <div className="space-y-2.5">
                                {/* Home Team Stats */}
                                <div>
                                  <div className="flex items-center gap-1.5 mb-1.5">
                                    <div className="w-5 h-5 bg-blue-500/20 rounded-lg flex items-center justify-center">
                                      <svg className="w-3 h-3 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                                        <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
                                      </svg>
                                    </div>
                                    <span className="text-gray-300 font-semibold text-xs">Ev Sahibi</span>
                                  </div>
                                  <div className="flex gap-2">
                                    <div className="flex-1 bg-green-500/10 border-2 border-green-500/40 rounded-xl px-2 py-1.5 flex items-center justify-center gap-1.5">
                                      <span className="text-gray-400 text-xs">2.5 Üst:</span>
                                      <span className="text-green-400 font-bold text-sm">{match.home_over25.toFixed(1)}</span>
                                    </div>
                                    <div className="flex-1 bg-blue-500/10 border-2 border-blue-500/40 rounded-xl px-2 py-1.5 flex items-center justify-center gap-1.5">
                                      <span className="text-gray-400 text-xs">KG Var:</span>
                                      <span className="text-blue-400 font-bold text-sm">{match.home_btts.toFixed(1)}</span>
                                    </div>
                                  </div>
                                </div>

                                {/* Away Team Stats */}
                                <div>
                                  <div className="flex items-center gap-1.5 mb-1.5">
                                    <div className="w-5 h-5 bg-cyan-500/20 rounded-lg flex items-center justify-center">
                                      <svg className="w-3 h-3 text-cyan-400" fill="currentColor" viewBox="0 0 20 20">
                                        <path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" />
                                      </svg>
                                    </div>
                                    <span className="text-gray-300 font-semibold text-xs">Deplasman</span>
                                  </div>
                                  <div className="flex gap-2">
                                    <div className="flex-1 bg-green-500/10 border-2 border-green-500/40 rounded-xl px-2 py-1.5 flex items-center justify-center gap-1.5">
                                      <span className="text-gray-400 text-xs">2.5 Üst:</span>
                                      <span className="text-green-400 font-bold text-sm">{match.away_over25.toFixed(1)}</span>
                                    </div>
                                    <div className="flex-1 bg-blue-500/10 border-2 border-blue-500/40 rounded-xl px-2 py-1.5 flex items-center justify-center gap-1.5">
                                      <span className="text-gray-400 text-xs">KG Var:</span>
                                      <span className="text-blue-400 font-bold text-sm">{match.away_btts.toFixed(1)}</span>
                                    </div>
                                  </div>
                                </div>
                              </div>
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

      {/* No matches */}
      {!loading && matches.length === 0 && (
        <div className="px-5">
          <div className="bg-gradient-to-br from-[#13111C] to-[#0D0B14] rounded-3xl p-8 text-center border border-gray-800">
            <div className="text-6xl mb-4">🔍</div>
            <p className="text-gray-400 text-lg font-semibold mb-2">Henüz tahmin bulunamadı</p>
            <p className="text-gray-600 text-sm">
              {currentMode.emoji} {currentMode.name} modunda kriterlere uygun maç yok
            </p>
          </div>
        </div>
      )}

      {/* 🆕 Ayarlar Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm"
             onClick={() => setShowSettings(false)}>
          <div className="bg-gradient-to-br from-[#1a1f2e] to-[#13111C] w-full max-w-md mx-4 rounded-t-3xl sm:rounded-3xl p-6 border-t-4 border-orange-500/50 shadow-2xl"
               onClick={(e) => e.stopPropagation()}>
            
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-600 rounded-2xl flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-white font-bold text-lg">Filtre Ayarları</h3>
                  <p className="text-gray-400 text-xs">Analiz seviyesini seçin</p>
                </div>
              </div>
              <button 
                onClick={() => setShowSettings(false)}
                className="w-8 h-8 bg-white/5 hover:bg-white/10 rounded-lg flex items-center justify-center transition-colors">
                <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Mode Options */}
            <div className="space-y-3 mb-6">
              {/* KATKI MOD */}
              <button
                onClick={() => setSelectedFilterMode('strict')}
                className={`w-full p-4 rounded-2xl border-2 transition-all ${
                  selectedFilterMode === 'strict' 
                    ? 'bg-gradient-to-r from-orange-500/20 to-red-600/20 border-orange-500/60' 
                    : 'bg-white/5 border-white/10 hover:border-white/20'
                }`}>
                <div className="flex items-start gap-3">
                  <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center mt-0.5 ${
                    selectedFilterMode === 'strict' ? 'border-orange-500 bg-orange-500' : 'border-gray-500'
                  }`}>
                    {selectedFilterMode === 'strict' && (
                      <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    )}
                  </div>
                  <div className="flex-1 text-left">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-white font-bold">KATI</span>
                      <span className="px-2 py-0.5 bg-green-500/20 border border-green-500/40 rounded-full text-xs text-green-400 font-semibold">
                        %86 Başarı
                      </span>
                    </div>
                    <p className="text-gray-400 text-sm mb-2">Mevcut filtreler - En yüksek kalite</p>
                    <div className="text-xs text-gray-500 space-y-0.5">
                      <div>• Depl BTTS ≥ 3.5</div>
                      <div>• Toplam Beklenen ≥ 6.20</div>
                      <div>• Çok saldırgan takımlar elenir</div>
                      <div>• Aşırı dengeli takımlar elenir</div>
                    </div>
                  </div>
                </div>
              </button>

              {/* DENGELI MOD */}
              <button
                onClick={() => setSelectedFilterMode('balanced')}
                className={`w-full p-4 rounded-2xl border-2 transition-all ${
                  selectedFilterMode === 'balanced' 
                    ? 'bg-gradient-to-r from-blue-500/20 to-cyan-600/20 border-blue-500/60' 
                    : 'bg-white/5 border-white/10 hover:border-white/20'
                }`}>
                <div className="flex items-start gap-3">
                  <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center mt-0.5 ${
                    selectedFilterMode === 'balanced' ? 'border-blue-500 bg-blue-500' : 'border-gray-500'
                  }`}>
                    {selectedFilterMode === 'balanced' && (
                      <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    )}
                  </div>
                  <div className="flex-1 text-left">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-white font-bold">DENGELI</span>
                      <span className="px-2 py-0.5 bg-blue-500/20 border border-blue-500/40 rounded-full text-xs text-blue-400 font-semibold">
                        Daha Fazla Maç
                      </span>
                    </div>
                    <p className="text-gray-400 text-sm mb-2">Daha gevşek filtreler - Daha çok seçenek</p>
                    <div className="text-xs text-gray-500 space-y-0.5">
                      <div>• Depl BTTS ≥ 3.0 <span className="text-blue-400">(gevşek)</span></div>
                      <div>• Toplam Beklenen ≥ 6.00 <span className="text-blue-400">(gevşek)</span></div>
                      <div>• Denge kontrolü ≥ 0.10 <span className="text-blue-400">(gevşek)</span></div>
                    </div>
                  </div>
                </div>
              </button>
            </div>

            {/* Info Box */}
            <div className="bg-orange-500/10 border border-orange-500/30 rounded-xl p-3 mb-4">
              <div className="flex gap-2">
                <svg className="w-5 h-5 text-orange-400 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
                <div className="text-xs text-gray-300">
                  <span className="font-semibold text-orange-400">KATI:</span> Tutmayan maçları %100 eler ama bazı iyi maçları kaçırabilir.<br/>
                  <span className="font-semibold text-blue-400">DENGELI:</span> Daha fazla maç gösterir ama başarı oranı biraz düşebilir.
                </div>
              </div>
            </div>

            {/* Apply Button */}
            <button
              onClick={applyFilterAndReanalyze}
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 text-white font-bold rounded-xl transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed">
              {loading ? 'Analiz Ediliyor...' : 'Uygula ve Yenile'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
