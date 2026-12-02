"""
Mackolik Puan Durumu Scraper - SıFıR MALİYET
GPT kullanmadan direkt HTML/JSON parse
"""
import os
import sys
import json
import requests
from bs4 import BeautifulSoup
from datetime import datetime

if sys.platform == 'win32':
    sys.stdout.reconfigure(encoding='utf-8')


def load_league_uuid(league_name):
    """all_leagues_worldwide.json'dan UUID al"""
    try:
        with open('all_leagues_worldwide.json', 'r', encoding='utf-8') as f:
            leagues = json.load(f)
            
            if league_name in leagues:
                return leagues[league_name]['uuid']
            
            return None
    except Exception as e:
        print(f"UUID yükleme hatası: {e}")
        return None


def fetch_mackolik_page(league_uuid):
    """
    Mackolik sayfasını indir ve JSON endpoint'lerini kontrol et
    """
    
    # URL pattern: /puan-durumu/{lig-slug}/{sezon}/{uuid}
    # Slug'ı bilmiyoruz ama UUID'den bulabiliriz
    
    # Önce ana sayfayı dene
    base_url = f"https://www.mackolik.com/puan-durumu/ingiltere-2-lig/2026-2027/{league_uuid}"
    
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'tr-TR,tr;q=0.9,en-US;q=0.8,en;q=0.7',
        'Referer': 'https://www.mackolik.com/'
    }
    
    print(f"URL: {base_url}")
    print()
    
    try:
        response = requests.get(base_url, headers=headers, timeout=15)
        response.raise_for_status()
        
        print(f"✅ Sayfa alındı: {len(response.content):,} bytes")
        print(f"Content-Type: {response.headers.get('Content-Type')}")
        print()
        
        # JSON mu HTML mi kontrol et
        content_type = response.headers.get('Content-Type', '')
        
        if 'application/json' in content_type:
            print("📊 JSON response!")
            data = response.json()
            print(json.dumps(data, indent=2, ensure_ascii=False)[:1000])
            return {'type': 'json', 'data': data, 'raw': response.text}
        
        else:
            print("📄 HTML response")
            return {'type': 'html', 'html': response.text, 'raw': response.text}
        
    except Exception as e:
        print(f"❌ Hata: {e}")
        return None


def analyze_html_structure(html_content):
    """
    HTML yapısını analiz et ve tablo yapısını bul
    """
    
    soup = BeautifulSoup(html_content, 'html.parser')
    
    print("="*100)
    print("HTML YAPI ANALİZİ")
    print("="*100)
    print()
    
    # 1. Script tag'lerinde JSON var mı?
    print("1. SCRIPT TAG'LERİNDE JSON ARAŞTIRMASI:")
    print("-"*100)
    
    scripts = soup.find_all('script')
    json_found = False
    
    for i, script in enumerate(scripts):
        script_text = script.string if script.string else ''
        
        # JSON benzeri içerik var mı?
        if 'standings' in script_text.lower() or 'table' in script_text.lower() or 'teams' in script_text.lower():
            print(f"   Script {i}: Potansiyel veri var!")
            print(f"   İçerik snippet: {script_text[:200]}...")
            print()
            
            # JSON parse dene
            try:
                # window.__INITIAL_STATE__ gibi pattern'ler ara
                json_match = script_text.find('{')
                if json_match != -1:
                    json_str = script_text[json_match:]
                    # Son } karakterini bul
                    brace_count = 0
                    for idx, char in enumerate(json_str):
                        if char == '{':
                            brace_count += 1
                        elif char == '}':
                            brace_count -= 1
                            if brace_count == 0:
                                json_str = json_str[:idx+1]
                                break
                    
                    data = json.loads(json_str)
                    print(f"   ✅ JSON parse edildi!")
                    print(f"   Keys: {list(data.keys())[:10]}")
                    json_found = True
                    
                    # JSON'u kaydet
                    with open('mackolik_data.json', 'w', encoding='utf-8') as f:
                        json.dump(data, f, indent=2, ensure_ascii=False)
                    print(f"   💾 mackolik_data.json kaydedildi")
                    print()
            except:
                pass
    
    if not json_found:
        print("   ⚠️  Script tag'lerinde JSON bulunamadı")
    
    print()
    
    # 2. Table tag'leri
    print("2. TABLE TAG ANALİZİ:")
    print("-"*100)
    
    tables = soup.find_all('table')
    print(f"   Toplam table sayısı: {len(tables)}")
    print()
    
    for i, table in enumerate(tables):
        print(f"   Table {i+1}:")
        
        # Başlıklar
        headers = table.find_all('th')
        if headers:
            header_texts = [h.get_text(strip=True) for h in headers]
            print(f"      Başlıklar: {header_texts}")
        
        # İlk 3 satır
        rows = table.find_all('tr')
        print(f"      Toplam satır: {len(rows)}")
        
        for j, row in enumerate(rows[:3]):
            cols = row.find_all(['td', 'th'])
            col_texts = [c.get_text(strip=True) for c in cols]
            print(f"      Satır {j+1}: {col_texts}")
        
        print()
    
    # 3. Div class'ları (modern siteler tablo yerine div kullanır)
    print("3. DIV CLASS ANALİZİ:")
    print("-"*100)
    
    # Puan durumu için tipik class isimleri
    potential_classes = [
        'standings', 'table', 'ranking', 'puan-durumu', 
        'league-table', 'teams', 'rows'
    ]
    
    for class_name in potential_classes:
        divs = soup.find_all('div', class_=lambda x: x and class_name in x.lower())
        if divs:
            print(f"   '{class_name}' içeren div: {len(divs)} adet")
            if divs:
                print(f"      İlk div class: {divs[0].get('class')}")
    
    print()
    
    # 4. HTML snippet kaydet
    print("4. HTML SNIPPET:")
    print("-"*100)
    
    with open('mackolik_html_snippet.html', 'w', encoding='utf-8') as f:
        f.write(html_content[:50000])  # İlk 50KB
    
    print("   💾 mackolik_html_snippet.html kaydedildi (ilk 50KB)")
    print()
    
    return soup


def parse_standings_table(soup):
    """
    HTML'den puan durumu tablosunu parse et
    Mackolik tablo yapısına göre optimize edildi
    """
    
    teams = []
    
    # HTML table'ı bul
    table = soup.find('table')
    if not table:
        return teams
    
    rows = table.find_all('tr')
    
    # Başlıkları kontrol et
    headers = []
    if rows:
        header_row = rows[0]
        headers = [th.get_text(strip=True) for th in header_row.find_all('th')]
        print(f"   Tablo başlıkları: {headers}")
        print()
    
    # Veri satırlarını parse et (başlık atla)
    for row in rows[1:]:
        cols = row.find_all('td')
        
        if len(cols) < 10:
            continue
        
        try:
            # Mackolik yapısı: ['#', '', 'Takım', 'O', '+/-', 'G', 'B', 'M', 'A', 'Y', 'Av', 'P']
            # Index:             0    1      2     3     4     5    6    7    8    9    10   11
            
            rank_text = cols[0].get_text(strip=True)
            team_name = cols[2].get_text(strip=True)
            
            # Takım adı tekrar ediyor (BarnetBarnet) - yarıya böl
            if team_name:
                mid = len(team_name) // 2
                if team_name[:mid] == team_name[mid:]:
                    team_name = team_name[:mid]
            
            played = cols[3].get_text(strip=True)
            scored = cols[8].get_text(strip=True)   # A (Attığı)
            conceded = cols[9].get_text(strip=True)  # Y (Yediği)
            points = cols[11].get_text(strip=True)   # P (Puan)
            
            # +/- için W-D-L (Galibiyet-Beraberlik-Mağlubiyet)
            wins = cols[5].get_text(strip=True)
            draws = cols[6].get_text(strip=True)
            losses = cols[7].get_text(strip=True)
            
            team_data = {
                'rank': int(rank_text) if rank_text.isdigit() else 0,
                'name': team_name,
                'played': int(played) if played.isdigit() else 0,
                'wins': int(wins) if wins.isdigit() else 0,
                'draws': int(draws) if draws.isdigit() else 0,
                'losses': int(losses) if losses.isdigit() else 0,
                'scored': int(scored) if scored.isdigit() else 0,
                'conceded': int(conceded) if conceded.isdigit() else 0,
                'points': int(points) if points.isdigit() else 0
            }
            
            teams.append(team_data)
        
        except Exception as e:
            print(f"   Satır parse hatası: {e}")
            continue
    
    return teams


def test_mackolik_scraping():
    """
    Mackolik scraping'i test et
    """
    
    print("\n" + "="*100)
    print("MAÇKOLİK SCRAPER TEST - SIFIR MALİYET")
    print("="*100)
    print()
    
    # Test ligi
    league = "İngiltere - 2. Lig"
    
    print(f"Test Lig: {league}")
    print()
    
    # UUID al
    print("1. UUID alınıyor...")
    uuid = load_league_uuid(league)
    
    if not uuid:
        print(f"❌ UUID bulunamadı: {league}")
        return
    
    print(f"✅ UUID: {uuid}")
    print()
    
    # Sayfayı indir
    print("2. Mackolik sayfası indiriliyor...")
    print("-"*100)
    
    result = fetch_mackolik_page(uuid)
    
    if not result:
        print("❌ Sayfa indirilemedi")
        return
    
    print()
    
    # HTML analiz et
    if result['type'] == 'html':
        print("3. HTML yapısı analiz ediliyor...")
        print("-"*100)
        
        soup = analyze_html_structure(result['html'])
        
        print()
        print("4. Puan durumu parse ediliyor...")
        print("-"*100)
        
        teams = parse_standings_table(soup)
        
        if teams:
            print(f"✅ {len(teams)} takım parse edildi")
            print()
            print("TAKIMLAR:")
            print("-"*100)
            print(f"{'Sıra':<6} {'Takım':<30} {'O':<4} {'G':<4} {'B':<4} {'M':<4} {'A':<4} {'Y':<4} {'P':<4}")
            print("-"*100)
            
            for team in teams:
                print(f"{team['rank']:<6} {team['name']:<30} {team['played']:<4} {team['wins']:<4} {team['draws']:<4} {team['losses']:<4} {team['scored']:<4} {team['conceded']:<4} {team['points']:<4}")
        else:
            print("⚠️  Takım parse edilemedi")
            print()
            print("MANüEL İNCELEME GEREKLİ:")
            print("   1. mackolik_html_snippet.html dosyasını aç")
            print("   2. Tarayıcıda Developer Tools ile gerçek HTML yapısını incele")
            print("   3. Table/div selector'larını güncelle")
    
    elif result['type'] == 'json':
        print("3. JSON verisi işleniyor...")
        print("-"*100)
        
        # JSON'dan direkt parse et
        # ...
    
    print()
    print("="*100)
    print("💰 MALİYET: $0.00 (OpenAI API kullanılmadı)")
    print("="*100)


if __name__ == '__main__':
    test_mackolik_scraping()
