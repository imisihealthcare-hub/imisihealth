
-- Provider-to-provider referral tracking
CREATE TABLE public.provider_referrals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  referring_provider_id UUID NOT NULL REFERENCES public.providers(id),
  receiving_provider_id UUID NOT NULL REFERENCES public.providers(id),
  patient_name TEXT NOT NULL,
  patient_phone TEXT,
  patient_notes TEXT,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.provider_referrals ENABLE ROW LEVEL SECURITY;

-- Referring provider can insert
CREATE POLICY "Providers can create referrals" ON public.provider_referrals
  FOR INSERT TO authenticated
  WITH CHECK (referring_provider_id IN (
    SELECT id FROM public.providers WHERE user_id = auth.uid()
  ));

-- Both referring and receiving providers can view
CREATE POLICY "Providers can view their referrals" ON public.provider_referrals
  FOR SELECT TO authenticated
  USING (
    referring_provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid())
    OR receiving_provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid())
  );

-- Both can update
CREATE POLICY "Providers can update their referrals" ON public.provider_referrals
  FOR UPDATE TO authenticated
  USING (
    referring_provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid())
    OR receiving_provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid())
  );

-- Allow public read of providers for marketplace (only approved ones)
CREATE POLICY "Anyone can view approved providers" ON public.providers
  FOR SELECT TO anon
  USING (verification_status = 'approved');
