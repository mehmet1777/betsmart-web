"""
Supabase Cloud Database Sync Module
Desktop uygulamasından Supabase'e maç verilerini senkronize eder
"""

import os
from supabase import create_client, Client
from dotenv import load_dotenv
from typing import List, Dict

# .env dosyasını yükle
load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

def get_supabase_client(use_service_role=False) -> Client:
    """
    Supabase client oluştur
    
    Args:
        use_service_role: True ise service_role_key kullan (RLS bypass)
    """
    if not SUPABASE_URL:
        raise ValueError("SUPABASE_URL .env dosyasında tanımlı olmalı!")
    
    if use_service_role:
        if not SUPABASE_SERVICE_ROLE_KEY:
            raise ValueError("SUPABASE_SERVICE_ROLE_KEY .env dosyasında tanımlı olmalı!")
        return create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
    else:
        if not SUPABASE_KEY:
            raise ValueError("SUPABASE_KEY .env dosyasında tanımlı olmalı!")
        return create_client(SUPABASE_URL, SUPABASE_KEY)

def clean_old_matches():
    """
    Bugünden ve yarından önceki tüm maçları + bugünün başlamış maçlarını Supabase'den sil
    """
    try:
        from datetime import datetime, timedelta, timezone
        supabase: Client = get_supabase_client()
        
        turkey_timezone = timezone(timedelta(hours=3))
        now = datetime.now(turkey_timezone).replace(tzinfo=None)
        today = now.replace(hour=0, minute=0, second=0, microsecond=0)
        tomorrow = today + timedelta(days=1)
        day_after = today + timedelta(days=2)
        
        print(f"\n🗑️  Eski maçlar temizleniyor...")
        print(f"   📅 Şu an: {now.strftime('%d.%m.%Y %H:%M')}")
        print(f"   🎯 Tutulacak: Bugün ({today.strftime('%d.%m.%Y')}) ve yarın ({tomorrow.strftime('%d.%m.%Y')})")
        
        # Tüm maçları çek
        all_matches = supabase.table('future_matches').select('id,datetime').execute()
        
        deleted_count = 0
        for match in all_matches.data:
            try:
                match_datetime_str = match['datetime']

                # Supabase kayıtları UTC ISO biçiminde de gelebilir.
                if len(match_datetime_str) >= 10 and match_datetime_str[4] == '-' and match_datetime_str[7] == '-':
                    parsed = datetime.fromisoformat(match_datetime_str.replace('Z', '+00:00'))
                    if parsed.tzinfo is None:
                        parsed = parsed.replace(tzinfo=timezone.utc)
                    match_datetime = parsed.astimezone(turkey_timezone).replace(tzinfo=None)
                    if match_datetime < today or match_datetime >= day_after:
                        supabase.table('future_matches').delete().eq('id', match['id']).execute()
                        deleted_count += 1
                    continue
                
                # Slash formatını atla (bozuk veri)
                if '/' in match_datetime_str:
                    supabase.table('future_matches').delete().eq('id', match['id']).execute()
                    deleted_count += 1
                    continue
                
                # Parse et: "21.11.2026 04:00"
                parts = match_datetime_str.split(' ')
                if len(parts) != 2:
                    supabase.table('future_matches').delete().eq('id', match['id']).execute()
                    deleted_count += 1
                    continue
                
                date_part = parts[0]
                time_part = parts[1]
                
                date_parts = date_part.split('.')
                time_parts = time_part.split(':')
                
                if len(date_parts) != 3 or len(time_parts) != 2:
                    supabase.table('future_matches').delete().eq('id', match['id']).execute()
                    deleted_count += 1
                    continue
                
                day = int(date_parts[0])
                month = int(date_parts[1])
                year = int(date_parts[2])
                hour = int(time_parts[0])
                minute = int(time_parts[1])
                
                match_datetime = datetime(year, month, day, hour, minute)
                
                # Bugünden önceki maçları sil
                if match_datetime < today:
                    supabase.table('future_matches').delete().eq('id', match['id']).execute()
                    deleted_count += 1
                    continue
                
                # Yarından sonraki maçları sil (sadece bugün + yarın kalsın)
                if match_datetime >= day_after:
                    supabase.table('future_matches').delete().eq('id', match['id']).execute()
                    deleted_count += 1
                    continue
                    
            except Exception as e:
                # Parse edilemeyen maçları da sil (bozuk veri)
                try:
                    supabase.table('future_matches').delete().eq('id', match['id']).execute()
                    deleted_count += 1
                except:
                    pass
        
        if deleted_count > 0:
            print(f"✅ {deleted_count} eski/ileri tarihli maç temizlendi")
        else:
            print(f"✅ Temizlenecek maç yok")
        
        return deleted_count
        
    except Exception as e:
        print(f"⚠️  Temizlik hatası: {e}")
        return 0


def sync_matches_to_supabase(matches: List[Dict]) -> tuple:
    """
    Maçları Supabase'e senkronize et
    
    Args:
        matches: Maç listesi (dict formatında)
    
    Returns:
        (success_count, error_count, cleanup_count) tuple
    """
    try:
        supabase: Client = get_supabase_client()
        success_count = 0
        error_count = 0
        
        # Önce eski maçları temizle
        cleanup_count = clean_old_matches()
        
        print(f"\n🔄 Supabase'e {len(matches)} maç gönderiliyor...")
        print("=" * 50)
        
        # APPEND MODE: Eski maçları silme, sadece yeni ekle
        # Duplicate maçları önlemek için: datetime+home_team+away_team unique olmalı
        
        # Yeni maçları ekle (upsert kullan - varsa güncelle, yoksa ekle)
        for match in matches:
            try:
                # Tarih formatını PostgreSQL için çevir: DD.MM.YYYY HH:MM -> YYYY-MM-DD HH:MM:SS
                datetime_str = match['datetime']
                try:
                    from datetime import datetime as dt, timedelta
                    # "13.12.2024 18:45" (Türkiye saati) -> datetime object
                    parts = datetime_str.split(' ')
                    date_part, time_part = parts[0], parts[1]
                    day, month, year = date_part.split('.')
                    hour, minute = time_part.split(':')
                    
                    # Türkiye saati olarak datetime object oluştur
                    turkey_dt = dt(int(year), int(month), int(day), int(hour), int(minute))
                    
                    # UTC'ye çevir (-3 saat)
                    utc_dt = turkey_dt - timedelta(hours=3)
                    
                    # PostgreSQL formatına çevir: YYYY-MM-DD HH:MM:SS (UTC)
                    postgres_datetime = utc_dt.strftime('%Y-%m-%d %H:%M:%S')
                except:
                    # Parse hatası varsa orijinali kullan
                    postgres_datetime = datetime_str
                
                data = {
                    'datetime': postgres_datetime,
                    'home_team': match['home_team'],
                    'away_team': match['away_team'],
                    'league': match.get('league', ''),
                    'odd_1': float(match.get('odd_1') or 0),
                    'odd_x': float(match.get('odd_x') or 0),
                    'odd_2': float(match.get('odd_2') or 0),
                    'over_25': float(match.get('over_25') or 0),
                    'under_25': float(match.get('under_25') or 0),
                    'match_uuid': match.get('uuid', None)  # Match details için UUID
                }
                
                # Gol oranları - kolonlar varsa ekle
                try:
                    if match.get('odd_over_15'):
                        data['odd_over_15'] = float(match.get('odd_over_15') or 0)
                    if match.get('odd_under_15'):
                        data['odd_under_15'] = float(match.get('odd_under_15') or 0)
                    if match.get('odd_over_25'):
                        data['odd_over_25'] = float(match.get('odd_over_25') or 0)
                    if match.get('odd_under_25'):
                        data['odd_under_25'] = float(match.get('odd_under_25') or 0)
                    if match.get('odd_over_35'):
                        data['odd_over_35'] = float(match.get('odd_over_35') or 0)
                    if match.get('odd_under_35'):
                        data['odd_under_35'] = float(match.get('odd_under_35') or 0)
                    if match.get('odd_over_45'):
                        data['odd_over_45'] = float(match.get('odd_over_45') or 0)
                    if match.get('odd_under_45'):
                        data['odd_under_45'] = float(match.get('odd_under_45') or 0)
                except:
                    pass  # Kolonlar yoksa atla
                
                # UPSERT: Aynı datetime+home_team+away_team varsa güncelle, yoksa ekle
                supabase.table('future_matches').upsert(data, on_conflict='datetime,home_team,away_team').execute()
                success_count += 1
                
                if success_count % 10 == 0:
                    print(f"   📤 {success_count} maç yüklendi...")
                
            except Exception as e:
                error_count += 1
                print(f"❌ Hata: {match['home_team']} vs {match['away_team']} - {e}")
        
        print("=" * 50)
        print(f"✅ Supabase senkronizasyonu tamamlandı!")
        print(f"   🗑️  Temizlenen: {cleanup_count} eski maç")
        print(f"   📊 Başarılı: {success_count} maç")
        print(f"   ❌ Hata: {error_count} maç")
        
        return (success_count, error_count, cleanup_count)
        
    except Exception as e:
        print(f"❌ Supabase bağlantı hatası: {e}")
        import traceback
        traceback.print_exc()
        return (0, len(matches), 0)

def test_supabase_connection() -> bool:
    """Supabase bağlantısını test et"""
    try:
        supabase = get_supabase_client()
        result = supabase.table('future_matches').select("count", count='exact').execute()
        print(f"✅ Supabase bağlantısı başarılı! ({result.count} maç mevcut)")
        return True
    except Exception as e:
        print(f"❌ Supabase bağlantı hatası: {e}")
        return False

if __name__ == "__main__":
    # Test
    test_supabase_connection()
