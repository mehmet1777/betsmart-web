-- Add first half statistics columns to score_predictions table
-- Run this in Supabase SQL Editor

ALTER TABLE score_predictions 
ADD COLUMN IF NOT EXISTS first_half_home_attack FLOAT DEFAULT 0,
ADD COLUMN IF NOT EXISTS first_half_home_defense FLOAT DEFAULT 0,
ADD COLUMN IF NOT EXISTS first_half_away_attack FLOAT DEFAULT 0,
ADD COLUMN IF NOT EXISTS first_half_away_defense FLOAT DEFAULT 0,
ADD COLUMN IF NOT EXISTS first_half_home_expected FLOAT DEFAULT 0,
ADD COLUMN IF NOT EXISTS first_half_away_expected FLOAT DEFAULT 0,
ADD COLUMN IF NOT EXISTS first_half_total_expected FLOAT DEFAULT 0;

-- Verify columns were added
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'score_predictions' 
AND column_name LIKE 'first_half%'
ORDER BY ordinal_position;
