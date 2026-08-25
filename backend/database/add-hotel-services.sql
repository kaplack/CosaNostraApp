CREATE TABLE IF NOT EXISTS hotel_leads (
  id serial PRIMARY KEY, code text NOT NULL UNIQUE, hotel_name text NOT NULL,
  contact_name text NOT NULL, contact_role text, phone text NOT NULL, email text,
  address text NOT NULL, position text NOT NULL, room_count integer, comment text,
  status text NOT NULL DEFAULT 'new', terms_version text NOT NULL,
  privacy_version text NOT NULL, accepted_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS hotels (
  id serial PRIMARY KEY, name text NOT NULL, public_code text NOT NULL UNIQUE,
  address text NOT NULL, position text, commission_rate numeric(5,2) NOT NULL,
  payout_method text, payout_account text, is_active boolean NOT NULL DEFAULT true,
  user_id integer UNIQUE REFERENCES users(id), created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS hotel_settlements (
  id serial PRIMARY KEY, hotel_id integer NOT NULL REFERENCES hotels(id),
  status text NOT NULL DEFAULT 'draft', period_start timestamptz NOT NULL,
  period_end timestamptz NOT NULL, gross_sales numeric(10,2) NOT NULL DEFAULT 0,
  commission_base numeric(10,2) NOT NULL DEFAULT 0,
  commission_total numeric(10,2) NOT NULL DEFAULT 0, paid_at timestamptz,
  payment_method text, payment_reference text,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS is_commissionable boolean;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS hotel_id integer REFERENCES hotels(id);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS hotel_name text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS hotel_room text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS commission_rate numeric(5,2);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS commission_base numeric(10,2) NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS commission_amount numeric(10,2) NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS commission_status text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS commission_breakdown jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS commission_confirmed_at timestamptz;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS hotel_settlement_id integer REFERENCES hotel_settlements(id);
CREATE INDEX IF NOT EXISTS idx_orders_hotel ON orders(hotel_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_unsettled_commission ON orders(hotel_id, commission_status) WHERE hotel_settlement_id IS NULL;
ALTER TABLE hotels ADD COLUMN IF NOT EXISTS lead_id integer UNIQUE REFERENCES hotel_leads(id);

CREATE TABLE IF NOT EXISTS hotel_commission_adjustments (
  id serial PRIMARY KEY, hotel_id integer NOT NULL REFERENCES hotels(id),
  order_id text NOT NULL REFERENCES orders(id), settlement_id integer REFERENCES hotel_settlements(id),
  base_amount numeric(10,2) NOT NULL, commission_amount numeric(10,2) NOT NULL,
  reason text NOT NULL, created_by integer NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE hotel_leads ADD COLUMN IF NOT EXISTS applicant_user_id integer REFERENCES users(id);
CREATE TABLE IF NOT EXISTS hotel_users (
  id serial PRIMARY KEY, hotel_id integer NOT NULL REFERENCES hotels(id) ON DELETE CASCADE,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'owner', is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (hotel_id, user_id)
);
INSERT INTO hotel_users (hotel_id, user_id, role)
SELECT id, user_id, 'owner' FROM hotels WHERE user_id IS NOT NULL
ON CONFLICT (hotel_id, user_id) DO NOTHING;
