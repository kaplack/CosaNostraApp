CREATE TABLE IF NOT EXISTS menu_items (
  id integer PRIMARY KEY,
  name text NOT NULL,
  unit_price numeric(10, 2) NOT NULL CHECK (unit_price >= 0),
  ingredients text[] NOT NULL DEFAULT '{}',
  sold_out boolean NOT NULL DEFAULT false,
  image_url text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id text PRIMARY KEY,
  status text NOT NULL DEFAULT 'preparing',
  customer text NOT NULL,
  phone text NOT NULL,
  address text NOT NULL,
  position text,
  priority boolean NOT NULL DEFAULT false,
  estimated_delivery timestamptz NOT NULL,
  cart jsonb NOT NULL,
  order_price numeric(10, 2) NOT NULL CHECK (order_price >= 0),
  priority_price numeric(10, 2) NOT NULL DEFAULT 0 CHECK (priority_price >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders (created_at DESC);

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

-- Hotel partner tables and order commission columns are defined in
-- add-hotel-services.sql so existing installations can apply them safely.
