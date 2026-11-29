-- Add Mackolik-style statistics columns to score_predictions table
-- Run this in Supabase SQL Editor

ALTER TABLE score_predictions 
ADD COLUMN IF NOT EXISTS home_attack FLOAT DEFAULT 0,
ADD COLUMN IF NOT EXISTS home_defense FLOAT DEFAULT 0,
ADD COLUMN IF NOT EXISTS away_attack FLOAT DEFAULT 0,
ADD COLUMN IF NOT EXISTS away_defense FLOAT DEFAULT 0,
ADD COLUMN IF NOT EXISTS home_expected_goal FLOAT DEFAULT 0,
ADD COLUMN IF NOT EXISTS away_expected_goal FLOAT DEFAULT 0,
ADD COLUMN IF NOT EXISTS total_expected_goal FLOAT DEFAULT 0;

-- Verify columns were added
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'score_predictions'
ORDER BY ordinal_position;
