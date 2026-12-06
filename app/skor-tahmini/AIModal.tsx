'use client';

import { X } from 'lucide-react';
import { useEffect } from 'react';

interface AIModalProps {
  isOpen: boolean;
  onClose: () => void;
  commentary: string;
  homeTeam: string;
  awayTeam: string;
  homeColor?: string;
  awayColor?: string;
}

export default function AIModal({ isOpen, onClose, commentary, homeTeam, awayTeam, homeColor = '#3B82F6', awayColor = '#A855F7' }: AIModalProps) {
  // Takım isimlerini vurgulayan fonksiyon
  const highlightTeamNames = (text: string) => {
    // Önce takım isimlerini bul ve işaretle
    let highlighted = text;
    
    // Regex ile takım isimlerini bul (kelime sınırlarıyla)
    const homeRegex = new RegExp(`\\b${homeTeam}\\b`, 'g');
    const awayRegex = new RegExp(`\\b${awayTeam}\\b`, 'g');
    
    // Önce unique marker'larla değiştir (充돌önlemek için)
    highlighted = highlighted.replace(homeRegex, '__HOME_TEAM__');
    highlighted = highlighted.replace(awayRegex, '__AWAY_TEAM__');
    
    // Şimdi JSX elementlerine dönüştür
    const parts = highlighted.split(/(__HOME_TEAM__|__AWAY_TEAM__)/);
    
    return parts.map((part, index) => {
      if (part === '__HOME_TEAM__') {
        return (
          <span
            key={index}
            style={{ color: homeColor }}
            className="font-semibold"
          >
            {homeTeam}
          </span>
        );
      } else if (part === '__AWAY_TEAM__') {
        return (
          <span
            key={index}
            style={{ color: awayColor }}
            className="font-semibold"
          >
            {awayTeam}
          </span>
        );
      }
      return part;
    });
  };

  // ESC tuşu ile kapatma
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    
    if (isOpen) {
      document.addEventListener('keydown', handleEsc);
      // Scroll'u engelle
      document.body.style.overflow = 'hidden';
    }
    
    return () => {
      document.removeEventListener('keydown', handleEsc);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 transition-opacity"
        onClick={onClose}
      />

      {/* Modal - Bottom Slide Up Drawer */}
      <div className="fixed inset-x-0 bottom-0 z-50 animate-slide-up">
        <div className="bg-gradient-to-br from-[#13111C] to-[#0D0B14] rounded-t-[28px] border-t border-x border-purple-500/30 shadow-2xl shadow-purple-900/50 max-h-[75vh] overflow-hidden flex flex-col">
          {/* Handle Bar */}
          <div className="flex justify-center pt-2.5 pb-1.5">
            <div className="w-10 h-1 bg-gray-600 rounded-full"></div>
          </div>

          {/* Header */}
          <div className="px-5 py-3 border-b border-purple-500/20 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              {/* AI Icon */}
              <div className="w-9 h-9 bg-gradient-to-br from-purple-600 to-purple-700 rounded-xl flex items-center justify-center">
                <svg className="w-4 h-4 text-yellow-300" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              </div>
              
              <div>
                <h3 className="text-white font-bold text-base">AI Analiz</h3>
                <p className="text-gray-400 text-[10px]">{homeTeam} - {awayTeam}</p>
              </div>
            </div>

            {/* Close Button */}
            <button
              onClick={onClose}
              className="w-7 h-7 bg-white/5 hover:bg-white/10 rounded-full flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4 text-gray-400" strokeWidth={2} />
            </button>
          </div>

          {/* Content - Scrollable */}
          <div className="flex-1 overflow-y-auto px-5 py-4">
            {/* Commentary Text */}
            <div className="space-y-3 text-gray-300 text-xs leading-relaxed">
              {commentary.split('\n\n').map((paragraph, idx) => {
                // İlk Yarı veya Maç Sonu Skor Beklentisi varsa özel stil
                const isScorePrediction = paragraph.includes('İlk Yarı Skor Beklentisi') || 
                                         paragraph.includes('Ilk Yari Skor Beklentisi') ||
                                         paragraph.includes('Maç Sonu Skor Beklentisi') ||
                                         paragraph.includes('Mac Sonu Skor Beklentisi');
                
                // **bold** markdown'ı işle
                const parts = paragraph.split(/(\*\*.*?\*\*)/g);
                
                // Özel card'lar için
                if (isScorePrediction) {
                  const isFirstHalf = paragraph.includes('İlk Yarı') || paragraph.includes('Ilk Yari');
                  return (
                    <div key={idx} className={`p-3 rounded-xl border ${
                      isFirstHalf 
                        ? 'bg-blue-500/10 border-blue-500/30' 
                        : 'bg-green-500/10 border-green-500/30'
                    }`}>
                      {parts.map((part, partIdx) => {
                        if (part.startsWith('**') && part.endsWith('**')) {
                          const boldText = part.slice(2, -2);
                          return (
                            <strong key={partIdx} className={`font-bold text-[13px] ${
                              isFirstHalf ? 'text-blue-400' : 'text-green-400'
                            }`}>
                              {highlightTeamNames(boldText)}
                            </strong>
                          );
                        }
                        return <span key={partIdx} className="text-white">{highlightTeamNames(part)}</span>;
                      })}
                    </div>
                  );
                }
                
                // Normal paragraflar
                return (
                  <p key={idx} className="text-left">
                    {parts.map((part, partIdx) => {
                      if (part.startsWith('**') && part.endsWith('**')) {
                        // Bold text - içindeki takım isimlerini de vurgula
                        const boldText = part.slice(2, -2);
                        return (
                          <strong key={partIdx} className="font-bold text-white text-[13px]">
                            {highlightTeamNames(boldText)}
                          </strong>
                        );
                      }
                      // Normal text - takım isimlerini vurgula
                      return <span key={partIdx}>{highlightTeamNames(part)}</span>;
                    })}
                  </p>
                );
              })}
            </div>

            {/* Footer Note */}
            <div className="mt-4 p-3 bg-purple-500/10 border border-purple-500/30 rounded-xl">
              <div className="flex items-start gap-2">
                <span className="text-purple-400 text-xs mt-0.5">ℹ️</span>
                <p className="text-gray-400 text-[10px] leading-relaxed">
                  Bu analiz, takımların istatistiksel verilerinin birbirleriyle etkileşimi değerlendirilerek oluşturulmuştur. 
                  Yalnızca bilgilendirme amaçlıdır, bahis tavsiyesi değildir.
                </p>
              </div>
            </div>
          </div>

          {/* Bottom Padding for iOS */}
          <div className="pb-4"></div>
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
