# Mackolik-Style Statistics - Deployment Guide

## Overview
Added Mackolik-style attack/defense/expected goal statistics to score predictions.

**Changes:**
- Backend now calculates: `home_attack`, `home_defense`, `away_attack`, `away_defense`, `home_expected_goal`, `away_expected_goal`, `total_expected_goal`
- Frontend StatsCard displays "Hücum/Savunma Karşılaştırması" table matching Mackolik format
- page.tsx passes new props to StatsCard component

## Step 1: Add Supabase Columns (CRITICAL)

**Run this in Supabase SQL Editor:**

```sql
ALTER TABLE score_predictions 
ADD COLUMN IF NOT EXISTS home_attack FLOAT DEFAULT 0,
ADD COLUMN IF NOT EXISTS home_defense FLOAT DEFAULT 0,
ADD COLUMN IF NOT EXISTS away_attack FLOAT DEFAULT 0,
ADD COLUMN IF NOT EXISTS away_defense FLOAT DEFAULT 0,
ADD COLUMN IF NOT EXISTS home_expected_goal FLOAT DEFAULT 0,
ADD COLUMN IF NOT EXISTS away_expected_goal FLOAT DEFAULT 0,
ADD COLUMN IF NOT EXISTS total_expected_goal FLOAT DEFAULT 0;
```

**Verify columns:**
```sql
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'score_predictions'
ORDER BY ordinal_position;
```

You should see the 7 new FLOAT columns at the end.

## Step 2: Commit Changes

```bash
git add -A
git commit -m "Add Mackolik-style attack/defense/expected goal statistics

- Backend calculates home/away attack and defense averages
- Backend calculates expected goals using attack vs defense formula
- Frontend displays Hücum/Savunma Karşılaştırması table
- Added 7 new columns to score_predictions table
- Updated StatsCard component with new props
- Updated page.tsx Prediction interface"
git push origin main
```

## Step 3: Run Backend Analyzer

After Vercel deployment completes:

```bash
cd backend
python score_prediction_analyzer.py
```

This will:
- Analyze all future matches
- Calculate new statistics fields
- Insert/update predictions in Supabase with new columns

## Step 4: Verify on Vercel

1. Wait for Vercel deployment to complete
2. Visit: `https://your-app.vercel.app/skor-tahmini`
3. Enter password: `Bet17`
4. Expand any match card
5. You should see the new "Hücum/Savunma Karşılaştırması" table with:
   - **Attığı gol**: Home/Away attack averages
   - **Yediği gol**: Home/Away defense averages  
   - **Beklenen gol**: Home/Away expected goals + Total

## Example Display

For R. Sociedad vs Sevilla:
- **Sociedad**: Attığı 1.2 | Yediği 1.6 | Beklenen 1.0
- **Sevilla**: Attığı 1.4 | Yediği 0.8 | Beklenen 1.5
- **Toplam Beklenen**: 2.5 gol

## Technical Details

**Backend Formula:**
```python
home_attack = home_goals_for / 5  # Average goals scored
home_defense = home_goals_against / 5  # Average goals conceded
home_expected_goal = (home_attack + away_defense) / 2
away_expected_goal = (away_attack + home_defense) / 2
total_expected_goal = home_expected_goal + away_expected_goal
```

**Frontend Component:**
- `StatsCard.tsx` - New "Hücum/Savunma Karşılaştırması" table
- Displays 3 rows: Attığı gol, Yediği gol, Beklenen gol
- Responsive layout with proper Turkish labels

## Files Modified

1. `backend/score_prediction_analyzer.py` - Added stat calculations and return dict
2. `app/skor-tahmini/StatsCard.tsx` - Added new stats table component
3. `app/skor-tahmini/page.tsx` - Updated Prediction interface and props
4. `ADD_COLUMNS.sql` - SQL script for adding new columns

## Rollback Plan

If issues occur:

1. **Remove new columns from Supabase:**
```sql
ALTER TABLE score_predictions 
DROP COLUMN IF EXISTS home_attack,
DROP COLUMN IF EXISTS home_defense,
DROP COLUMN IF EXISTS away_attack,
DROP COLUMN IF EXISTS away_defense,
DROP COLUMN IF EXISTS home_expected_goal,
DROP COLUMN IF EXISTS away_expected_goal,
DROP COLUMN IF EXISTS total_expected_goal;
```

2. **Revert git commit:**
```bash
git revert HEAD
git push origin main
```

## Notes

- Cache set to 60 minutes (3600s) to protect Vercel limits
- Backend analyzer runs every 20 minutes automatically
- Password protection uses sessionStorage (expires on browser close)
- All calculations based on last 5 matches (rolling average)
