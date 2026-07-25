ALTER TABLE public.saved_custom_pizzas
  ADD COLUMN IF NOT EXISTS real_photo_key TEXT,
  ADD COLUMN IF NOT EXISTS real_photo_order_id TEXT,
  ADD COLUMN IF NOT EXISTS real_photo_status TEXT,
  ADD COLUMN IF NOT EXISTS real_photo_uploaded_at TIMESTAMPTZ;

ALTER TABLE public.saved_custom_pizzas
  DROP CONSTRAINT IF EXISTS saved_custom_pizzas_real_photo_status_check;

ALTER TABLE public.saved_custom_pizzas
  ADD CONSTRAINT saved_custom_pizzas_real_photo_status_check
  CHECK (real_photo_status IS NULL OR real_photo_status IN ('pending', 'approved', 'rejected'));

CREATE INDEX IF NOT EXISTS saved_custom_pizzas_real_photo_status_idx
  ON public.saved_custom_pizzas (real_photo_status, real_photo_uploaded_at DESC)
  WHERE real_photo_key IS NOT NULL;
