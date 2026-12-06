"""
Over 2.5 Goals Analyzer
2.5 Üst tahminlerini analiz eder ve Supabase'e kaydeder

ÜÇ MOD:
1. ELMAS (en sıkı) - En güvenilir tahminler
2. ALTIN (orta) - Dengeli tahminler  
3. GÜMÜŞ (en geniş) - Daha fazla maç, daha düşük güven

Kriterler:
- E Kontrolü: Sezon saldırı/savunma >= 1.2
- D Kontrolü: BTTS >= 0.6, Sezon saldırı >= 1.5
- Beklenen gol: Hibrit hesaplama (Sezon %60 + Form %40)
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


def check_e_control(season_home_attack, season_home_defense, season_away_attack, season_away_defense):
    """E Kontrolü: Her iki takım da sezon ortalaması >= 1.2"""
    return (season_home_attack >= 1.2 and 
            season_home_defense >= 1.2 and 
            season_away_attack >= 1.2 and 
            season_away_defense >= 1.2)


def check_d_control(home_btts, away_btts, season_home_attack, season_away_attack):
    """D Kontrolü: BTTS >= 0.6 ve sezon saldırı >= 1.5"""
    return (home_btts >= 0.6 and 
            away_btts >= 0.6 and 
            season_home_attack >= 1.5 and 
            season_away_attack >= 1.5)


def analyze_gumus_mode(match_data):
    """
    GÜMÜŞ MOD (V1 - En Geniş)
    - E Kontrolü: Geçmeli
    - D Kontrolü: Geçmeli
    - Beklenen Gol: <= 7.5 (Sadece form)
    """
    form_home = match_data.get('form_home')
    form_away = match_data.get('form_away')
    
    if not form_home or not form_away:
        return None
    
    # Sezon verileri
    season_home_attack = match_data.get('season_home_attack', 0)
    season_home_defense = match_data.get('season_home_defense', 0)
    season_away_attack = match_data.get('season_away_attack', 0)
    season_away_defense = match_data.get('season_away_defense', 0)
    
    # E kontrolü
    if not check_e_control(season_home_attack, season_home_defense, 
                          season_away_attack, season_away_defense):
        return None
    
    # D kontrolü
    home_btts = form_home.get('btts', 0)
    away_btts = form_away.get('btts', 0)
    
    if not check_d_control(home_btts, away_btts, 
                          season_home_attack, season_away_attack):
        return None
    
    # Beklenen gol hesaplama (sadece form)
    home_avg = calculate_avg_goals(form_home.get('matches', [])[:5])
    away_avg = calculate_avg_goals(form_away.get('matches', [])[:5])
    expected_total = home_avg['for'] + away_avg['against'] + away_avg['for'] + home_avg['against']
    
    if expected_total > 7.5:
        return None
    
    # Geçti!
    return {
        'mode': 'gumus',
        'confidence_score': 60,
        'expected_total': round(expected_total, 2),
        'reasons': [
            f"E: Sezon saldırı/savunma >= 1.2 ✓",
            f"D: BTTS >= 0.6, Sezon saldırı >= 1.5 ✓",
            f"Beklenen: {expected_total:.2f} <= 7.5 ✓"
        ]
    }


def analyze_altin_mode(match_data, filter_mode='strict'):
    """
    ALTIN MOD (V3 - Orta) + YENİ FİLTRELER
    - E Kontrolü: Geçmeli
    - D Kontrolü: Geçmeli
    - Hibrit Beklenen: 3.0 - 7.0 (Sezon %60 + Form %40)
    
    YENİ FİLTRELER (2024):
    filter_mode='strict' (KATKI - Sıkı):
    1. Deplasman BTTS >= 3.5
    2. Deplasman Form: Çok saldırgan + Az yiyen = ELE
    3. Toplam Beklenen >= 6.20
    4. İkisi de Aşırı Dengeli >= 0.15
    
    filter_mode='balanced' (DENGELI - Gevşek):
    1. Deplasman BTTS >= 3.0 (gevşek)
    2. Deplasman Form: Çok saldırgan + Az yiyen = ELE (aynı)
    3. Toplam Beklenen >= 6.00 (gevşek)
    4. İkisi de Aşırı Dengeli >= 0.10 (gevşek)
    """
    form_home = match_data.get('form_home')
    form_away = match_data.get('form_away')
    
    if not form_home or not form_away:
        return None
    
    # Sezon verileri
    season_home_attack = match_data.get('season_home_attack', 0)
    season_home_defense = match_data.get('season_home_defense', 0)
    season_away_attack = match_data.get('season_away_attack', 0)
    season_away_defense = match_data.get('season_away_defense', 0)
    
    # E kontrolü
    if not check_e_control(season_home_attack, season_home_defense,
                          season_away_attack, season_away_defense):
        return None
    
    # D kontrolü
    home_btts = form_home.get('btts', 0)
    away_btts = form_away.get('btts', 0)
    
    if not check_d_control(home_btts, away_btts,
                          season_home_attack, season_away_attack):
        return None
    
    # ============================================
    # YENİ FİLTRE 1: Deplasman BTTS
    # strict: >= 3.5, balanced: >= 3.0
    # ============================================
    btts_threshold = 3.5 if filter_mode == 'strict' else 3.0
    if away_btts < btts_threshold:
        return None
    
    # Form verileri
    home_avg = calculate_avg_goals(form_home.get('matches', [])[:5])
    away_avg = calculate_avg_goals(form_away.get('matches', [])[:5])
    
    form_away_attack = away_avg['for']
    form_away_defense = away_avg['against']
    
    # ============================================
    # YENİ FİLTRE 2: Deplasman Form Kontrolü
    # Çok saldırgan ama az yiyen takımlar riskli
    # ============================================
    if form_away_attack >= 2.0 and form_away_defense < 1.2:
        return None
    
    # ============================================
    # YENİ FİLTRE 3: Toplam Beklenen
    # strict: >= 6.20, balanced: >= 6.00
    # ============================================
    total_expected_simple = season_home_attack + season_home_defense + season_away_attack + season_away_defense
    expected_threshold = 6.20 if filter_mode == 'strict' else 6.00
    if total_expected_simple < expected_threshold:
        return None
    
    # ============================================
    # YENİ FİLTRE 4: İkisi de Aşırı Dengeli mi?
    # strict: < 0.15, balanced: < 0.10
    # ============================================
    home_balance = abs(season_home_attack - season_home_defense)
    away_balance = abs(season_away_attack - season_away_defense)
    
    balance_threshold = 0.15 if filter_mode == 'strict' else 0.10
    if home_balance < balance_threshold and away_balance < balance_threshold:
        return None  # İkisi de çok dengeli = Tahmin edilemez
    
    # Hibrit beklenen gol (Sezon %60 + Form %40)
    home_attack_hybrid = (season_home_attack * 0.6) + (home_avg['for'] * 0.4)
    home_defense_hybrid = (season_home_defense * 0.6) + (home_avg['against'] * 0.4)
    away_attack_hybrid = (season_away_attack * 0.6) + (away_avg['for'] * 0.4)
    away_defense_hybrid = (season_away_defense * 0.6) + (away_avg['against'] * 0.4)
    
    expected_total = home_attack_hybrid + away_defense_hybrid + away_attack_hybrid + home_defense_hybrid
    
    if expected_total < 3.0 or expected_total > 7.0:
        return None
    
    # Geçti!
    confidence = 70 if 3.5 <= expected_total <= 6.5 else 65
    
    return {
        'mode': 'altin',
        'confidence_score': confidence,
        'expected_total': round(expected_total, 2),
        'expected_home': round((home_attack_hybrid + away_defense_hybrid) / 2, 2),
        'expected_away': round((away_attack_hybrid + home_defense_hybrid) / 2, 2),
        'reasons': [
            f"E: Sezon saldırı/savunma >= 1.2 ✓",
            f"D: BTTS >= 0.6, Sezon saldırı >= 1.5 ✓",
            f"Depl BTTS: {away_btts:.1f} >= 3.5 ✓",
            f"Toplam Beklenen: {total_expected_simple:.2f} >= 6.20 ✓",
            f"Hibrit Beklenen: {expected_total:.2f} (3.0-7.0 arası) ✓"
        ]
    }


def analyze_elmas_mode(match_data):
    """
    ELMAS MOD (V5 - En Sıkı)
    - E Kontrolü: Geçmeli
    - D Kontrolü: Geçmeli
    - BTTS >= 3.5 (her iki takım)
    - Hibrit Beklenen: 3.0 - 7.0 (Sezon %60 + Form %40)
    """
    form_home = match_data.get('form_home')
    form_away = match_data.get('form_away')
    
    if not form_home or not form_away:
        return None
    
    # Sezon verileri
    season_home_attack = match_data.get('season_home_attack', 0)
    season_home_defense = match_data.get('season_home_defense', 0)
    season_away_attack = match_data.get('season_away_attack', 0)
    season_away_defense = match_data.get('season_away_defense', 0)
    
    # E kontrolü
    if not check_e_control(season_home_attack, season_home_defense,
                          season_away_attack, season_away_defense):
        return None
    
    # D kontrolü
    home_btts = form_home.get('btts', 0)
    away_btts = form_away.get('btts', 0)
    
    if not check_d_control(home_btts, away_btts,
                          season_home_attack, season_away_attack):
        return None
    
    # ELMAS ÖZEL: BTTS >= 3.5
    if home_btts < 3.5 or away_btts < 3.5:
        return None
    
    # Hibrit beklenen gol (Sezon %60 + Form %40)
    home_avg = calculate_avg_goals(form_home.get('matches', [])[:5])
    away_avg = calculate_avg_goals(form_away.get('matches', [])[:5])
    
    home_attack_hybrid = (season_home_attack * 0.6) + (home_avg['for'] * 0.4)
    home_defense_hybrid = (season_home_defense * 0.6) + (home_avg['against'] * 0.4)
    away_attack_hybrid = (season_away_attack * 0.6) + (away_avg['for'] * 0.4)
    away_defense_hybrid = (season_away_defense * 0.6) + (away_avg['against'] * 0.4)
    
    expected_total = home_attack_hybrid + away_defense_hybrid + away_attack_hybrid + home_defense_hybrid
    
    if expected_total < 3.0 or expected_total > 7.0:
        return None
    
    # Geçti! En yüksek güven
    confidence = 85 if 3.5 <= expected_total <= 6.0 else 80
    
    return {
        'mode': 'elmas',
        'confidence_score': confidence,
        'expected_total': round(expected_total, 2),
        'expected_home': round((home_attack_hybrid + away_defense_hybrid) / 2, 2),
        'expected_away': round((away_attack_hybrid + home_defense_hybrid) / 2, 2),
        'reasons': [
            f"E: Sezon saldırı/savunma >= 1.2 ✓",
            f"D: BTTS >= 0.6, Sezon saldırı >= 1.5 ✓",
            f"BTTS >= 3.5 (Ev:{home_btts:.1f}, Depl:{away_btts:.1f}) ✓",
            f"Hibrit Beklenen: {expected_total:.2f} (3.0-7.0 arası) ✓"
        ]
    }


def generate_ai_commentary(match_data, analysis):
    """2.5 Üst için AI yorumu oluştur"""
    home_team = match_data.get('home_team', 'Ev sahibi')
    away_team = match_data.get('away_team', 'Deplasman')
    mode = analysis['mode'].upper()
    expected = analysis['expected_total']
    confidence = analysis['confidence_score']
    
    commentary = f"**{mode} MOD - 2.5 Üst Analizi**\n\n"
    
    # Güven seviyesi
    if confidence >= 80:
        commentary += f"🔥 **Yüksek Güven:** Bu maç {mode} modunda güçlü kriterlerle eşleşiyor.\n\n"
    elif confidence >= 70:
        commentary += f"✅ **Orta Güven:** Bu maç {mode} modunda dengeli kriterlerle eşleşiyor.\n\n"
    else:
        commentary += f"⚠️ **Düşük Güven:** Bu maç {mode} modunda minimum kriterlerle eşleşiyor.\n\n"
    
    # Beklenen gol analizi
    commentary += f"**Beklenen Toplam Gol:** {expected:.2f}\n\n"
    
    if expected >= 5.0:
        commentary += f"{home_team} ve {away_team} arasındaki bu karşılaşmada yüksek tempolu, gollü bir maç bekleniyor. "
        commentary += f"Her iki takım da saldırıda etkili ve savunmada açık veriyor.\n\n"
    elif expected >= 4.0:
        commentary += f"{home_team} ve {away_team} maçında dengeli bir gol beklentisi var. "
        commentary += f"Her iki takım da gol atmaya ve gol yemeye meyilli.\n\n"
    else:
        commentary += f"{home_team} ve {away_team} maçında orta tempolu bir karşılaşma öngörülüyor. "
        commentary += f"Takımlar gol arıyor ancak savunmalar da dikkatli.\n\n"
    
    # Kriterleri listele
    commentary += "**Karşılanan Kriterler:**\n"
    for reason in analysis['reasons']:
        commentary += f"• {reason}\n"
    
    return commentary


def analyze_all_matches(filter_mode='strict'):
    """
    Tüm maçları üç modda analiz et ve Supabase'e kaydet
    
    filter_mode: 'strict' (KATKI) veya 'balanced' (DENGELI)
    """
    print("\n" + "="*80)
    print("🎯 2.5 ÜST ANALİZİ BAŞLATILIYOR")
    print("="*80)
    
    try:
        supabase = get_supabase_client()
        
        # 🗑️ CLEANUP: Bugün+Yarın bu filter_mode'daki tahminleri sil (yeniden oluşturacağız)
        try:
            from datetime import timedelta
            today = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
            tomorrow = today + timedelta(days=1)
            day_after = today + timedelta(days=2)
            
            print(f"🗑️  Bugün+Yarın {filter_mode.upper()} tahminleri temizleniyor...")
            
            # Sadece bu filter_mode'daki bugün ve yarının tahminlerini sil
            delete_result = supabase.table('over_25_predictions')\
                .delete()\
                .eq('filter_mode', filter_mode)\
                .gte('match_datetime', today.isoformat())\
                .lt('match_datetime', day_after.isoformat())\
                .execute()
            
            print(f"   ✅ {filter_mode.upper()} modu için bugün+yarın tahminleri temizlendi")
            
            # Eski tahminleri de sil (geçmiş tarihler - tüm modlar)
            old_delete = supabase.table('over_25_predictions')\
                .delete()\
                .lt('match_datetime', today.isoformat())\
                .execute()
            
            print(f"   ✅ Eski tahminler temizlendi")
        
        except Exception as e:
            print(f"   ⚠️ Temizlik hatası: {e}")
        
        # Tüm gelecek maçları çek (tarih filtresi yok)
        print("Tüm gelecek maçlar analiz edilecek (tarih filtresi yok)")
        
        # 1. future_matches'ten tüm maçları çek
        future_response = supabase.table('future_matches')\
            .select('match_uuid, home_team, away_team, league, datetime')\
            .execute()
        
        if not future_response.data:
            print("⚠️ future_matches tablosu boş")
            return {'success': False, 'message': 'Maç bulunamadı'}
        
        print(f"📊 Toplam {len(future_response.data)} gelecek maç bulundu")
        
        # 2. match_details'ten detayları çek (tüm maçlar)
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
        for fm in future_response.data:  # future_matches_filtered yerine future_response.data
            match_uuid = fm['match_uuid']
            if match_uuid in details_map:
                # match_details varsa, future_matches'ten league'i ekle
                match_data = details_map[match_uuid].copy()
                match_data['league'] = fm['league']  # League bilgisini future_matches'ten al
                matches.append(match_data)
        
        print(f"📊 {len(matches)} maç analiz edilecek")
        print()
        
        # Her maç için üç modu da kontrol et
        predictions = {
            'elmas': [],
            'altin': [],
            'gumus': []
        }
        
        for match in matches:
            match_id = match.get('id')
            home_team = match.get('home_team')
            away_team = match.get('away_team')
            
            print(f"🔍 {home_team} vs {away_team}")
            
            # ELMAS modunu kontrol et
            elmas_result = analyze_elmas_mode(match)
            if elmas_result:
                print(f"   💎 ELMAS: {elmas_result['confidence_score']}% güven")
                predictions['elmas'].append({
                    'match': match,
                    'analysis': elmas_result
                })
            
            # ALTIN modunu kontrol et
            altin_result = analyze_altin_mode(match, filter_mode=filter_mode)
            if altin_result:
                print(f"   🥇 ALTIN: {altin_result['confidence_score']}% güven")
                predictions['altin'].append({
                    'match': match,
                    'analysis': altin_result
                })
            
            # GÜMÜŞ modunu kontrol et
            gumus_result = analyze_gumus_mode(match)
            if gumus_result:
                print(f"   🥈 GÜMÜŞ: {gumus_result['confidence_score']}% güven")
                predictions['gumus'].append({
                    'match': match,
                    'analysis': gumus_result
                })
            
            if not (elmas_result or altin_result or gumus_result):
                print(f"   ❌ Hiçbir moda uygun değil")
            
            print()
        
        # Supabase'e kaydet
        total_saved = 0
        
        for mode, matches_list in predictions.items():
            if not matches_list:
                continue
            
            print(f"\n💾 {mode.upper()} modu kaydediliyor...")
            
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
                # match'ten direkt league al (future_matches'ten geldi)
                match_uuid = match.get('match_uuid')
                league_name = match.get('league', 'Bilinmeyen')
                
                record = {
                    'match_id': match_uuid,
                    'home_team': match.get('home_team'),
                    'away_team': match.get('away_team'),
                    'league_name': league_name,
                    'match_datetime': match.get('match_datetime'),
                    'prediction_mode': mode,
                    'filter_mode': filter_mode,  # 🆕 Hangi modla analiz edildi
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
                    'expected_home_goals': analysis.get('expected_home', 0),
                    'expected_away_goals': analysis.get('expected_away', 0),
                    'expected_total_goals': analysis['expected_total'],
                    'confidence_score': analysis['confidence_score'],
                    'analysis_reasons': analysis['reasons'],
                    'ai_commentary': ai_commentary
                }
                
                # Upsert (insert or update)
                try:
                    supabase.table('over_25_predictions')\
                        .upsert(record, on_conflict='match_id,prediction_mode,filter_mode')\
                        .execute()
                    total_saved += 1
                except Exception as e:
                    print(f"   ❌ Kayıt hatası: {e}")
        
        print("\n" + "="*80)
        print(f"✅ TAMAMLANDI")
        print(f"💎 ELMAS: {len(predictions['elmas'])} maç")
        print(f"🥇 ALTIN: {len(predictions['altin'])} maç")
        print(f"🥈 GÜMÜŞ: {len(predictions['gumus'])} maç")
        print(f"💾 Toplam {total_saved} tahmin kaydedildi")
        print("="*80 + "\n")
        
        return {
            'success': True,
            'predictions': predictions,
            'total_saved': total_saved
        }
        
    except Exception as e:
        print(f"\n❌ HATA: {e}\n")
        import traceback
        traceback.print_exc()
        return {'success': False, 'error': str(e)}


if __name__ == '__main__':
    import sys
    import io
    
    # Windows Unicode fix
    if sys.platform == 'win32':
        sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
        sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')
    
    # Komut satırından filter_mode parametresini al
    filter_mode = 'strict'  # Varsayılan
    if len(sys.argv) > 1:
        filter_mode = sys.argv[1]
        if filter_mode not in ['strict', 'balanced']:
            print(f"[WARNING] Gecersiz filter_mode: {filter_mode}, 'strict' kullanilacak")
            filter_mode = 'strict'
    
    print(f"[INFO] Filter Mode: {filter_mode.upper()}")
    analyze_all_matches(filter_mode=filter_mode)
