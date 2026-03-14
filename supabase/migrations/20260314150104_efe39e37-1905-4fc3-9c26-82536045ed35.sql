
-- Referral codes table
CREATE TABLE public.referral_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  code text NOT NULL UNIQUE,
  total_earned numeric NOT NULL DEFAULT 0,
  total_paid_out numeric NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.referral_codes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view referral codes" ON public.referral_codes FOR SELECT TO public USING (true);
CREATE POLICY "Users can insert their own referral code" ON public.referral_codes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own referral code" ON public.referral_codes FOR UPDATE TO authenticated USING (auth.uid() = user_id);

-- Referral signups table
CREATE TABLE public.referral_signups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  referral_code_id uuid NOT NULL REFERENCES public.referral_codes(id) ON DELETE CASCADE,
  referred_user_id uuid NOT NULL,
  referred_name text,
  plan_type text,
  amount_paid numeric NOT NULL DEFAULT 0,
  is_fully_paid boolean NOT NULL DEFAULT false,
  commission_amount numeric NOT NULL DEFAULT 0,
  commission_paid boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.referral_signups ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view referral signups" ON public.referral_signups FOR SELECT TO public USING (true);
CREATE POLICY "Service can insert referral signups" ON public.referral_signups FOR INSERT TO authenticated WITH CHECK (auth.uid() = referred_user_id);
CREATE POLICY "Service can update referral signups" ON public.referral_signups FOR UPDATE TO authenticated USING (
  referral_code_id IN (SELECT id FROM public.referral_codes WHERE user_id = auth.uid())
  OR auth.uid() = referred_user_id
);

-- Trigger for updated_at
CREATE TRIGGER update_referral_codes_updated_at BEFORE UPDATE ON public.referral_codes FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_referral_signups_updated_at BEFORE UPDATE ON public.referral_signups FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
