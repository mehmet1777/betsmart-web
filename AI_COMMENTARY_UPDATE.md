# AI Commentary Update - Expected Goals as Primary Anchor

## Problem Identified
The old ratio-based approach caused **inconsistency** between commentary and expected goal values:

**Example: Fajr vs GOL Gohar**
- Attack/Defense ratio: 1.8 / 0.6 = **3.0** (very high)
- Old logic: Said "ciddi tehdit" because ratio > 1.5
- But expected only **1.2 goals** (orta seviyede)
- **INCONSISTENT**: Commentary suggested high threat, but prediction was only 1.2 goals

## Solution: Expected Goals First
Now commentary uses **expected goals as PRIMARY anchor**, with attack/defense as SUPPORTING explanation:

### New Logic
1. **Paragraph 1**: Start with `homeExpected` value → then explain with `homeAttack` vs `awayDefense`
2. **Paragraph 2**: Start with `awayExpected` value → then explain with `awayAttack` vs `homeDefense`
3. **Paragraph 3**: Compare expected goals → overall + 0-3 criteria + 4+ risk
4. **Paragraph 4**: First half (optional)

### Expected Goal Thresholds
- `>= 1.5`: "yüksek gol beklentisi"
- `>= 1.0`: "orta seviyede gol beklentisi"
- `< 1.0`: "düşük gol beklentisi"

### Attack vs Defense Diff Thresholds (Supporting)
- `diff >= 0.6`: "net avantajlı"
- `diff >= 0.3`: "hafif üstün"
- `diff <= -0.3`: Defense stronger (use quality threshold)
- `-0.3 < diff < 0.3`: "birbirine yakın" (balanced)

### Defense Quality Thresholds
- `<= 1.0`: "az gol yiyor"
- `<= 1.3`: "dengeli savunuyor"
- `> 1.3`: "gol yiyen bir savunması var"

## Examples

### Example 1: Fajr vs GOL Gohar (Fixed!)
**Old (Wrong):**
> "Fajr maç başına 1.8 gol üretirken, GOL Gohar 0.6 gol yiyor. Ciddi tehdit oluşturabilir."
> ❌ Expected only 1.2 but said "ciddi tehdit"

**New (Correct):**
> "Fajr 1.2 gol beklentisiyle orta seviyede gol beklentisi taşıyor. Fajr maç başına 1.8 gol üretirken, GOL Gohar deplasmanda 0.6 gol yiyor. Ev sahibinin hücum hattı rakip savunmaya karşı net avantajlı."
> ✅ Primary: "1.2 orta seviyede" (correct)
> ✅ Supporting: "net avantajlı" (explains why)
> ✅ Consistent with expected 1.2

### Example 2: Espanyol vs Getafe (Fixed!)
**Old (Wrong):**
> "Espanyol evinde az gol yiyor (1.6 gol/maç)"
> ❌ 1.6 goals conceded is NOT "az" - it's high!

**New (Correct):**
> "Espanyol evinde gol yiyen bir savunması var (1.6 gol/maç)"
> ✅ Correctly identifies 1.6 as weak defense

## Files Updated

### Frontend
- ✅ `app/skor-tahmini/aiCommentary.ts` - Committed and pushed (3d8fb34)

### Backend
- ⚠️ `backend/score_prediction_analyzer.py` - Updated but NOT in git (backend/ in .gitignore)
- **ACTION REQUIRED**: Deploy backend manually with updated `generate_ai_commentary()` function

## Backend Deployment Checklist
1. Copy updated `generate_ai_commentary()` function from local to production server
2. Restart backend service
3. Wait 20 minutes for next prediction cycle
4. Verify new commentary appears in Supabase `score_predictions.ai_commentary`
5. Test on frontend - check consistency with expected goals

## Verification Tests
Run these test files to verify logic:
```bash
node test_ai_commentary.js      # Espanyol-Getafe case
node test_fajr_case.js          # Fajr ratio problem case
```

Both should show:
- ✅ Expected goal stated FIRST (PRIMARY)
- ✅ Attack/defense explained SECOND (SUPPORTING)
- ✅ No contradiction between expected and commentary
- ✅ Defense quality correctly evaluated (1.6 = "gol yiyen", not "az")

## User Requirements Met
- ✅ "Ortaya çıkan beklenen gol değerleriyle yorumun çelişmemeli"
- ✅ "Karşılaştırma yaparken dengeli, güçlü, zayıf gibi ifadeleri rastgele kullanma"
- ✅ "Beklenen gol değerleriyle yorumun mutlaka tutarlı olsun"
- ✅ "AI yorumunda savunma değerlendirmesini ters yapma" (1.6 = weak, not strong)
- ✅ Commentary explains HOW stats interact, not just repeat numbers
