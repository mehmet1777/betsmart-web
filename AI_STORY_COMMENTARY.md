# AI Story Commentary - Maçın Hikâyesini Anlatan Yorum Sistemi

## Ne Değişti?

Eski sistem **istatistik sıralıyordu**:
> "Espanyol 1.4 gol beklentisiyle orta seviyede gol beklentisi taşıyor. Espanyol'in hücum gücü..."

Yeni sistem **maç hikâyesi anlatıyor**:
> "**Espanyol'un gol bulma ihtimali yüksek.** 1.2 gol ortalamasıyla ev avantajını kullanabilir. Getafe deplasmanda 1.6 gol yese de Espanyol'un hücum hattı baskı kurabilir."

## Yeni Format

### 1️⃣ Ev Sahibi Gol Bulabilir mi?
**Bold başlıkla cevap verir:**
- ✅ "Espanyol'un gol bulma ihtimali yüksek"
- ⚠️ "Espanyol'un gol bulması kolay olmayabilir"
- ❌ "Espanyol'un gol üretmekte zorlanması beklenebilir"

**Sonra NEDEN açıklar:**
- Hücum gücü (1.2 gol/maç)
- Rakip savunma (1.6 gol yiyor)
- İkisinin etkileşimi

### 2️⃣ Deplasman Gol Bulabilir mi?
Aynı mantık, deplasman takımı için:
- ✅ "Getafe'nın karşılık bulma ihtimali var"
- ⚠️ "Getafe için gol bulmak kolay olmayabilir"  
- ❌ "Getafe'nın gol bulması oldukça zor"

### 3️⃣ Maç Nasıl Geçer?
**"Maçın muhtemel akışı:"** başlığıyla senaryo anlatır:
- Ev sahibi net avantajlı: "Espanyol'un golü bulduğu, Getafe'nin beraberlik için zorlandığı..."
- Dengeli: "İki takım da gol bulma ihtimaline sahip dengeli bir maç..."
- Deplasman avantajlı: "Getafe deplasmanda etkili olabilir..."

**Poisson olasılıkları:**
- "Toplam 2.3 gol bekleniyor (0-3 gol olasılığı %79, 4+ gol riski %20)"

**Skor tahmini:**
- "**Skor beklentisi:** 1-1 veya 1-0"
- Beklenen gollere göre hesaplanır (rastgele değil)

### 4️⃣ İlk Yarı (Opsiyonel)
Nötr, sadece rakamlar:
- "İlk yarı 0.7 gol, ikinci yarıya kalan beklenti 1.6 gol"

## Skor Tahmini Mantığı

```typescript
homeExpected: 1.4, awayExpected: 0.9
↓
homeRounded: 1, awayRounded: 1
↓
Ana skor: "1-1"
↓
Ev sahibi avantajlı (1.4 > 0.9) → Alternatif: "1-0"
↓
Sonuç: "1-1 veya 1-0"
```

**Dinamik kurallar:**
- Ev sahibi çok güçlü + deplasman zayıf → 2-0, 3-0 gibi skorlar
- İkisi de gol üretebilir → 2-1, 1-2 alternatifler
- İkisi de zayıf → 0-0, 1-0 düşük skorlar
- Dengeli → Her iki tarafa da gol veren skorlar

## Örnekler

### Örnek 1: Ev Sahibi Avantajlı (Espanyol-Getafe)
```
**Espanyol'un gol bulma ihtimali yüksek.**
1.2 gol ortalamasıyla ev avantajını kullanabilir.
Getafe deplasmanda 1.6 gol yese de Espanyol'un hücum hattı baskı kurabilir.

**Getafe'nın gol bulması zor görünüyor.**
Deplasmanda 0.6 gol ortalamasıyla hücum gücü sınırlı.
Espanyol 1.2 gol yese de Getafe'ın hücum zayıflığı gol bulmayı engelleyebilir.

**Maçın muhtemel akışı:** Espanyol ev avantajını kullanarak öne geçebilir.
Getafe'nın karşılık verme ihtimali olsa da ev sahibinin kontrolünde bir maç beklenebilir.
Toplam 2.3 gol bekleniyor (0-3 gol olasılığı %79, 4+ gol riski %20).
**Skor beklentisi:** 1-1 veya 1-0

İlk yarı 0.7 gol, ikinci yarıya kalan beklenti 1.6 gol.
```

### Örnek 2: Net Ev Sahibi Üstünlüğü
```
**Manchester City'nin gol bulması oldukça olası görünüyor.**
Ev sahibi maç başına 2.5 gol üretirken, Sheffield deplasmanda 2.0 gol yiyor.
Sheffield'ın savunma yapısı, Manchester City'nin hücum gücüne karşı yeterli direnci gösteremeyebilir.

**Sheffield'ın gol bulması oldukça zor.**
Deplasmanda maç başına sadece 0.6 gol üreten takım hücumda etkisiz.
Manchester City'nin 0.8 gol yeme ortalamasıyla sağlam savunması karşısında gol yolları dar.

**Maçın muhtemel akışı:** Manchester City'nin golü bulduğu, Sheffield'ın beraberlik için zorlandığı
ve karşılaşmanın ev sahibi üstünlüğüyle tamamlanabileceği bir senaryo öne çıkıyor.
Toplam 2.9 gol bekleniyor (0-3 gol olasılığı %68, 4+ gol riski %32).
**Skor beklentisi:** 2-0 veya 3-0
```

### Örnek 3: Dengeli Maç
```
**Galatasaray'ın gol bulup bulamayacağı kritik.**
1.5 gol ortalamasıyla orta düzeyde hücum gücüne sahip.
Fenerbahçe'nin 1.4 gol yeme ortalaması da dengeli bir savunma yapısı gösteriyor.

**Fenerbahçe'nın karşılık bulma ihtimali var.**
1.3 gol ortalamasıyla deplasmanda gol üretebiliyor.
Galatasaray'ın 1.5 gol yeme ortalaması onlara fırsat verebilir.

**Maçın muhtemel akışı:** İki takım da gol bulma ihtimaline sahip dengeli bir maç öngörülüyor.
Ev avantajı Galatasaray'a hafif üstünlük verebilir ancak Fenerbahçe de puan alabilir.
Toplam 2.8 gol bekleniyor (0-3 gol olasılığı %69, 4+ gol riski %31).
**Skor beklentisi:** 1-1 veya 2-1
```

## Teknik Detaylar

**Dosyalar:**
- `app/skor-tahmini/aiCommentary.ts` - Frontend (commit 10e4968)
- `backend/score_prediction_analyzer.py` - Backend (güncellendi, restart gerekli)

**Yeni Fonksiyonlar:**
```typescript
generateScorePredictions(homeExpected, awayExpected) → "1-1 veya 1-0"
```

**Dinamik Mantık:**
- 6 farklı senaryo (net ev, hafif ev, dengeli, hafif deplasman, net deplasman, düşük skorlu)
- Her senaryo için özel açıklama cümleleri
- Beklenen gol → yuvarlama → varyasyonlar → formatla
- Hiçbir maçta aynı yorum çıkmaz (data-driven)

**Korunan Özellikler:**
- ✅ Beklenen gol PRIMARY anchor (değişmedi)
- ✅ Poisson %79, %20 olasılıklar (değişmedi)
- ✅ 0-3 gol filtresi (değişmedi)
- ✅ İlk yarı analizi (değişmedi)
- ✅ Tüm istatistikler görünür (gizlenmedi)

**Yeni Özellikler:**
- ✨ Hikaye anlatımı (What will happen?)
- ✨ Bold başlıklar (Key questions)
- ✨ Skor tahmini (Calculated, not random)
- ✨ Maç senaryosu (Flow prediction)
- ✨ Dinamik cümleler (No templates)

## Kullanıcı Deneyimi

**Eskiden:**
> "Hmm, 1.4 gol beklentisi ne demek? Ev sahibi mi kazanır?"

**Şimdi:**
> "Ah tamam, Espanyol gol bulacak, Getafe zor. Muhtemelen 1-0 veya 1-1 biter."

Kullanıcı yorumu okuduktan sonra maçın nasıl geçebileceğini **zihninde canlandırabilir**.

## Deployment

✅ Frontend: Yayında (commit 10e4968)  
⏳ Backend: Güncellendi, restart edildi  
⏳ Test: 20 dakika sonra yeni yorumlar gelecek  

Espanyol-Getafe maçında yeni format görülecek.
