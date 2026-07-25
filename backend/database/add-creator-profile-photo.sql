ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS profile_photo_key TEXT,
  ADD COLUMN IF NOT EXISTS profile_photo_status TEXT,
  ADD COLUMN IF NOT EXISTS profile_photo_uploaded_at TIMESTAMPTZ;

ALTER TABLE public.users
  DROP CONSTRAINT IF EXISTS users_profile_photo_status_check;

ALTER TABLE public.users
  ADD CONSTRAINT users_profile_photo_status_check
  CHECK (profile_photo_status IS NULL OR profile_photo_status IN ('pending', 'approved', 'rejected'));

CREATE INDEX IF NOT EXISTS users_profile_photo_status_idx
  ON public.users (profile_photo_status, profile_photo_uploaded_at DESC)
  WHERE profile_photo_key IS NOT NULL;
