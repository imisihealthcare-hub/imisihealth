
-- Create provider_services table for providers to list their offered services
CREATE TABLE public.provider_services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
  service_name text NOT NULL,
  description text,
  price numeric DEFAULT 0,
  currency text NOT NULL DEFAULT 'NGN',
  duration_minutes integer DEFAULT 30,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.provider_services ENABLE ROW LEVEL SECURITY;

-- Anyone can view active services
CREATE POLICY "Anyone can view active provider services"
ON public.provider_services FOR SELECT
TO public
USING (is_active = true);

-- Providers can view all their own services
CREATE POLICY "Providers can view own services"
ON public.provider_services FOR SELECT
TO authenticated
USING (provider_id IN (SELECT id FROM providers WHERE user_id = auth.uid()));

-- Providers can insert their own services
CREATE POLICY "Providers can insert own services"
ON public.provider_services FOR INSERT
TO authenticated
WITH CHECK (provider_id IN (SELECT id FROM providers WHERE user_id = auth.uid()));

-- Providers can update their own services
CREATE POLICY "Providers can update own services"
ON public.provider_services FOR UPDATE
TO authenticated
USING (provider_id IN (SELECT id FROM providers WHERE user_id = auth.uid()));

-- Providers can delete their own services
CREATE POLICY "Providers can delete own services"
ON public.provider_services FOR DELETE
TO authenticated
USING (provider_id IN (SELECT id FROM providers WHERE user_id = auth.uid()));
