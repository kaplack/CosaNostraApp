BEGIN;

CREATE TABLE IF NOT EXISTS menu_categories (
  id serial PRIMARY KEY,
  name text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO menu_categories (name, slug, display_order, is_active)
VALUES
  ('Clásicas', 'clasicas', 1, true),
  ('Peruanas', 'peruanas', 2, true),
  ('Especiales', 'especiales', 3, true)
ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, display_order = EXCLUDED.display_order, is_active = true, updated_at = now();

ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS category_id integer;
UPDATE menu_items SET category_id = (SELECT id FROM menu_categories WHERE slug = 'clasicas') WHERE category_id IS NULL;
ALTER TABLE menu_items ALTER COLUMN category_id SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'menu_items_category_id_fkey') THEN
    ALTER TABLE menu_items ADD CONSTRAINT menu_items_category_id_fkey FOREIGN KEY (category_id) REFERENCES menu_categories(id);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_menu_items_category_id ON menu_items(category_id);
COMMIT;
