'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { formatProbability } from '@/app/skor-tahmini/combinationCalculator';

interface Coupon {
  couponNumber: number;
  match1Name: string;
  match1HT: string;
  match1FT: string;
  match2Name: string;
  match2HT: string;
  match2FT: string;
  combinedProbability: number;
  assignedTo: 'person1' | 'person2';
}

interface ShareData {
  shareCode: string;
  match1Info: {
    home_team: string;
    away_team: string;
  };
  match2Info: {
    home_team: string;
    away_team: string;
  };
  coupons: Coupon[];
  createdAt: string;
}

export default function SharePage() {
  const params = useParams();
  const code = params.code as string;
  
  const [shareData, setShareData] = useState<ShareData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'person1' | 'person2'>('person1');

  useEffect(() => {
    if (code) {
      loadShareData();
    }
  }, [code]);

  const loadShareData = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/combinations?code=${code}`);
      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || 'Kupon bulunamadı');
      }

      setShareData(result.data);
    } catch (err: any) {
      console.error('Load error:', err);
      setError(err.message || 'Kupon yüklenirken hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#090B14] flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  if (error || !shareData) {
    return (
      <div className="min-h-screen bg-[#090B14] flex items-center justify-center px-6">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">❌</span>
          </div>
          <h2 className="text-white text-xl font-bold mb-2">Kupon Bulunamadı</h2>
          <p className="text-gray-400 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  const person1Coupons = shareData.coupons.filter(c => c.assignedTo === 'person1');
  const person2Coupons = shareData.coupons.filter(c => c.assignedTo === 'person2');
  
  const displayCoupons = viewMode === 'person1' ? person1Coupons : person2Coupons;
  
  const person1Total = person1Coupons.reduce((sum, c) => sum + c.combinedProbability, 0);
  const person2Total = person2Coupons.reduce((sum, c) => sum + c.combinedProbability, 0);

  return (
    <div className="min-h-screen bg-[#090B14] pb-24">
      {/* Header */}
      <div className="px-5 pt-6 pb-4 border-b border-purple-500/20 bg-gradient-to-br from-[#13111C] to-[#0D0B14]">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 bg-gradient-to-br from-purple-600 to-purple-700 rounded-2xl flex items-center justify-center">
            <span className="text-2xl">⚡</span>
          </div>
          <div>
            <h1 className="text-white font-bold text-xl">BetSmart</h1>
            <p className="text-purple-400 text-xs">İY / MS Kombinasyonları</p>
          </div>
        </div>

        {/* Match Info */}
        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2">
            <span className="text-blue-400 font-semibold">1.</span>
            <span className="text-gray-300">
              {shareData.match1Info.home_team} - {shareData.match1Info.away_team}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-purple-400 font-semibold">2.</span>
            <span className="text-gray-300">
              {shareData.match2Info.home_team} - {shareData.match2Info.away_team}
            </span>
          </div>
        </div>
      </div>

      {/* Toggle View */}
      <div className="px-5 py-4">
        <div className="bg-black/40 rounded-xl p-1 flex gap-1">
          <button
            onClick={() => setViewMode('person1')}
            className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${
              viewMode === 'person1'
                ? 'bg-blue-600 text-white'
                : 'text-gray-400 hover:text-gray-300'
            }`}
          >
            Kişi 1 ({person1Coupons.length})
          </button>
          <button
            onClick={() => setViewMode('person2')}
            className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${
              viewMode === 'person2'
                ? 'bg-purple-600 text-white'
                : 'text-gray-400 hover:text-gray-300'
            }`}
          >
            Kişi 2 ({person2Coupons.length})
          </button>
        </div>
      </div>

      {/* Summary */}
      <div className="px-5 mb-4">
        <div className={`p-4 rounded-xl border ${
          viewMode === 'person1'
            ? 'bg-blue-500/10 border-blue-500/30'
            : 'bg-purple-500/10 border-purple-500/30'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-gray-300 text-sm">Toplam Olasılık:</span>
            <span className="text-white font-bold text-lg">
              %{formatProbability(viewMode === 'person1' ? person1Total : person2Total)}
            </span>
          </div>
        </div>
      </div>

      {/* Coupons */}
      <div className="px-5 space-y-3">
        {displayCoupons.map((coupon) => (
          <div
            key={coupon.couponNumber}
            className={`p-4 rounded-xl border ${
              coupon.assignedTo === 'person1'
                ? 'bg-blue-500/10 border-blue-500/30'
                : 'bg-purple-500/10 border-purple-500/30'
            }`}
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold ${
                  coupon.assignedTo === 'person1'
                    ? 'bg-blue-600 text-white'
                    : 'bg-purple-600 text-white'
                }`}>
                  {coupon.couponNumber}
                </div>
                <span className="text-gray-400 text-xs">
                  Kupon #{coupon.couponNumber}
                </span>
              </div>
              <span className="text-green-400 text-sm font-bold">
                %{formatProbability(coupon.combinedProbability)}
              </span>
            </div>

            {/* Match 1 */}
            <div className="mb-3 pb-3 border-b border-white/10">
              <div className="text-blue-300 text-xs font-semibold mb-1.5">
                1. {coupon.match1Name}
              </div>
              <div className="flex items-center gap-2 text-sm">
                <span className="text-white font-semibold">{coupon.match1HT}</span>
                <span className="text-gray-500">→</span>
                <span className="text-blue-200 font-semibold">{coupon.match1FT}</span>
              </div>
            </div>

            {/* Match 2 */}
            <div>
              <div className="text-purple-300 text-xs font-semibold mb-1.5">
                2. {coupon.match2Name}
              </div>
              <div className="flex items-center gap-2 text-sm">
                <span className="text-white font-semibold">{coupon.match2HT}</span>
                <span className="text-gray-500">→</span>
                <span className="text-purple-200 font-semibold">{coupon.match2FT}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="fixed bottom-0 left-0 right-0 px-5 py-4 bg-gradient-to-t from-[#090B14] via-[#090B14] to-transparent">
        <div className="text-center text-gray-500 text-xs">
          <p>BetSmart İY/MS Kombinasyonları</p>
          <p className="mt-1">Powered by Poisson Mathematical Model</p>
        </div>
      </div>
    </div>
  );
}
