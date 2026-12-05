'use client';

import { useState, useEffect } from 'react';
import { TrendingUp, Lock, ArrowLeft, Crown } from 'lucide-react';
import Link from 'next/link';

export default function IkiBucutUst() {
  // Şifre koruması
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const CORRECT_PASSWORD = 'Bet17';

  useEffect(() => {
    // Session storage'dan kontrol et (tarayıcı kapanınca siler)
    const savedAuth = sessionStorage.getItem('ikiBucutUstAuth');
    if (savedAuth === CORRECT_PASSWORD) {
      setIsAuthenticated(true);
    }
  }, []);

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (passwordInput === CORRECT_PASSWORD) {
      setIsAuthenticated(true);
      sessionStorage.setItem('ikiBucutUstAuth', CORRECT_PASSWORD);
      setPasswordError('');
    } else {
      setPasswordError('Yanlış şifre! Tekrar deneyin.');
      setPasswordInput('');
    }
  };

  // Şifre ekranı
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0A0E13] via-[#0F1419] to-[#0A0E13] flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-[#F59E0B] to-[#D97706] mb-4 shadow-2xl shadow-orange-500/30">
              <TrendingUp className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-white mb-2">2.5 Üst</h1>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-[#FFD700] to-[#FFA500] mb-2">
              <Crown className="w-4 h-4 text-black" />
              <span className="text-xs font-bold text-black">PRO</span>
            </div>
            <p className="text-text-secondary">
              Yüksek gol beklentili maçlar için özel analizler
            </p>
          </div>

          {/* Password Form */}
          <div className="bg-[#0F1419] border border-border-color rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center gap-3 mb-6 p-4 bg-orange-500/10 rounded-xl border border-orange-500/20">
              <Lock className="w-5 h-5 text-orange-500 flex-shrink-0" />
              <div className="text-sm text-text-secondary">
                Bu özellik şifre ile korunmaktadır
              </div>
            </div>

            <form onSubmit={handlePasswordSubmit}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-text-secondary mb-2">
                  Şifre
                </label>
                <input
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Şifrenizi girin"
                  className="w-full px-4 py-3 bg-[#1a1f27] border border-border-color rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-orange-500 transition-colors"
                  autoFocus
                />
              </div>

              {passwordError && (
                <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-xl">
                  <p className="text-sm text-red-400">{passwordError}</p>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 bg-gradient-to-r from-[#F59E0B] to-[#D97706] text-white font-semibold rounded-xl hover:shadow-lg hover:shadow-orange-500/30 transition-all"
              >
                Giriş Yap
              </button>
            </form>

            <Link 
              href="/"
              className="flex items-center justify-center gap-2 mt-6 text-sm text-text-secondary hover:text-accent-primary transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Ana Sayfaya Dön
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Ana içerik (şifre girildikten sonra)
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0A0E13] via-[#0F1419] to-[#0A0E13] pb-20">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-[#0F1419]/80 backdrop-blur-xl border-b border-border-color">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link 
                href="/"
                className="p-2 hover:bg-[#1a1f27] rounded-lg transition-colors"
              >
                <ArrowLeft className="w-5 h-5 text-text-secondary" />
              </Link>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-bold text-white">2.5 Üst</h1>
                  <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-[#FFD700] to-[#FFA500]">
                    <Crown className="w-3 h-3 text-black" />
                    <span className="text-[10px] font-bold text-black">PRO</span>
                  </div>
                </div>
                <p className="text-xs text-text-secondary">Yüksek gol beklentili maçlar</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-6xl mx-auto px-4 py-6">
        <div className="text-center py-20">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-[#F59E0B] to-[#D97706] mb-4">
            <TrendingUp className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Çok Yakında!</h2>
          <p className="text-text-secondary max-w-md mx-auto">
            2.5 Üst analiz özelliği üzerinde çalışıyoruz. Çok yakında burada olacak.
          </p>
        </div>
      </div>
    </div>
  );
}
