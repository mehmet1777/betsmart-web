"""
Match Details'i Supabase'e kaydet
"""
from supabase_sync import get_supabase_client
from match_details_api import fetch_match_details
from datetime import datetime

def sync_match_details_to_supabase(match_uuid, force_update=False):
    """
    Tek bir maçın detaylarını Supabase'e kaydet
    
    Args:
        match_uuid: Maçın UUID'si
        force_update: True ise mevcut kayıt varsa güncelle
        
    Returns:
        (success: bool, error: str or None)
    """
    try:
        from supabase_sync import get_supabase_client
        client = get_supabase_client()
        
        # API'den çek (artık duplicate kontrol yok, missing_uuids'te zaten sadece eksikler var)
        success, data, error = fetch_match_details(match_uuid)
        
        if not success:
            return (False, error)
        
        # Supabase'e kaydet
        record = {
            'match_uuid': data['match_uuid'],
            'home_team': data['home_team'],
            'away_team': data['away_team'],
            'match_datetime': data['match_datetime'],
            'h2h_data': data['h2h_data'],
            'form_home': data['form_home'],
            'form_away': data['form_away'],
            # 🆕 Sezon istatistikleri
            'season_home_attack': data.get('season_home_attack', 0),
            'season_home_defense': data.get('season_home_defense', 0),
            'season_away_attack': data.get('season_away_attack', 0),
            'season_away_defense': data.get('season_away_defense', 0),
            'season_expected_home': data.get('season_expected_home', 0),
            'season_expected_away': data.get('season_expected_away', 0),
            'season_expected_total': data.get('season_expected_total', 0),
            'fetched_at': datetime.now().isoformat()
        }
        
        # Upsert (insert or update)
        result = client.table('match_details').upsert(
            record,
            on_conflict='match_uuid'
        ).execute()
        
        return (True, None)  # Success
        
    except Exception as e:
        return (False, str(e))


def sync_multiple_matches(match_uuids, max_workers=2):
    """
    Birden fazla maçın detaylarını çek (paralel)
    
    Args:
        match_uuids: UUID listesi
        max_workers: Paralel thread sayısı
        
    Returns:
        (success_count: int, error_count: int)
    """
    import concurrent.futures
    
    # ÖNCELİKLE: Supabase'de hangi UUID'ler VAR, bir kerede öğren
    try:
        from supabase_sync import get_supabase_client
        client = get_supabase_client()
        
        # TÜM kayıtları çek (limit yok)
        all_existing_uuids = set()
        offset = 0
        batch_size = 1000
        
        while True:
            result = client.table('match_details').select('match_uuid').range(offset, offset + batch_size - 1).execute()
            if not result.data:
                break
            all_existing_uuids.update({item['match_uuid'] for item in result.data if item.get('match_uuid')})
            if len(result.data) < batch_size:
                break
            offset += batch_size
        
        existing_uuids = all_existing_uuids
        print(f"📦 Supabase'de {len(existing_uuids)} maç detayı mevcut")
    except Exception as e:
        print(f"⚠️  Supabase kontrol hatası: {e}, devam ediliyor...")
        existing_uuids = set()
    
    # Sadece olmayanları çek
    missing_uuids = [uuid for uuid in match_uuids if uuid not in existing_uuids]
    skipped_count = len(match_uuids) - len(missing_uuids)
    
    total = len(missing_uuids)
    print(f"\n📊 Toplam: {len(match_uuids)} maç")
    print(f"   ✅ Mevcut (skip): {skipped_count}")
    print(f"   📡 Çekilecek: {total}")
    print(f"⚡ {max_workers} thread paralel çalışacak")
    print("="*80)
    
    if total == 0:
        print("✨ Tüm maçların detayı mevcut!")
        return (0, 0)
    
    success_count = 0
    error_count = 0
    completed = 0
    
    with concurrent.futures.ThreadPoolExecutor(max_workers=max_workers) as executor:
        futures = {
            executor.submit(sync_match_details_to_supabase, uuid, force_update=False): uuid 
            for uuid in missing_uuids  # Sadece eksik olanlar
        }
        
        for future in concurrent.futures.as_completed(futures):
            uuid = futures[future]
            completed += 1
            progress = (completed / total) * 100
            
            try:
                success, error = future.result()
                if success:
                    success_count += 1
                else:
                    error_count += 1
                    # Hata detayını logla
                    if error:
                        print(f"      Hata: {error[:60]}")
                    
                # Progress göster
                print(f"[{completed}/{total}] %{progress:.1f} | ✅ {success_count} | ❌ {error_count}")
                
            except Exception as e:
                error_count += 1
                print(f"[{completed}/{total}] %{progress:.1f} | ❌ Thread hatası: {str(e)[:50]}")
    
    print("="*80)
    print(f"✅ Yeni eklenen: {success_count}")
    print(f"❌ Hatalı: {error_count}")
    
    return (success_count, error_count)


# Test
if __name__ == '__main__':
    # Test UUID
    test_uuid = "7tto7hbwd8o4wifwovvhbk1zo"
    
    print("MATCH DETAILS SYNC TEST")
    print("="*80)
    
    success, error = sync_match_details_to_supabase(test_uuid, force_update=True)
    
    if success:
        print("\n✅ Test başarılı! Supabase'de kontrol edin:")
        print("   https://supabase.com/dashboard/project/.../editor")
    else:
        print(f"\n❌ Test başarısız: {error}")
