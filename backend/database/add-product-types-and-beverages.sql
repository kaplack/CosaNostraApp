BEGIN;

ALTER TABLE menu_categories
ADD COLUMN IF NOT EXISTS product_type text NOT NULL DEFAULT 'pizza';

ALTER TABLE menu_categories
DROP CONSTRAINT IF EXISTS menu_categories_product_type_check;

ALTER TABLE menu_categories
ADD CONSTRAINT menu_categories_product_type_check
CHECK (product_type IN ('pizza', 'beverage', 'other'));

ALTER TABLE menu_items
ADD COLUMN IF NOT EXISTS presentation text;

-- Algunas instalaciones antiguas crearon menu_items.id sin autoincremento.
CREATE SEQUENCE IF NOT EXISTS menu_items_id_seq;
ALTER SEQUENCE menu_items_id_seq OWNED BY menu_items.id;
ALTER TABLE menu_items ALTER COLUMN id SET DEFAULT nextval('menu_items_id_seq');
SELECT setval(
  'menu_items_id_seq',
  COALESCE((SELECT MAX(id) FROM menu_items), 0) + 1,
  false
);

COMMIT;
