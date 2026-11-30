'use client';

import { useState } from 'react';
import { X, Share2, Copy, Check } from 'lucide-react';
import { type CombinationResult, formatProbability } from './combinationCalculator';

interface CombinationResultScreenProps {
  isOpen: boolean;
  onClose: () => void;
  result: CombinationResult | null;
  shareCode?: string;
  onShare: () => void;
}

type TabType = 'all' | 'person1' | 'person2';

export default function CombinationResultScreen({
  isOpen,
  onClose,
  result,
  shareCode,
  onShare
}: CombinationResultScreenProps) {
  const [activeTab, setActiveTab] = useState<TabType>('all');
  const [copied, setCopied] = useState(false);

  if (!isOpen || !result) return null;

  const displayCoupons = 
    activeTab === 'all' ? result.allCoupons :
    activeTab === 'person1' ? result.person1Coupons :
    result.person2Coupons;

  const handleCopyLink = async () => {
    if (!shareCode) return;
    
    const shareUrl = `${window.location.origin}/kupon/${shareCode}`;
    
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Copy failed:', err);
    }
  };

  const handleShare = async () => {
    if (!shareCode) return;
    
    const shareUrl = `${window.location.origin}/kupon/${shareCode}`;
    const shareText = `BetSmart İY/MS Kombinasyonları\n${result.match1.home_team} - ${result.match1.away_team}\n${result.match2.home_team} - ${result.match2.away_team}\n\nKuponlarını görüntüle:`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'BetSmart İY/MS Kombinasyonları',
          text: shareText,
          url: shareUrl
        });
      } catch (err) {
        console.error('Share failed:', err);
      }
    } else {
      handleCopyLink();
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 transition-opacity"
        onClick={onClose}
      />

      {/* Modal - Full Screen */}
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
        <div className="bg-gradient-to-br from-[#13111C] to-[#0D0B14] w-full h-full sm:h-[90vh] sm:max-w-2xl sm:rounded-[28px] border border-purple-500/30 shadow-2xl shadow-purple-900/50 overflow-hidden flex flex-col animate-slide-up">
          {/* Header */}
          <div className="px-5 py-4 border-b border-purple-500/20 bg-black/20">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-purple-700 rounded-xl flex items-center justify-center">
                  <span className="text-xl">⚡</span>
                </div>
                
                <div>
                  <h3 className="text-white font-bold text-lg">Kupon Dağılımı</h3>
                  <p className="text-gray-400 text-xs">20 kombinasyon oluşturuldu</p>
                </div>
              </div>

              {/* Close Button */}
              <button
                onClick={onClose}
                className="w-8 h-8 bg-white/5 hover:bg-white/10 rounded-full flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4 text-gray-400" strokeWidth={2} />
              </button>
            </div>

            {/* Match Info */}
            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-blue-400 font-semibold">1.</span>
                <span className="text-gray-300">{result.match1.home_team} - {result.match1.away_team}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-purple-400 font-semibold">2.</span>
                <span className="text-gray-300">{result.match2.home_team} - {result.match2.away_team}</span>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-purple-500/20 bg-black/10">
            <button
              onClick={() => setActiveTab('all')}
              className={`flex-1 py-3 text-sm font-semibold transition-colors relative ${
                activeTab === 'all'
                  ? 'text-purple-400'
                  : 'text-gray-500 hover:text-gray-400'
              }`}
            >
              Tüm Kuponlar (20)
              {activeTab === 'all' && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-purple-500"></div>
              )}
            </button>
            <button
              onClick={() => setActiveTab('person1')}
              className={`flex-1 py-3 text-sm font-semibold transition-colors relative ${
                activeTab === 'person1'
                  ? 'text-blue-400'
                  : 'text-gray-500 hover:text-gray-400'
              }`}
            >
              Benim Kuponlarım (10)
              {activeTab === 'person1' && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-500"></div>
              )}
            </button>
            <button
              onClick={() => setActiveTab('person2')}
              className={`flex-1 py-3 text-sm font-semibold transition-colors relative ${
                activeTab === 'person2'
                  ? 'text-purple-400'
                  : 'text-gray-500 hover:text-gray-400'
              }`}
            >
              Ortağımın Kuponları (10)
              {activeTab === 'person2' && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-purple-500"></div>
              )}
            </button>
          </div>

          {/* Content - Scrollable Coupon List */}
          <div className="flex-1 overflow-y-auto px-5 py-4">
            {/* Summary Stats */}
            {activeTab !== 'all' && (
              <div className="mb-4 p-3 bg-gradient-to-r from-purple-500/10 to-blue-500/10 border border-purple-500/30 rounded-xl">
                <div className="flex items-center justify-between">
                  <span className="text-gray-300 text-xs">Toplam Olasılık:</span>
                  <span className="text-white font-bold text-sm">
                    %{formatProbability(
                      activeTab === 'person1' 
                        ? result.person1TotalProbability 
                        : result.person2TotalProbability
                    )}
                  </span>
                </div>
              </div>
            )}

            {/* Coupon List */}
            <div className="space-y-3">
              {displayCoupons.map((coupon) => (
                <div
                  key={coupon.couponNumber}
                  className={`p-3 rounded-xl border transition-all ${
                    coupon.assignedTo === 'person1'
                      ? 'bg-blue-500/10 border-blue-500/30'
                      : 'bg-purple-500/10 border-purple-500/30'
                  }`}
                >
                  {/* Coupon Header */}
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                        coupon.assignedTo === 'person1'
                          ? 'bg-blue-600 text-white'
                          : 'bg-purple-600 text-white'
                      }`}>
                        {coupon.couponNumber}
                      </div>
                      <span className="text-gray-400 text-[10px]">
                        {coupon.assignedTo === 'person1' ? 'Benim' : 'Ortak'}
                      </span>
                    </div>
                    <span className="text-green-400 text-xs font-bold">
                      %{formatProbability(coupon.combinedProbability)}
                    </span>
                  </div>

                  {/* Match 1 */}
                  <div className="mb-2">
                    <div className="text-blue-300 text-[10px] font-semibold mb-1">
                      1. {coupon.match1Name}
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-white font-semibold">{coupon.match1HT}</span>
                      <span className="text-gray-500">→</span>
                      <span className="text-blue-200 font-semibold">{coupon.match1FT}</span>
                    </div>
                  </div>

                  {/* Match 2 */}
                  <div>
                    <div className="text-purple-300 text-[10px] font-semibold mb-1">
                      2. {coupon.match2Name}
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-white font-semibold">{coupon.match2HT}</span>
                      <span className="text-gray-500">→</span>
                      <span className="text-purple-200 font-semibold">{coupon.match2FT}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Footer - Share Button */}
          {shareCode && (
            <div className="px-5 py-4 border-t border-purple-500/20 bg-black/20 space-y-2">
              <button
                onClick={handleShare}
                className="w-full h-14 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 text-white font-bold text-sm rounded-xl shadow-lg shadow-purple-900/50 transition-all flex items-center justify-center gap-2"
              >
                <Share2 className="w-4 h-4" />
                <span>Kuponları Ortağımla Paylaş</span>
              </button>

              <button
                onClick={handleCopyLink}
                className="w-full h-12 bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 font-semibold text-sm rounded-xl transition-all flex items-center justify-center gap-2"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-green-400" />
                    <span className="text-green-400">Kopyalandı!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Bağlantıyı Kopyala</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>

      <style jsx>{`
        @keyframes slide-up {
          from {
            transform: translateY(100%);
          }
          to {
            transform: translateY(0);
          }
        }
        
        .animate-slide-up {
          animation: slide-up 0.3s ease-out;
        }
      `}</style>
    </>
  );
}
