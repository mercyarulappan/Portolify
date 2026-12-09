-- 001_init.sql: Initial PostgreSQL schema for Portfolify

CREATE TABLE IF NOT EXISTS user_trials (
  user_id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_user_trials_email ON user_trials (email);

CREATE TABLE IF NOT EXISTS portfolios (
  id UUID PRIMARY KEY,
  owner_id TEXT NOT NULL,
  slug TEXT UNIQUE,
  draft JSONB NOT NULL,
  published_snapshot JSONB,
  published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_portfolios_owner_id ON portfolios (owner_id);
CREATE INDEX IF NOT EXISTS idx_portfolios_slug ON portfolios (slug) WHERE slug IS NOT NULL;

CREATE TABLE IF NOT EXISTS custom_templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  entry_path TEXT NOT NULL,
  preview_video_path TEXT,
  preview_image_paths JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
