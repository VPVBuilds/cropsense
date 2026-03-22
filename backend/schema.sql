-- ═══════════════════════════════════════════════════════
--  CropSense Supabase Schema
--  Run this in: Supabase → SQL Editor → New Query → Run
-- ═══════════════════════════════════════════════════════

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  email       TEXT UNIQUE NOT NULL,
  state       TEXT NOT NULL,
  district    TEXT NOT NULL,
  language    TEXT NOT NULL DEFAULT 'en',
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Recommendations table
CREATE TABLE IF NOT EXISTS recommendations (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID REFERENCES users(id) ON DELETE SET NULL,
  name              TEXT,
  state             TEXT,
  district          TEXT,
  nitrogen          FLOAT NOT NULL,
  phosphorus        FLOAT NOT NULL,
  potassium         FLOAT NOT NULL,
  temperature       FLOAT NOT NULL,
  humidity          FLOAT NOT NULL,
  ph                FLOAT NOT NULL,
  rainfall          FLOAT NOT NULL,
  location          TEXT,
  recommended_crop  TEXT NOT NULL,
  confidence        FLOAT NOT NULL,
  risk_level        TEXT,
  estimated_profit  TEXT,
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

-- Index for fast user lookup
CREATE INDEX IF NOT EXISTS idx_recommendations_user_id ON recommendations(user_id);
CREATE INDEX IF NOT EXISTS idx_recommendations_crop    ON recommendations(recommended_crop);
