"""
Over 2.5 Goals Analyzer - BASİT SİSTEM (METOD 2 - OPTİMİZE + FİLTRELİ)
2.5 Üst tahminlerini analiz eder ve Supabase'e kaydeder

HESAPLAMA MANTIĞI (METOD 2 - Mantıklı Hesaplama):
- Ev sahibi beklenen = (home_attack + away_defense) / 2
- Deplasman beklenen = (away_attack + home_defense) / 2
- Toplam beklenen = ev_beklenen + deplasman_beklenen

FİLTRELEME KRİTERLERİ:
- En az bir takım 2.0+ gol atıyor VEYA 2.0+ gol yiyor (sezon veya form)
- Toplam beklenen gol >= 3.10 (optimize edilmiş minimum eşik)
- Form Attack Filtresi: Her iki takım da < 1.5 ise ELEME (Başarı: %77.4 → %80)
- Üç kategori (optimize edilmiş):
  * ELMAS (>=3.80): %87.5 başarı hedefi
  * ALTIN (>=3.35): %77.8 başarı hedefi
  * GÜMÜŞ (>=3.10): %74.1 başarı hedefi
- Ağırlık gösterimi: Hangi takımdan daha fazla gol bekliyoruz
"""

from datetime import datetime, timedelta
from supabase_sync import get_supabase_client


def calculate_avg_goals(matches):
    """Son maçlardan ortalama gol hesapla"""
    if not matches or len(matches) == 0:
        return {'for': 0, 'against': 0}
    
    total_for = 0
    total_against = 0
    
    for match in matches:
        total_for += match.get('score_home', 0)
        total_against += match.get('score_away', 0)
    
    count = len(matches)
    return {
        'for': total_for / count,
        'against': total_against / count
    }


def analyze_simple_attack_defense(match):
    """
    BASİT ANALİZ: Çok atan veya çok yiyen takımları bul
    
    Kriterler:
    1. En az bir takım 2.0+ gol atıyor VEYA 2.0+ gol yiyor
    2. Toplam beklenen >= 5.9
    
    Returns:
        None: Kriterlere uymuyor
        dict: Analiz sonucu
    """
    # Sezon verileri
    season_home_attack = match.get('season_home_attack', 0)
    season_home_defense = match.get('season_home_defense', 0)
    season_away_attack = match.get('season_away_attack', 0)
    season_away_defense = match.get('season_away_defense', 0)
    
    # Form verileri
    form_home = match.get('form_home', {})
    form_away = match.get('form_away', {})
    
    if not form_home or not form_away:
        return None
    
    home_avg = calculate_avg_goals(form_home.get('matches', [])[:5])
    away_avg = calculate_avg_goals(form_away.get('matches', [])[:5])
    
    # FİLTRE: Form Attack kontrolü (her iki takım da < 1.5 ise ELEME)
    form_home_attack = home_avg['for']
    form_away_attack = away_avg['for']
    
    if form_home_attack < 1.5 and form_away_attack < 1.5:
        return None  # Her iki takım da zayıf formda, eleme
    
    # Kriter 1: En az bir takım çok atan (2.0+) VEYA çok yiyen (2.0+)
    cok_atan = (season_home_attack >= 2.0 or season_away_attack >= 2.0 or 
                home_avg['for'] >= 2.0 or away_avg['for'] >= 2.0)
    
    cok_yiyen = (season_home_defense >= 2.0 or season_away_defense >= 2.0 or 
                 home_avg['against'] >= 2.0 or away_avg['against'] >= 2.0)
    
    if not (cok_atan or cok_yiyen):
        return None
    
    # METOD 2: Mantıklı hesaplama
    # Ev sahibinden beklenen: (Ev attack + Deplasman defense) / 2
    ev_beklenen = (season_home_attack + season_away_defense) / 2
    # Deplasmandan beklenen: (Deplasman attack + Ev defense) / 2
    depl_beklenen = (season_away_attack + season_home_defense) / 2
    # Toplam beklenen gol
    toplam_beklenen = ev_beklenen + depl_beklenen
    
    # Kriter 2: Toplam >= 3.10 (optimize edilmiş minimum eşik)
    if toplam_beklenen < 3.10:
        return None
    
    # Kategori belirle (Optimize edilmiş eşikler)
    # GÜMÜŞ: 28 maç, %74.1 | ALTIN: 18 maç, %77.8 | ELMAS: 8 maç, %87.5
    if toplam_beklenen >= 3.80:
        category = 'elmas'
        confidence = 85
    elif toplam_beklenen >= 3.35:
        category = 'altin'
        confidence = 75
    else:
        category = 'gumus'
        confidence = 65
    
    if ev_beklenen > depl_beklenen + 0.3:
        weight_info = f"⚡ EV AĞIRLIKLI (Ev:{ev_beklenen:.2f} > Depl:{depl_beklenen:.2f})"
    elif depl_beklenen > ev_beklenen + 0.3:
        weight_info = f"⚡ DEPLASMAN AĞIRLIKLI (Depl:{depl_beklenen:.2f} > Ev:{ev_beklenen:.2f})"
    else:
        weight_info = f"⚖️ DENGELİ (Ev:{ev_beklenen:.2f} ≈ Depl:{depl_beklenen:.2f})"
    
    # Analiz nedenleri
    reasons = [
        f"Toplam Beklenen: {toplam_beklenen:.2f} >= 3.10 ✓",
        f"Kategori: {category.upper()} ({confidence}% güven)",
        weight_info
    ]
    
    if cok_atan:
        reasons.append("✓ En az bir takım 2.0+ gol atıyor")
    if cok_yiyen:
        reasons.append("✓ En az bir takım 2.0+ gol yiyor")
    
    return {
        'category': category,
        'confidence_score': confidence,
        'expected_total': round(toplam_beklenen, 2),
        'expected_home': round(ev_beklenen, 2),
        'expected_away': round(depl_beklenen, 2),
        'weight_info': weight_info,
        'reasons': reasons
    }


def generate_ai_commentary(match_data, analysis):
    """2.5 Üst için AI yorumu oluştur"""
    home_team = match_data.get('home_team', 'Ev sahibi')
    away_team = match_data.get('away_team', 'Deplasman')
    category = analysis['category'].upper()
    expected = analysis['expected_total']
    confidence = analysis['confidence_score']
    weight_info = analysis['weight_info']
    
    commentary = f"**{category} KATEGORİ - 2.5 Üst Analizi**\n\n"
    
    # Güven seviyesi
    if confidence >= 80:
        commentary += f"🔥 **Yüksek Güven:** Bu maç {category} kategorisinde güçlü kriterlerle eşleşiyor.\n\n"
    elif confidence >= 70:
        commentary += f"✅ **Orta Güven:** Bu maç {category} kategorisinde dengeli kriterlerle eşleşiyor.\n\n"
    else:
        commentary += f"⚠️ **Temel Güven:** Bu maç {category} kategorisinde minimum kriterlerle eşleşiyor.\n\n"
    
    # Beklenen gol analizi
    commentary += f"**Beklenen Toplam Gol:** {expected:.2f}\n"
    commentary += f"**Ağırlık:** {weight_info}\n\n"
    
    if expected >= 7.5:
        commentary += f"{home_team} ve {away_team} arasındaki bu karşılaşmada çok yüksek tempolu, gollü bir maç bekleniyor. "
        commentary += f"Her iki takım da hem saldırıda etkili hem de savunmada açık veriyor.\n\n"
    elif expected >= 6.5:
        commentary += f"{home_team} ve {away_team} maçında yüksek tempolu bir karşılaşma öngörülüyor. "
        commentary += f"Takımlar gol atmaya ve gol yemeye meyilli.\n\n"
    else:
        commentary += f"{home_team} ve {away_team} maçında orta-yüksek tempolu bir karşılaşma bekleniyor. "
        commentary += f"En az bir takım çok gol atıyor veya yiyor.\n\n"
    
    # Kriterleri listele
    commentary += "**Karşılanan Kriterler:**\n"
    for reason in analysis['reasons']:
        commentary += f"• {reason}\n"
    
    return commentary


def analyze_all_matches():
    """
    Tüm maçları basit sistemle analiz et ve Supabase'e kaydet
    """
    print("\n" + "="*80)
    print("🎯 2.5 ÜST ANALİZİ BAŞLATILIYOR (BASİT SİSTEM)")
    print("="*80)
    
    try:
        supabase = get_supabase_client()
        
        # 🗑️ CLEANUP: Bugün+Yarın tahminleri sil (yeniden oluşturacağız)
        try:
            today = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
            tomorrow = today + timedelta(days=1)
            day_after = today + timedelta(days=2)
            
            print(f"🗑️  Bugün+Yarın tahminleri temizleniyor...")
            
            # Bugün ve yarının tahminlerini sil
            delete_result = supabase.table('over_25_predictions')\
                .delete()\
                .gte('match_datetime', today.isoformat())\
                .lt('match_datetime', day_after.isoformat())\
                .execute()
            
            print(f"   ✅ Bugün+yarın tahminleri temizlendi")
            
            # Eski tahminleri de sil (geçmiş tarihler)
            old_delete = supabase.table('over_25_predictions')\
                .delete()\
                .lt('match_datetime', today.isoformat())\
                .execute()
            
            print(f"   ✅ Eski tahminler temizlendi")
        
        except Exception as e:
            print(f"   ⚠️ Temizlik hatası: {e}")
        
        # Tüm gelecek maçları çek
        print("📊 Tüm gelecek maçlar analiz ediliyor...")
        
        # 1. future_matches'ten tüm maçları çek (oranlarla birlikte)
        future_response = supabase.table('future_matches')\
            .select('match_uuid, home_team, away_team, league, datetime, odd_over_15, odd_under_15, odd_over_25, odd_under_25, odd_over_35, odd_under_35, odd_over_45, odd_under_45')\
            .execute()
        
        if not future_response.data:
            print("⚠️ future_matches tablosu boş")
            return {'success': False, 'message': 'Maç bulunamadı'}
        
        print(f"📊 Toplam {len(future_response.data)} gelecek maç bulundu")
        
        # 2. match_details'ten detayları çek
        response = supabase.table('match_details')\
            .select('*')\
            .execute()
        
        # match_uuid ile match_details mapping oluştur
        details_map = {}
        if response.data:
            for detail in response.data:
                match_uuid = detail.get('match_uuid')
                if match_uuid:
                    details_map[match_uuid] = detail
        
        # future_matches ile match_details'i birleştir
        matches = []
        for fm in future_response.data:
            match_uuid = fm['match_uuid']
            if match_uuid in details_map:
                match_data = details_map[match_uuid].copy()
                match_data['league'] = fm['league']
                
                # Gol oranlarını ekle
                match_data['odd_over_15'] = fm.get('odd_over_15')
                match_data['odd_under_15'] = fm.get('odd_under_15')
                match_data['odd_over_25'] = fm.get('odd_over_25')
                match_data['odd_under_25'] = fm.get('odd_under_25')
                match_data['odd_over_35'] = fm.get('odd_over_35')
                match_data['odd_under_35'] = fm.get('odd_under_35')
                match_data['odd_over_45'] = fm.get('odd_over_45')
                match_data['odd_under_45'] = fm.get('odd_under_45')
                
                # Tarih formatını PostgreSQL için çevir: DD.MM.YYYY HH:MM -> YYYY-MM-DD HH:MM:SS
                datetime_str = fm['datetime']
                try:
                    # "13.12.2024 18:45" (Türkiye saati) -> datetime object
                    parts = datetime_str.split(' ')
                    date_part, time_part = parts[0], parts[1]
                    day, month, year = date_part.split('.')
                    hour, minute = time_part.split(':')
                    
                    # Türkiye saati olarak datetime object oluştur
                    turkey_dt = datetime(int(year), int(month), int(day), int(hour), int(minute))
                    
                    # UTC'ye çevir (-3 saat)
                    utc_dt = turkey_dt - timedelta(hours=3)
                    
                    # PostgreSQL formatına çevir: YYYY-MM-DD HH:MM:SS (UTC)
                    match_data['match_datetime'] = utc_dt.strftime('%Y-%m-%d %H:%M:%S')
                except:
                    # Parse hatası varsa orijinali kullan
                    match_data['match_datetime'] = datetime_str
                
                matches.append(match_data)
        
        print(f"📊 {len(matches)} maç analiz edilecek\n")
        
        # Kategorilere göre maçları topla
        predictions = {
            'elmas': [],
            'altin': [],
            'gumus': []
        }
        
        for match in matches:
            home_team = match.get('home_team')
            away_team = match.get('away_team')
            
            print(f"🔍 {home_team} vs {away_team}")
            
            # Basit analizi çalıştır
            analysis = analyze_simple_attack_defense(match)
            
            if analysis:
                category = analysis['category']
                confidence = analysis['confidence_score']
                expected = analysis['expected_total']
                
                if category == 'elmas':
                    print(f"   💎 ELMAS: {confidence}% güven, Beklenen: {expected:.2f}")
                elif category == 'altin':
                    print(f"   🥇 ALTIN: {confidence}% güven, Beklenen: {expected:.2f}")
                else:
                    print(f"   🥈 GÜMÜŞ: {confidence}% güven, Beklenen: {expected:.2f}")
                
                predictions[category].append({
                    'match': match,
                    'analysis': analysis
                })
            else:
                print(f"   ❌ Kriterlere uymuyor")
            
            print()
        
        # Supabase'e kaydet
        saved_counts = {'elmas': 0, 'altin': 0, 'gumus': 0}
        
        for category, matches_list in predictions.items():
            if not matches_list:
                continue
            
            print(f"\n💾 {category.upper()} kategorisi kaydediliyor...")
            
            for item in matches_list:
                match = item['match']
                analysis = item['analysis']
                
                # AI yorumu oluştur
                ai_commentary = generate_ai_commentary(match, analysis)
                
                # Form verilerini hesapla
                form_home = match.get('form_home', {})
                form_away = match.get('form_away', {})
                
                home_avg = calculate_avg_goals(form_home.get('matches', [])[:5]) if form_home else {'for': 0, 'against': 0}
                away_avg = calculate_avg_goals(form_away.get('matches', [])[:5]) if form_away else {'for': 0, 'against': 0}
                
                # Kayıt verisi hazırla
                match_uuid = match.get('match_uuid')
                league_name = match.get('league', 'Bilinmeyen')
                
                record = {
                    'match_id': match_uuid,
                    'home_team': match.get('home_team'),
                    'away_team': match.get('away_team'),
                    'league_name': league_name,
                    'match_datetime': match.get('match_datetime'),
                    'prediction_mode': category,
                    'category': category,  # Yeni kolon
                    'weight_info': analysis['weight_info'],  # Yeni kolon
                    'season_home_attack': match.get('season_home_attack', 0),
                    'season_home_defense': match.get('season_home_defense', 0),
                    'season_away_attack': match.get('season_away_attack', 0),
                    'season_away_defense': match.get('season_away_defense', 0),
                    'form_home_attack': round(home_avg['for'], 2),
                    'form_home_defense': round(home_avg['against'], 2),
                    'form_away_attack': round(away_avg['for'], 2),
                    'form_away_defense': round(away_avg['against'], 2),
                    'home_btts': form_home.get('btts', 0) if form_home else 0,
                    'away_btts': form_away.get('btts', 0) if form_away else 0,
                    'home_over_25': form_home.get('over_25', 0) if form_home else 0,
                    'away_over_25': form_away.get('over_25', 0) if form_away else 0,
                    'expected_home_goals': analysis['expected_home'],
                    'expected_away_goals': analysis['expected_away'],
                    'expected_total_goals': analysis['expected_total'],
                    'confidence_score': analysis['confidence_score'],
                    'analysis_reasons': analysis['reasons'],
                    'ai_commentary': ai_commentary,
                    # Gol oranları (future_matches'ten al)
                    'odd_over_15': match.get('odd_over_15'),
                    'odd_under_15': match.get('odd_under_15'),
                    'odd_over_25': match.get('odd_over_25'),
                    'odd_under_25': match.get('odd_under_25'),
                    'odd_over_35': match.get('odd_over_35'),
                    'odd_under_35': match.get('odd_under_35'),
                    'odd_over_45': match.get('odd_over_45'),
                    'odd_under_45': match.get('odd_under_45')
                }
                
                # Upsert (insert or update)
                try:
                    supabase.table('over_25_predictions')\
                        .upsert(record, on_conflict='match_id,prediction_mode')\
                        .execute()
                    saved_counts[category] += 1
                except Exception as e:
                    print(f"   ❌ Kayıt hatası: {e}")
        
        # Gerçek kayıt sayılarını Supabase'den kontrol et
        print("\n📊 Supabase'deki gerçek kayıt sayıları kontrol ediliyor...")
        try:
            elmas_count = supabase.table('over_25_predictions').select('*', count='exact').eq('prediction_mode', 'elmas').execute()
            altin_count = supabase.table('over_25_predictions').select('*', count='exact').eq('prediction_mode', 'altin').execute()
            gumus_count = supabase.table('over_25_predictions').select('*', count='exact').eq('prediction_mode', 'gumus').execute()
            
            real_elmas = elmas_count.count
            real_altin = altin_count.count
            real_gumus = gumus_count.count
            real_total = real_elmas + real_altin + real_gumus
        except:
            # Fallback: upsert edilen sayıları kullan
            real_elmas = saved_counts['elmas']
            real_altin = saved_counts['altin']
            real_gumus = saved_counts['gumus']
            real_total = sum(saved_counts.values())
        
        print("\n" + "="*80)
        print(f"✅ TAMAMLANDI")
        print(f"💎 ELMAS: {len(predictions['elmas'])} maç analiz edildi → {real_elmas} kayıt (Supabase)")
        print(f"🥇 ALTIN: {len(predictions['altin'])} maç analiz edildi → {real_altin} kayıt (Supabase)")
        print(f"🥈 GÜMÜŞ: {len(predictions['gumus'])} maç analiz edildi → {real_gumus} kayıt (Supabase)")
        print(f"💾 Toplam {real_total} benzersiz tahmin kaydedildi")
        print("="*80 + "\n")
        
        return {
            'success': True,
            'predictions': predictions,
            'total_saved': real_total,
            'saved_counts': {'elmas': real_elmas, 'altin': real_altin, 'gumus': real_gumus}
        }
        
    except Exception as e:
        print(f"\n❌ HATA: {e}\n")
        import traceback
        traceback.print_exc()
        return {'success': False, 'error': str(e)}


if __name__ == '__main__':
    import sys
    import os
    
    # Windows Unicode fix
    os.system('chcp 65001 > nul')
    if sys.platform == 'win32':
        import codecs
        sys.stdout = codecs.getwriter('utf-8')(sys.stdout.buffer, 'strict')
        sys.stderr = codecs.getwriter('utf-8')(sys.stderr.buffer, 'strict')
    
    analyze_all_matches()
