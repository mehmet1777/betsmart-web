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
    """Maç detaylarını kontrol et ve sonrasında skor tahminlerini çalıştır"""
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
        
        # Detaylar başarılı olduysa, hemen skor tahminlerini güncelle
        print()
        print_with_prefix("SCORE", "⚡ Maç detayları hazır, skor tahminleri oluşturuluyor...", Fore.MAGENTA)
        run_score_analyzer()
        
    except Exception as e:
        print_with_prefix("DETAILS", f"Hata: {e}", Fore.RED)
        print_with_prefix("SCORE", "⚠️ Maç detayları başarısız, skor tahmini atlandı", Fore.YELLOW)
    finally:
        remove_lock()

# ============================================================================
# OLD PREDICTIONS CLEANER
# ============================================================================
def clean_old_predictions():
    """Supabase'deki önceki günlerin tahminlerini temizle"""
    try:
        from supabase_sync import get_supabase_client
        
        supabase = get_supabase_client()
        
        # Tüm tahminleri çek
        result = supabase.table('score_predictions').select('id,home_team,away_team,datetime').execute()
        
        now = datetime.now()
        today_date = now.strftime('%d.%m.%Y')  # Bugünün tarihi: 01.12.2026
        
        to_delete = []
        
        for pred in result.data:
            dt_str = pred.get('datetime', '')
            if not dt_str:
                continue
            
            try:
                # 30.11.2026 21:00 formatından tarihi al
                match_date = dt_str.split(' ')[0]  # 30.11.2026
                
                # Bugünden önceki bir tarihse sil
                if match_date != today_date:
                    # Tarihi parse edip kontrol et
                    day, month, year = match_date.split('.')
                    match_dt = datetime(int(year), int(month), int(day))
                    today_dt = datetime(now.year, now.month, now.day)
                    
                    if match_dt < today_dt:
                        to_delete.append({
                            'id': pred['id'],
                            'match': f"{pred['home_team']} - {pred['away_team']}",
                            'date': match_date
                        })
            except Exception as e:
                print_with_prefix("CLEAN", f"Parse hatası: {dt_str} - {e}", Fore.YELLOW)
        
        if to_delete:
            print_with_prefix("CLEAN", f"🗑️  {len(to_delete)} eski maç siliniyor (önceki günlerden)...", Fore.YELLOW)
            for item in to_delete:
                supabase.table('score_predictions').delete().eq('id', item['id']).execute()
                print_with_prefix("CLEAN", f"   ✓ {item['match']} ({item['date']})", Fore.CYAN)
            print_with_prefix("CLEAN", f"✅ {len(to_delete)} eski maç temizlendi", Fore.GREEN)
        else:
            print_with_prefix("CLEAN", f"✅ Eski maç yok (bugün: {today_date})", Fore.GREEN)
            
    except Exception as e:
        print_with_prefix("CLEAN", f"Hata: {e}", Fore.RED)

# ============================================================================
# SCORE PREDICTION ANALYZER
# ============================================================================
def run_score_analyzer():
    """Skor tahminlerini analiz et ve JSON'a kaydet"""
    try:
        # Önce eski maçları temizle
        clean_old_predictions()
        
        print_with_prefix("SCORE", "Skor tahminleri analiz ediliyor...", Fore.MAGENTA)
        from score_prediction_analyzer import analyze_all_matches
        result = analyze_all_matches()
        print_with_prefix("SCORE", f"✅ {result['predictions'].__len__()} tahmin kaydedildi", Fore.GREEN)
    except Exception as e:
        print_with_prefix("SCORE", f"Hata: {e}", Fore.RED)

# ============================================================================
# SCHEDULER
# ============================================================================
def run_unified_tracker():
    """Birleşik tracker - her ikisini de çalıştır"""
    print("=" * 80)
    print(f"{Fore.CYAN}🚀 BetSmart Tracking System{Style.RESET_ALL}")
    print("=" * 80)
    print(f"{Fore.YELLOW}📊 Oran Takip:{Style.RESET_ALL} Her 20 dakikada bir")
    print(f"{Fore.YELLOW}📊 Maç Detay:{Style.RESET_ALL} Her 20 dakikada bir")
    print(f"{Fore.YELLOW}⚡ Skor Tahmin:{Style.RESET_ALL} Maç detayları tamamlandıktan sonra otomatik")
    print()
    now = datetime.now()
    print(f"{Fore.GREEN}⏱️  Başlangıç:{Style.RESET_ALL} {now.strftime('%d.%m.%Y %H:%M:%S')}")
    print(f"{Fore.CYAN}🕐 İlk çalışma:{Style.RESET_ALL} {(now + timedelta(minutes=20)).strftime('%H:%M')}")
    print()
    print(f"{Fore.RED}🛑 Durdurmak için Ctrl+C{Style.RESET_ALL}")
    print("=" * 80)
    print()
    
    # Schedule: Oran ve Detay 20dk (Skor tahmin detaylardan sonra otomatik)
    schedule.every(20).minutes.do(check_odds_changes)
    schedule.every(20).minutes.do(check_match_details)  # Bu içinde skor tahmin de çalışacak
    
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
