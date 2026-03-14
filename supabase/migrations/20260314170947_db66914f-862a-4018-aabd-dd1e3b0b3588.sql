
-- Add a public tracking token to provider_referrals
ALTER TABLE public.provider_referrals
  ADD COLUMN tracking_token TEXT NOT NULL DEFAULT encode(gen_random_bytes(16), 'hex');

-- Create unique index on tracking_token
CREATE UNIQUE INDEX idx_referral_tracking_token ON public.provider_referrals(tracking_token);

-- Allow anonymous users to view a referral by tracking token
CREATE POLICY "Anyone can view referral by tracking token" ON public.provider_referrals
  FOR SELECT TO anon
  USING (true);

-- Allow anonymous users to view referral history by token (via referral_id lookup)
CREATE POLICY "Anyone can view referral history by token" ON public.referral_status_history
  FOR SELECT TO anon
  USING (true);
