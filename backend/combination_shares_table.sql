-- BetSmart İY/MS Kombinasyon Paylaşım Tablosu
-- Bu tablo kullanıcıların oluşturduğu kombinasyonları ve paylaşım bilgilerini saklar

CREATE TABLE IF NOT EXISTS combination_shares (
    id BIGSERIAL PRIMARY KEY,
    share_code TEXT UNIQUE NOT NULL,
    match1_uuid TEXT NOT NULL,
    match2_uuid TEXT NOT NULL,
    match1_info JSONB NOT NULL,
    match2_info JSONB NOT NULL,
    coupons JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index'ler
CREATE INDEX IF NOT EXISTS idx_combination_shares_share_code ON combination_shares(share_code);
CREATE INDEX IF NOT EXISTS idx_combination_shares_created_at ON combination_shares(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_combination_shares_match1 ON combination_shares(match1_uuid);
CREATE INDEX IF NOT EXISTS idx_combination_shares_match2 ON combination_shares(match2_uuid);

-- Updated_at trigger
CREATE OR REPLACE FUNCTION update_combination_shares_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_combination_shares_updated_at
    BEFORE UPDATE ON combination_shares
    FOR EACH ROW
    EXECUTE FUNCTION update_combination_shares_updated_at();

-- Yorum
COMMENT ON TABLE combination_shares IS 'İY/MS kombinasyon paylaşım verileri';
COMMENT ON COLUMN combination_shares.share_code IS 'Benzersiz paylaşım kodu (12 karakter)';
COMMENT ON COLUMN combination_shares.match1_info IS 'Birinci maç bilgileri (home_team, away_team, league, datetime)';
COMMENT ON COLUMN combination_shares.match2_info IS 'İkinci maç bilgileri (home_team, away_team, league, datetime)';
COMMENT ON COLUMN combination_shares.coupons IS '20 kuponun detayları (array of coupon objects)';
