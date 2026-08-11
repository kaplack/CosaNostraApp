CREATE TABLE IF NOT EXISTS restaurant_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  opening_time varchar(5) NOT NULL DEFAULT '19:00',
  closing_time varchar(5) NOT NULL DEFAULT '23:00',
  timezone text NOT NULL DEFAULT 'America/Lima',
  whatsapp_phone text NOT NULL DEFAULT '51901686547',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO restaurant_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
