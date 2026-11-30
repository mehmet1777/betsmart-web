"""
BetSmart - Combination Shares Tablosu Direkt Oluşturma
psycopg2 ile doğrudan PostgreSQL bağlantısı
"""

import os
from dotenv import load_dotenv
import urllib.parse

load_dotenv()

SUPABASE_URL = os.getenv('SUPABASE_URL')

def create_table_direct():
    """Tabloyu direkt PostgreSQL ile oluştur"""
    
    try:
        import psycopg2
    except ImportError:
        print("❌ psycopg2 modülü bulunamadı!")
        print("💡 Çözüm: pip install psycopg2-binary")
        return False
    
    try:
        # Supabase connection string oluştur
        # Format: postgresql://postgres:[YOUR-PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres
        
        project_ref = SUPABASE_URL.replace('https://', '').replace('.supabase.co', '')
        
        print(f"📡 Supabase Project: {project_ref}")
        print("\n⚠️  PostgreSQL şifresi gerekli!")
        print("   Supabase Dashboard > Project Settings > Database > Connection string")
        print("   'Connection pooling' değil 'Direct connection' kullanın")
        
        password = input("\n🔐 PostgreSQL şifrenizi girin: ").strip()
        
        if not password:
            print("❌ Şifre girilmedi!")
            return False
        
        conn_string = f"postgresql://postgres.{project_ref}:{urllib.parse.quote(password)}@aws-0-eu-central-1.pooler.supabase.com:6543/postgres"
        
        print("\n🔗 Bağlanıyor...")
        conn = psycopg2.connect(conn_string)
        cursor = conn.cursor()
        
        print("✅ Bağlantı başarılı!")
        
        # SQL dosyasını oku
        with open('combination_shares_table.sql', 'r', encoding='utf-8') as f:
            sql_content = f.read()
        
        print("📋 SQL çalıştırılıyor...")
        cursor.execute(sql_content)
        conn.commit()
        
        print("✅ Tablo başarıyla oluşturuldu!")
        
        # Tabloyu kontrol et
        cursor.execute("""
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_name = 'combination_shares'
        """)
        
        result = cursor.fetchone()
        if result:
            print(f"✅ Tablo doğrulandı: {result[0]}")
        
        cursor.close()
        conn.close()
        
        return True
        
    except Exception as e:
        print(f"❌ Hata: {e}")
        return False

if __name__ == "__main__":
    print("🚀 BetSmart Combination Shares Tablosu Oluşturuluyor...\n")
    
    if create_table_direct():
        print("\n🎉 Tablo başarıyla oluşturuldu!")
    else:
        print("\n❌ İşlem başarısız!")
        print("\n💡 Alternatif: Supabase Dashboard'da manuel SQL çalıştırın")
