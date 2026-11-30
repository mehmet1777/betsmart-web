"""
BetSmart - Combination Shares Tablosu Oluşturma
"""

from supabase import create_client, Client
import os
from dotenv import load_dotenv

# .env dosyasını yükle
load_dotenv()

SUPABASE_URL = os.getenv('SUPABASE_URL')
SUPABASE_KEY = os.getenv('SUPABASE_SERVICE_ROLE_KEY')

def create_combination_table():
    """Combination shares tablosunu oluştur"""
    
    if not SUPABASE_URL or not SUPABASE_KEY:
        print("❌ SUPABASE_URL veya SUPABASE_SERVICE_ROLE_KEY bulunamadı!")
        return False
    
    try:
        supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)
        
        # SQL dosyasını oku
        with open('combination_shares_table.sql', 'r', encoding='utf-8') as f:
            sql_content = f.read()
        
        print("📋 SQL dosyası okundu")
        print("\n" + "="*60)
        print("SQL İÇERİĞİ:")
        print("="*60)
        print(sql_content[:500] + "...")
        print("="*60 + "\n")
        
        # Not: Supabase Python SDK SQL execution desteklemiyor
        # Bu SQL'i Supabase Dashboard > SQL Editor'de manuel çalıştırmanız gerekiyor
        
        print("⚠️  NOT: Bu SQL dosyasını Supabase Dashboard'da manuel çalıştırmanız gerekiyor:")
        print(f"   1. {SUPABASE_URL.replace('https://', 'https://app.')} adresine gidin")
        print("   2. SQL Editor'ı açın")
        print("   3. combination_shares_table.sql içeriğini yapıştırın")
        print("   4. Run'a basın")
        print("\n✅ Alternatif: psql veya pgAdmin kullanarak bağlanıp SQL'i çalıştırabilirsiniz")
        
        return True
        
    except Exception as e:
        print(f"❌ Hata: {e}")
        return False

if __name__ == "__main__":
    print("🚀 BetSmart Combination Shares Tablosu Oluşturuluyor...\n")
    
    if create_combination_table():
        print("\n✅ İşlem tamamlandı!")
        print("📝 Lütfen yukarıdaki talimatları takip edin")
    else:
        print("\n❌ İşlem başarısız!")
