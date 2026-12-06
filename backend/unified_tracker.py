"""
Unified Tracker - Tüm tracker'ları tek terminalde çalıştırır
- Odds Tracker (10 dakikada bir)
- Match Details Tracker (10 dakikada bir)
"""
import threading
import time
import schedule
from datetime import datetime, timedelta
from colorama import init, Fore, Style
import os

# Colorama başlat
init()

# Lock file path
LOCK_FILE = os.path.join(os.path.dirname(__file__), '.match_details_lock')

def print_with_prefix(prefix, message, color=Fore.WHITE):
    """Prefix ile renkli log"""
    timestamp = datetime.now().strftime('%H:%M:%S')
    print(f"{color}[{timestamp}] [{prefix}]{Style.RESET_ALL} {message}")

def is_match_details_running():
    """Match details çalışıyor mu kontrol et"""
    if os.path.exists(LOCK_FILE):
        # Lock file varsa, ne kadar süredir var kontrol et
        try:
            lock_time = os.path.getmtime(LOCK_FILE)
            elapsed = time.time() - lock_time
            # 30 dakikadan eskiyse lock'u sil (stuck olmuş demektir)
            if elapsed > 1800:  # 30 dakika
                print_with_prefix("DETAILS", "⚠️ Eski lock dosyası siliniyor (30dk+)", Fore.YELLOW)
                os.remove(LOCK_FILE)
                return False
            return True
        except:
            return False
    return False

def create_lock():
    """Lock file oluştur"""
    try:
        with open(LOCK_FILE, 'w') as f:
            f.write(str(datetime.now()))
    except:
        pass

def remove_lock():
    """Lock file sil"""
    try:
        if os.path.exists(LOCK_FILE):
            os.remove(LOCK_FILE)
    except:
        pass

# ============================================================================
# ODDS TRACKER
# ============================================================================
def check_odds_changes():
    """Oran değişikliklerini kontrol et"""
    try:
        from odds_tracker import check_odds_changes as check_odds
        check_odds()
    except Exception as e:
        print_with_prefix("ODDS", f"Hata: {e}", Fore.RED)

# ============================================================================
# MATCH DETAILS TRACKER
# ============================================================================
def check_match_details():
    """Maç detaylarını kontrol et ve sonrasında skor + 2.5 üst tahminlerini çalıştır"""
    # Lock kontrolü
    if is_match_details_running():
        print_with_prefix("DETAILS", "⏭️ Atlandı (başka bir process çalışıyor)", Fore.YELLOW)
        return
    
    create_lock()
    
    try:
        from match_details_tracker import check_and_fetch_match_details
        print_with_prefix("DETAILS", "Maç detayları çekiliyor...", Fore.YELLOW)
        check_and_fetch_match_details()
        print_with_prefix("DETAILS", "✅ Maç detayları tamamlandı", Fore.GREEN)
        
        # Detaylar başarılı olduysa, skor ve 2.5 üst tahminlerini güncelle
        print()
        print_with_prefix("SCORE", "⚡ Maç detayları hazır, skor tahminleri oluşturuluyor...", Fore.MAGENTA)
        run_score_analyzer()
        
        print()
        print_with_prefix("2.5 ÜST", "⚡ Maç detayları hazır, 2.5 üst tahminleri oluşturuluyor...", Fore.CYAN)
        run_over_25_analyzer()
        
    except Exception as e:
        print_with_prefix("DETAILS", f"Hata: {e}", Fore.RED)
        print_with_prefix("SCORE", "⚠️ Maç detayları başarısız, skor tahmini atlandı", Fore.YELLOW)
        print_with_prefix("2.5 ÜST", "⚠️ Maç detayları başarısız, 2.5 üst atlandı", Fore.YELLOW)
    finally:
        remove_lock()

# ============================================================================
# SCORE PREDICTION ANALYZER
# ============================================================================
def run_score_analyzer():
    """Skor tahminlerini analiz et ve JSON'a kaydet"""
    try:
        print_with_prefix("SCORE", "Skor tahminleri analiz ediliyor...", Fore.MAGENTA)
        from score_prediction_analyzer import analyze_all_matches
        result = analyze_all_matches()
        print_with_prefix("SCORE", f"✅ {result['predictions'].__len__()} tahmin kaydedildi", Fore.GREEN)
    except Exception as e:
        print_with_prefix("SCORE", f"Hata: {e}", Fore.RED)

# ============================================================================
# OVER 2.5 GOALS ANALYZER
# ============================================================================
def run_over_25_analyzer():
    """2.5 Üst tahminlerini analiz et ve Supabase'e kaydet"""
    try:
        print_with_prefix("2.5 ÜST", "2.5 Üst tahminleri analiz ediliyor...", Fore.CYAN)
        from over_25_analyzer import analyze_all_matches as analyze_over_25
        result = analyze_over_25()
        
        if result.get('success'):
            total = result.get('total_saved', 0)
            print_with_prefix("2.5 ÜST", f"✅ {total} tahmin kaydedildi", Fore.GREEN)
        else:
            print_with_prefix("2.5 ÜST", f"⚠️ {result.get('message', 'Hata')}", Fore.YELLOW)
    except Exception as e:
        print_with_prefix("2.5 ÜST", f"Hata: {e}", Fore.RED)

# ============================================================================
# SCHEDULER
# ============================================================================
def run_unified_tracker():
    """Birleşik tracker - her ikisini de çalıştır"""
    print("=" * 80)
    print(f"{Fore.CYAN}🚀 BetSmart Tracking System{Style.RESET_ALL}")
    print("=" * 80)
    print(f"{Fore.YELLOW}📊 Oran Takip:{Style.RESET_ALL} Her 60 dakikada bir")
    print(f"{Fore.YELLOW}📊 Maç Detay:{Style.RESET_ALL} Her 60 dakikada bir")
    print(f"{Fore.YELLOW}⚡ Skor Tahmin:{Style.RESET_ALL} Maç detayları tamamlandıktan sonra otomatik")
    print(f"{Fore.YELLOW}⚡ 2.5 Üst:{Style.RESET_ALL} Maç detayları tamamlandıktan sonra otomatik")
    print()
    now = datetime.now()
    print(f"{Fore.GREEN}⏱️  Başlangıç:{Style.RESET_ALL} {now.strftime('%d.%m.%Y %H:%M:%S')}")
    print(f"{Fore.CYAN}🕐 İlk çalışma:{Style.RESET_ALL} {(now + timedelta(minutes=60)).strftime('%H:%M')}")
    print()
    print(f"{Fore.RED}🛑 Durdurmak için Ctrl+C{Style.RESET_ALL}")
    print("=" * 80)
    print()
    
    # Schedule: Oran ve Detay 60dk (Skor + 2.5 Üst detaylardan sonra otomatik)
    schedule.every(60).minutes.do(check_odds_changes)
    schedule.every(60).minutes.do(check_match_details)  # Bu içinde skor + 2.5 üst de çalışacak
    
    # Sonsuz döngü
    try:
        while True:
            schedule.run_pending()
            time.sleep(60)  # Her dakika kontrol et
    except KeyboardInterrupt:
        print()
        print("=" * 80)
        print(f"{Fore.RED}🛑 Tracking System durduruldu{Style.RESET_ALL}")
        print("=" * 80)

if __name__ == '__main__':
    run_unified_tracker()
