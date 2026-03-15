
-- Create provider_ratings table
CREATE TABLE public.provider_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_identifier text NOT NULL,
  user_id uuid NOT NULL,
  rating integer NOT NULL CHECK (rating >= 0 AND rating <= 5),
  review_text text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE (provider_identifier, user_id)
);

-- Enable RLS
ALTER TABLE public.provider_ratings ENABLE ROW LEVEL SECURITY;

-- Anyone can view ratings
CREATE POLICY "Anyone can view ratings"
ON public.provider_ratings FOR SELECT
TO public
USING (true);

-- Authenticated users can insert their own ratings
CREATE POLICY "Users can insert their own ratings"
ON public.provider_ratings FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Users can update their own ratings
CREATE POLICY "Users can update their own ratings"
ON public.provider_ratings FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);

-- Users can delete their own ratings
CREATE POLICY "Users can delete their own ratings"
ON public.provider_ratings FOR DELETE
TO authenticated
USING (auth.uid() = user_id);
