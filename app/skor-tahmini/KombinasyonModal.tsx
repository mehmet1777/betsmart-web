'use client';

import { useState, useMemo } from 'react';
import { X, Check, Share2, Settings, Search } from 'lucide-react';

interface Prediction {
  match_uuid: string;
  home_team: string;
  away_team: string;
  league: string;
  datetime: string;
  home_expected_goal?: number;
  away_expected_goal?: number;
  total_expected_goal?: number;
  first_half_home_expected?: number;
  first_half_away_expected?: number;
  first_half_total_expected?: number;
}

interface Coupon {
  id: number;
  owner: 'mine' | 'partner';
  match1: {
    iy: string;
    ms: string;
    probability: number;
  };
  match2: {
    iy: string;
    ms: string;
    probability: number;
  };
  totalProbability: number;
  confidence: number;
}

interface KombinasyonModalProps {
  isOpen: boolean;
  onClose: () => void;
  predictions: Prediction[];
}

// Majör ligler listesi (component dışında - sabit)
const MAJOR_LEAGUES = [
  'Premier Lig',
  'La Liga',
  'Bundesliga',
  'Serie A',
  'Ligue 1',
  'Süper Lig',
  'Şampiyonlar Ligi',
  'Avrupa Ligi',
  'Premier League',
  'Primera Division',
  'Turkish Super Lig'
];

export default function KombinasyonModal({ isOpen, onClose, predictions }: KombinasyonModalProps) {
  const [step, setStep] = useState<'select' | 'coupons'>('select');
  const [selectedMatches, setSelectedMatches] = useState<Prediction[]>([]);
  const [coupons, setCoupons] = useState<{ mine: Coupon[], partner: Coupon[] } | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'mine' | 'partner'>('mine');
  const [showSettings, setShowSettings] = useState(false);
  const [couponCount, setCouponCount] = useState<10 | 15 | 20>(10);
  const [searchQuery, setSearchQuery] = useState('');
  const [leagueFilter, setLeagueFilter] = useState<'all' | 'major' | 'other'>('all');

  // Filtrelenmiş maçlar
  const filteredPredictions = useMemo(() => {
    let filtered = predictions;

    // Lig filtresi
    if (leagueFilter === 'major') {
      filtered = filtered.filter(p => 
        MAJOR_LEAGUES.some(league => p.league.toLowerCase().includes(league.toLowerCase()))
      );
    } else if (leagueFilter === 'other') {
      filtered = filtered.filter(p => 
        !MAJOR_LEAGUES.some(league => p.league.toLowerCase().includes(league.toLowerCase()))
      );
    }

    // Arama filtresi
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(p =>
        p.home_team.toLowerCase().includes(query) ||
        p.away_team.toLowerCase().includes(query) ||
        p.league.toLowerCase().includes(query)
      );
    }

    return filtered;
  }, [predictions, leagueFilter, searchQuery]);

  const majorCount = useMemo(() => 
    predictions.filter(p => 
      MAJOR_LEAGUES.some(league => p.league.toLowerCase().includes(league.toLowerCase()))
    ).length,
    [predictions]
  );
  
  const otherCount = predictions.length - majorCount;

  if (!isOpen) return null;

  const toggleMatchSelection = (match: Prediction) => {
    if (selectedMatches.find(m => m.match_uuid === match.match_uuid)) {
      setSelectedMatches(selectedMatches.filter(m => m.match_uuid !== match.match_uuid));
    } else {
      if (selectedMatches.length < 2) {
        setSelectedMatches([...selectedMatches, match]);
      }
    }
  };

  const generateCoupons = async () => {
    if (selectedMatches.length !== 2) return;

    setLoading(true);
    try {
      const response = await fetch('/api/iy-ms-kombination', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          matches: selectedMatches,
          couponCount: couponCount // Ayarlardan gelen sayı
        })
      });

      const data = await response.json();

      if (data.success) {
        setCoupons({ mine: data.coupons.mine, partner: data.coupons.partner });
        setStep('coupons');
      } else {
        alert(data.error || 'Kombinasyon oluşturulamadı');
      }
    } catch (error) {
      alert('Hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (datetime: string) => {
    const parts = datetime.split(' ');
    return parts[1]?.substring(0, 5) || '';
  };

  const shareCoupons = async (owner: 'mine' | 'partner' | 'all') => {
    if (!coupons) return;

    const toShare = owner === 'all'
      ? [...coupons.mine, ...coupons.partner]
      : owner === 'mine'
      ? coupons.mine
      : coupons.partner;

    const text = generateShareText(toShare);

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'BetSmart İY/MS Kuponları',
          text: text
        });
      } catch (err) {
        copyToClipboard(text);
      }
    } else {
      copyToClipboard(text);
    }
  };

  const generateShareText = (coupons: Coupon[]) => {
    const match1 = selectedMatches[0];
    const match2 = selectedMatches[1];

    let text = `🎯 BetSmart İY/MS Skor Kuponları\n\n`;
    text += `📅 ${match1.home_team} - ${match1.away_team} (${formatTime(match1.datetime)})\n`;
    text += `📅 ${match2.home_team} - ${match2.away_team} (${formatTime(match2.datetime)})\n\n`;

    coupons.forEach((coupon) => {
      text += `Kupon ${coupon.id}:\n`;
      text += `  Maç 1: İY ${coupon.match1.iy} / MS ${coupon.match1.ms}\n`;
      text += `  Maç 2: İY ${coupon.match2.iy} / MS ${coupon.match2.ms}\n`;
      text += `  Güven: %${coupon.confidence}\n\n`;
    });

    return text;
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('Kuponlar kopyalandı!');
  };

  const handleClose = () => {
    setStep('select');
    setSelectedMatches([]);
    setCoupons(null);
    setActiveTab('mine');
    setSearchQuery('');
    setLeagueFilter('all');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-gradient-to-br from-[#13111C] to-[#0D0B14] rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-hidden border border-purple-500/20 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-purple-500/20">
          <h2 className="text-xl font-bold text-white">
            {step === 'select' ? '🎯 İY/MS Kombinasyon' : '📋 Kuponlarınız'}
          </h2>
          <div className="flex items-center gap-2">
            {step === 'select' && (
              <button
                onClick={() => setShowSettings(!showSettings)}
                className="w-8 h-8 bg-white/5 hover:bg-white/10 rounded-lg flex items-center justify-center transition-colors"
                title="Ayarlar"
              >
                <Settings className="w-5 h-5 text-white" />
              </button>
            )}
            <button
              onClick={handleClose}
              className="w-8 h-8 bg-white/5 hover:bg-white/10 rounded-lg flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5 text-white" />
            </button>
          </div>
        </div>

        {/* Settings Dropdown */}
        {showSettings && step === 'select' && (
          <div className="p-4 bg-purple-500/10 border-b border-purple-500/20">
            <h3 className="text-sm font-semibold text-white mb-3">⚙️ Kupon Sayısı Ayarları</h3>
            <div className="grid grid-cols-3 gap-2">
              {[10, 15, 20].map((count) => (
                <button
                  key={count}
                  onClick={() => {
                    setCouponCount(count as 10 | 15 | 20);
                    setShowSettings(false); // Otomatik kapat
                  }}
                  className={`py-2 px-3 rounded-lg text-sm font-semibold transition-all ${
                    couponCount === count
                      ? 'bg-purple-600 text-white'
                      : 'bg-white/5 text-gray-400 hover:bg-white/10'
                  }`}
                >
                  {count}+{count}
                  <div className="text-[10px] text-gray-400 mt-0.5">
                    {count * 2} kupon
                  </div>
                </button>
              ))}
            </div>
            <p className="text-xs text-gray-400 mt-3">
              Her kişiye {couponCount} kupon düşecek şekilde toplam {couponCount * 2} kupon oluşturulur.
            </p>
          </div>
        )}

        {/* Body */}
        <div className="overflow-y-auto max-h-[calc(90vh-180px)] p-5">
          {step === 'select' ? (
            <>
              {/* Instructions */}
              <div className="mb-4 p-4 bg-purple-500/10 border border-purple-500/20 rounded-xl">
                <p className="text-sm text-gray-300">
                  2 maç seçin, sistem otomatik olarak {couponCount * 2} İY/MS kombinasyonu oluştursun.
                  <span className="block mt-1 text-purple-300">
                    {selectedMatches.length}/2 maç seçildi
                  </span>
                </p>
              </div>

              {/* Search Bar */}
              <div className="mb-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Takım veya lig ara..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/50 transition-colors"
                  />
                </div>
              </div>

              {/* League Filter Tabs */}
              <div className="flex gap-2 mb-4">
                <button
                  onClick={() => setLeagueFilter('all')}
                  className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                    leagueFilter === 'all'
                      ? 'bg-purple-600 text-white'
                      : 'bg-white/5 text-gray-400 hover:bg-white/10'
                  }`}
                >
                  Tümü ({predictions.length})
                </button>
                <button
                  onClick={() => setLeagueFilter('major')}
                  className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                    leagueFilter === 'major'
                      ? 'bg-purple-600 text-white'
                      : 'bg-white/5 text-gray-400 hover:bg-white/10'
                  }`}
                >
                  ⭐ Majör Ligler ({majorCount})
                </button>
                <button
                  onClick={() => setLeagueFilter('other')}
                  className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                    leagueFilter === 'other'
                      ? 'bg-purple-600 text-white'
                      : 'bg-white/5 text-gray-400 hover:bg-white/10'
                  }`}
                >
                  Diğer Ligler ({otherCount})
                </button>
              </div>

              {/* Match List */}
              <div className="space-y-2">
                {filteredPredictions.length === 0 ? (
                  <div className="text-center py-8 text-gray-400">
                    <p className="text-sm">Maç bulunamadı</p>
                  </div>
                ) : (
                  filteredPredictions.map((pred) => {
                    const isSelected = !!selectedMatches.find(m => m.match_uuid === pred.match_uuid);
                    const isDisabled = !isSelected && selectedMatches.length >= 2;
                    const isMajor = MAJOR_LEAGUES.some(league => pred.league.toLowerCase().includes(league.toLowerCase()));

                    return (
                      <button
                        key={pred.match_uuid}
                        onClick={() => !isDisabled && toggleMatchSelection(pred)}
                        disabled={isDisabled}
                        className={`w-full p-3 rounded-xl border transition-all ${
                          isSelected
                            ? 'bg-purple-500/20 border-purple-500/50'
                            : isDisabled
                            ? 'bg-gray-800/20 border-gray-700/30 opacity-50 cursor-not-allowed'
                            : 'bg-white/5 border-white/10 hover:border-purple-500/30'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1 text-left">
                            <div className="text-sm font-semibold text-white flex items-center gap-2">
                              {isMajor && <span className="text-yellow-400">⭐</span>}
                              {pred.home_team} - {pred.away_team}
                            </div>
                            <div className="text-xs text-gray-400 mt-1">
                              {pred.league} • {formatTime(pred.datetime)}
                            </div>
                          </div>
                          {isSelected && (
                            <div className="ml-3 w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center">
                              <Check className="w-4 h-4 text-white" />
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </>
          ) : (
            <>
              {/* Tabs */}
              <div className="flex gap-2 mb-4">
                <button
                  onClick={() => setActiveTab('mine')}
                  className={`flex-1 py-2 px-4 rounded-xl font-semibold transition-colors ${
                    activeTab === 'mine'
                      ? 'bg-gradient-to-r from-purple-600 to-purple-700 text-white'
                      : 'bg-white/5 text-gray-400 hover:bg-white/10'
                  }`}
                >
                  Benim Kuponlarım ({coupons?.mine.length || 0})
                </button>
                <button
                  onClick={() => setActiveTab('partner')}
                  className={`flex-1 py-2 px-4 rounded-xl font-semibold transition-colors ${
                    activeTab === 'partner'
                      ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white'
                      : 'bg-white/5 text-gray-400 hover:bg-white/10'
                  }`}
                >
                  Ortağımın Kuponları ({coupons?.partner.length || 0})
                </button>
              </div>

              {/* Coupons */}
              <div className="space-y-3">
                {coupons && (activeTab === 'mine' ? coupons.mine : coupons.partner).map((coupon) => (
                  <div
                    key={coupon.id}
                    className={`p-4 rounded-xl border ${
                      activeTab === 'mine'
                        ? 'bg-purple-500/10 border-purple-500/30'
                        : 'bg-blue-500/10 border-blue-500/30'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-bold text-white">Kupon #{coupon.id}</span>
                      <span className="text-xs text-gray-400">Güven: %{coupon.confidence}</span>
                    </div>

                    <div className="space-y-2">
                      {/* Match 1 */}
                      <div className="text-sm">
                        <div className="text-gray-400 text-xs mb-1">{selectedMatches[0].home_team} - {selectedMatches[0].away_team}</div>
                        <div className="flex items-center gap-2 text-white font-semibold">
                          <span className="text-xs text-gray-500">İY:</span>
                          <span>{coupon.match1.iy}</span>
                          <span className="text-gray-600">/</span>
                          <span className="text-xs text-gray-500">MS:</span>
                          <span>{coupon.match1.ms}</span>
                        </div>
                      </div>

                      {/* Match 2 */}
                      <div className="text-sm">
                        <div className="text-gray-400 text-xs mb-1">{selectedMatches[1].home_team} - {selectedMatches[1].away_team}</div>
                        <div className="flex items-center gap-2 text-white font-semibold">
                          <span className="text-xs text-gray-500">İY:</span>
                          <span>{coupon.match2.iy}</span>
                          <span className="text-gray-600">/</span>
                          <span className="text-xs text-gray-500">MS:</span>
                          <span>{coupon.match2.ms}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-purple-500/20 flex gap-3">
          {step === 'select' ? (
            <>
              <button
                onClick={handleClose}
                className="flex-1 py-3 bg-white/5 hover:bg-white/10 rounded-xl font-semibold text-white transition-colors"
              >
                İptal
              </button>
              <button
                onClick={generateCoupons}
                disabled={selectedMatches.length !== 2 || loading}
                className="flex-1 py-3 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl font-semibold text-white transition-colors"
              >
                {loading ? 'Oluşturuluyor...' : 'Kupon Oluştur'}
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => shareCoupons(activeTab)}
                className="flex-1 py-3 bg-white/5 hover:bg-white/10 rounded-xl font-semibold text-white transition-colors flex items-center justify-center gap-2"
              >
                <Share2 className="w-4 h-4" />
                Paylaş
              </button>
              <button
                onClick={() => shareCoupons('all')}
                className="flex-1 py-3 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 rounded-xl font-semibold text-white transition-colors"
              >
                Tümünü Paylaş
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
