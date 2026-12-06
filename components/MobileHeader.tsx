'use client';

import { Bell, Search, Menu, X } from 'lucide-react';
import BetSmartLogo from './BetSmartLogo';
import Link from 'next/link';
import Image from 'next/image';
import { useState, useEffect } from 'react';

interface MobileHeaderProps {
  onNotificationClick: () => void;
  onSearchClick: () => void;
  notificationCount?: number;
}

export default function MobileHeader({ onNotificationClick, onSearchClick, notificationCount = 0 }: MobileHeaderProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Menü açıkken scroll'u kilitle VE pozisyonu koru
  useEffect(() => {
    if (isMenuOpen) {
      // Mevcut scroll pozisyonunu kaydet
      const scrollY = window.scrollY;
      
      // Body'yi sabitle (scroll pozisyonunu koruyarak)
      document.body.style.position = 'fixed';
      document.body.style.top = `-${scrollY}px`;
      document.body.style.left = '0';
      document.body.style.right = '0';
      document.body.style.width = '100%';
      
      return () => {
        // Menü kapanınca geri yükle
        const scrollY = document.body.style.top;
        document.body.style.position = '';
        document.body.style.top = '';
        document.body.style.left = '';
        document.body.style.right = '';
        document.body.style.width = '';
        
        // Scroll pozisyonunu geri getir
        window.scrollTo(0, parseInt(scrollY || '0') * -1);
      };
    }
  }, [isMenuOpen]);

  const toggleMenu = () => setIsMenuOpen(!isMenuOpen);
  const closeMenu = () => setIsMenuOpen(false);

  return (
    <>
      {/* Preload images in head */}
      <link rel="preload" as="image" href="/menu-background.png" />
      <link rel="preload" as="image" href="/menu-analiz-kuponlari.png" />
      <link rel="preload" as="image" href="/menu-skor-tahmini.png" />
      <link rel="preload" as="image" href="/menu-25-ust.png" />

      <header className="fixed top-0 left-0 right-0 z-[100] bg-bg-app gradient-header border-b border-border-color">
        <div className="flex items-center justify-between px-4 py-3 min-h-[56px]">
          {/* Left: Hamburger Menu + Logo */}
          <div className="flex items-center gap-3">
            <button 
              onClick={toggleMenu}
              className="p-2 text-text-secondary hover:text-accent-primary transition-colors -ml-2"
              aria-label="Menü"
            >
              {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
            <BetSmartLogo variant="full" className="h-7" />
          </div>

          {/* Right: Icons */}
          <div className="flex items-center gap-1">
            <button 
              onClick={onNotificationClick}
              className="p-2 text-text-secondary hover:text-accent-primary transition-colors relative"
            >
              <Bell className="w-5 h-5" />
              {notificationCount > 0 && (
                <span className="absolute top-1 right-1 min-w-[18px] h-[18px] bg-gradient-to-r from-[#8B5CF6] to-[#6366F1] text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1 animate-pulse">
                  {notificationCount}
                </span>
              )}
            </button>
            <button 
              onClick={onSearchClick}
              className="p-2 text-text-secondary hover:text-accent-primary transition-colors"
            >
              <Search className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Sidebar Menu - Always mounted, visibility controlled by transform */}
      <>
        {/* Overlay */}
        <div 
          className={`fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${
            isMenuOpen ? 'opacity-100 pointer-events-auto z-[110]' : 'opacity-0 pointer-events-none -z-10'
          }`}
          onClick={closeMenu}
        />
        
        {/* Menu Panel */}
        <div 
          className={`fixed top-0 left-0 bottom-0 w-72 border-r border-border-color shadow-2xl overflow-hidden transition-transform duration-300 ease-out ${
            isMenuOpen ? 'translate-x-0 z-[120] pointer-events-auto' : '-translate-x-full -z-10 pointer-events-none'
            }`}
          >
            {/* Fallback gradient background - always visible */}
            <div className="absolute inset-0 z-0 bg-gradient-to-br from-emerald-900/40 via-teal-900/30 to-green-900/40"></div>
            
            {/* Background Image - loads over gradient */}
            <div className="absolute inset-0 z-0 pointer-events-none">
              <Image
                src="/menu-background.png"
                alt=""
                fill
                style={{
                  objectFit: 'cover',
                  objectPosition: 'center'
                }}
                priority
                quality={90}
              />
            </div>

            {/* Content overlay */}
            <div className="relative z-10 flex flex-col h-full">
              {/* Menu Header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-border-color backdrop-blur-sm bg-black/20">
                <BetSmartLogo variant="full" className="h-7" />
                <button 
                  onClick={closeMenu}
                  className="p-2 text-text-secondary hover:text-accent-primary transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Menu Items */}
              <nav className="flex-1 overflow-y-auto py-4">
                <Link 
                  href="/analiz-kuponlari"
                  onClick={closeMenu}
                  className="relative mx-3 overflow-hidden rounded-xl transition-all group block border border-[#10B981]/30 hover:border-[#10B981]/50"
                  style={{
                    height: '88px',
                    backgroundColor: 'transparent'
                  }}
                >
                  {/* Background Image with proper aspect ratio */}
                  <Image
                    src="/menu-analiz-kuponlari.png"
                    alt="Analiz Kuponları"
                    fill
                    style={{
                      objectFit: 'contain',
                      objectPosition: 'center'
                    }}
                    priority
                    quality={90}
                  />
                  
                  {/* Hover overlay - subtle */}
                  <div className="absolute inset-0 bg-white/0 group-hover:bg-white/5 transition-all rounded-xl z-10"></div>
                </Link>

                <Link 
                  href="/skor-tahmini"
                  onClick={closeMenu}
                  className="relative mx-3 mt-2 overflow-hidden rounded-xl transition-all group block border border-[#8B5CF6]/30 hover:border-[#8B5CF6]/50"
                  style={{
                    height: '88px',
                    backgroundColor: 'transparent'
                  }}
                >
                  {/* Background Image with proper aspect ratio */}
                  <Image
                    src="/menu-skor-tahmini.png"
                    alt="Skor Tahmini"
                    fill
                    style={{
                      objectFit: 'contain',
                      objectPosition: 'center'
                    }}
                    priority
                    quality={90}
                  />
                  
                  {/* Hover overlay - subtle */}
                  <div className="absolute inset-0 bg-white/0 group-hover:bg-white/5 transition-all rounded-xl z-10"></div>
                </Link>

                <Link 
                  href="/iki-bucut-ust"
                  onClick={closeMenu}
                  className="relative mx-3 mt-2 overflow-hidden rounded-xl transition-all group block border border-[#FF6B00]/30 hover:border-[#FF6B00]/50"
                  style={{
                    height: '88px',
                    backgroundColor: 'transparent'
                  }}
                >
                  {/* Background Image with proper aspect ratio */}
                  <Image
                    src="/menu-25-ust.png"
                    alt="2.5 Üst"
                    fill
                    style={{
                      objectFit: 'contain',
                      objectPosition: 'center'
                    }}
                    priority
                    quality={90}
                  />
                  
                  {/* Hover overlay - subtle */}
                  <div className="absolute inset-0 bg-white/0 group-hover:bg-white/5 transition-all rounded-xl z-10"></div>
                </Link>
              </nav>

              {/* Menu Footer */}
              <div className="border-t border-border-color px-4 py-3 backdrop-blur-sm bg-black/20">
                <div className="text-xs text-text-secondary text-center">
                  BetSmart v1.0
                </div>
              </div>
            </div>
          </div>
        </>
    </>
  );
}
