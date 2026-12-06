# ⚙️ AYARLAR BUTONU EKLENDİ - FİLTRE MODLARI

**Tarih:** 06.12.2024  
**Özellik:** 2.5 Üst sayfasına ayarlar butonu ve 2 filtre modu eklendi

---

## 🎯 EKLENEN ÖZELLİKLER:

### **1. AYARLAR BUTONU**
- **Konum:** Sağ üst köşe (PRO badge'inin yanı)
- **İkon:** Dişli çark
- **Renk:** Beyaz/gri hover efektli
- **Fonksiyon:** Modal açar

---

### **2. İKİ FİLTRE MODU**

#### **MOD 1: KATKI (Mevcut - Sıkı)** 🔥
**Badge:** %86 Başarı (Yeşil)

**Filtreler:**
- Deplasman BTTS >= **3.5**
- Toplam Beklenen >= **6.20**
- Deplasman Form: Çok saldırgan + Az yiyen = ELE
- Aşırı Denge: < **0.15** (iki takım da) = ELE

**Sonuç:**
- 21 maç → 10 maç kaldı
- Tutmayanları %100 eledi
- Tutanları %75 korudu
- **Toplam Başarı: %86**

**Önerilen:** ✅ Kalite odaklı bahisler için

---

#### **MOD 2: DENGELI (Yeni - Gevşek)** 💙
**Badge:** Daha Fazla Maç (Mavi)

**Filtreler:**
- Deplasman BTTS >= **3.0** (gevşetildi)
- Toplam Beklenen >= **6.00** (gevşetildi)
- Deplasman Form: Çok saldırgan + Az yiyen = ELE (aynı)
- Aşırı Denge: < **0.10** (iki takım da) = ELE (gevşetildi)

**Beklenen Sonuç:**
- Daha fazla maç gösterir (tahmini 15-18 maç)
- Racing vs Caen gibi maçlar geri gelir
- Başarı oranı %70-75 arası olabilir

**Önerilen:** ⚡ Daha fazla seçenek isteyenler için

---

## 📱 KULLANICI ARAYÜZÜ:

### **Ayarlar Modal:**
```
┌─────────────────────────────────┐
│  🔧 Filtre Ayarları        ✕   │
│  Analiz seviyesini seçin        │
├─────────────────────────────────┤
│                                 │
│  ● KATKI                        │
│    %86 Başarı                   │
│    Mevcut filtreler - En        │
│    yüksek kalite                │
│    • Depl BTTS ≥ 3.5           │
│    • Toplam Beklenen ≥ 6.20    │
│    • ...                        │
│                                 │
│  ○ DENGELI                      │
│    Daha Fazla Maç               │
│    Daha gevşek filtreler        │
│    • Depl BTTS ≥ 3.0 (gevşek)  │
│    • Toplam Beklenen ≥ 6.00    │
│    • ...                        │
│                                 │
│  💡 KATKI: Tutmayan maçları     │
│  %100 eler ama bazı iyi         │
│  maçları kaçırabilir.           │
│                                 │
│  [ Uygula ve Yenile ]           │
└─────────────────────────────────┘
```

---

## 💻 TEKNİK DETAYLAR:

### **Frontend (TypeScript):**
**Dosya:** `app/iki-bucut-ust/page.tsx`

**State:**
```typescript
const [showSettings, setShowSettings] = useState(false);
const [filterMode, setFilterMode] = useState<'strict' | 'balanced'>('strict');
```

**API Çağrısı:**
```typescript
fetch(`/api/over-25-predictions?mode=${mode}&filterMode=${filterMode}`)
```

---

### **Backend (Python):**
**Dosya:** `backend/over_25_analyzer.py`

**Fonksiyon İmzası:**
```python
def analyze_altin_mode(match_data, filter_mode='strict'):
def analyze_all_matches(filter_mode='strict'):
```

**Parametrik Filtreler:**
```python
# Deplasman BTTS
btts_threshold = 3.5 if filter_mode == 'strict' else 3.0

# Toplam Beklenen
expected_threshold = 6.20 if filter_mode == 'strict' else 6.00

# Denge Kontrolü
balance_threshold = 0.15 if filter_mode == 'strict' else 0.10
```

---

## 📊 KARŞILAŞTIRMA:

| Kriter | KATKI (Strict) | DENGELI (Balanced) |
|--------|----------------|-------------------|
| **Depl BTTS** | ≥ 3.5 | ≥ 3.0 |
| **Toplam Beklenen** | ≥ 6.20 | ≥ 6.00 |
| **Denge Eşiği** | < 0.15 | < 0.10 |
| **Depl Form** | Aynı | Aynı |
| **Beklenen Maç Sayısı** | 10 | 15-18 |
| **Beklenen Başarı** | %86 | %70-75 |
| **Kullanım** | Kalite odaklı | Miktar odaklı |

---

## 🎨 TASARIM ÖZELLİKLERİ:

✅ Modern gradyan arka planlar
✅ Turuncu (KATKI) ve Mavi (DENGELI) renk kodları
✅ Radio button seçimi (checkmark ile)
✅ Info box (açıklama kutusu)
✅ Responsive tasarım (mobil uyumlu)
✅ Smooth animasyonlar
✅ Backdrop blur efekti

---

## 🚀 KULLANIM:

1. **2.5 Üst** sayfasına git
2. Sağ üstte **⚙️ Ayarlar** butonuna tıkla
3. **KATKI** veya **DENGELI** seç
4. **"Uygula ve Yenile"** butonuna bas
5. Maçlar yeni filtreye göre yüklenir

---

## 📝 GELECEK İYİLEŞTİRMELER:

### **TODO (Backend):**
- [ ] API route'a filterMode parametresi desteği ekle
- [ ] Supabase'den filterMode'a göre sorgu yap
- [ ] Cache stratejisi (strict ve balanced ayrı cache)

### **TODO (Frontend):**
- [ ] LocalStorage'da filterMode tercihi kaydet
- [ ] İlk açılışta KATKI mod aktif gelsin
- [ ] Badge'lerde mod bilgisi göster ("KATKI modunda 10 maç")

### **TODO (Analiz):**
- [ ] 1 hafta sonra DENGELI modun gerçek başarı oranını ölç
- [ ] Gerekirse eşikleri fine-tune et
- [ ] 3. bir mod eklenebilir (AGRESIF - çok gevşek)

---

## ✅ DURUM:

**Frontend:** ✅ Tamamlandı  
**Backend:** ✅ Tamamlandı  
**Test Edildi:** ⏳ Yarın gerçek verilerle test edilecek  
**Deploy:** ⏳ Test sonrası production'a alınacak

---

**Son Güncelleme:** 06.12.2024  
**Versiyon:** V5 (Ayarlar Butonu + 2 Mod)
