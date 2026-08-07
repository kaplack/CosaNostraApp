CREATE TABLE IF NOT EXISTS promotions (
  id serial PRIMARY KEY,
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text,
  type text NOT NULL CHECK (type IN ('combo', 'battle')),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'paused', 'archived')),
  image_url text,
  image_key text,
  fixed_price numeric(10,2) CHECK (fixed_price >= 0),
  content jsonb NOT NULL DEFAULT '{}',
  active_days integer[] NOT NULL DEFAULT '{}',
  starts_at timestamptz,
  ends_at timestamptz,
  start_time time,
  end_time time,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_promotions_schedule ON promotions (status, starts_at, ends_at);
ALTER TABLE promotions ADD COLUMN IF NOT EXISTS image_key text;
