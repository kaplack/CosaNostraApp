ALTER TABLE public.saved_custom_pizzas
  ADD COLUMN IF NOT EXISTS public_description TEXT;

CREATE TABLE IF NOT EXISTS public.pizza_likes (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  saved_pizza_id INTEGER NOT NULL REFERENCES public.saved_custom_pizzas(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, saved_pizza_id)
);

CREATE TABLE IF NOT EXISTS public.pizza_comments (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  saved_pizza_id INTEGER NOT NULL REFERENCES public.saved_custom_pizzas(id) ON DELETE CASCADE,
  body TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 500),
  status TEXT NOT NULL DEFAULT 'approved' CHECK (status IN ('approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS pizza_likes_saved_pizza_id_idx ON public.pizza_likes(saved_pizza_id);
CREATE INDEX IF NOT EXISTS pizza_comments_saved_pizza_id_idx ON public.pizza_comments(saved_pizza_id, created_at DESC);
