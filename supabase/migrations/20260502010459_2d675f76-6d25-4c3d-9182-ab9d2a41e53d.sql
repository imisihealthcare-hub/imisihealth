
-- Enums
DO $$ BEGIN
  CREATE TYPE public.payment_purpose AS ENUM ('appointment','marketplace_service','hmo_enrollment','confam_plan','wallet_topup','other');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.payment_method AS ENUM ('card','wallet','bank');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.payment_provider AS ENUM ('paystack','imisipay','dot_bank','manual');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.payment_status AS ENUM ('pending','paid','failed','refunded','cancelled');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.payout_status AS ENUM ('queued','processing','paid','failed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Payments table
CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  reference text NOT NULL UNIQUE,
  purpose public.payment_purpose NOT NULL,
  amount numeric(12,2) NOT NULL CHECK (amount > 0),
  currency text NOT NULL DEFAULT 'NGN',
  method public.payment_method NOT NULL,
  provider public.payment_provider NOT NULL,
  status public.payment_status NOT NULL DEFAULT 'pending',
  related_entity_type text,
  related_entity_id uuid,
  provider_id uuid,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_payments_user_id ON public.payments(user_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON public.payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_purpose ON public.payments(purpose);
CREATE INDEX IF NOT EXISTS idx_payments_related ON public.payments(related_entity_type, related_entity_id);

ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own payments" ON public.payments
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins view all payments" ON public.payments
  FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins update payments" ON public.payments
  FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER payments_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Provider payouts table
CREATE TABLE IF NOT EXISTS public.provider_payouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
  payment_id uuid NOT NULL REFERENCES public.payments(id) ON DELETE CASCADE,
  gross_amount numeric(12,2) NOT NULL,
  platform_fee numeric(12,2) NOT NULL,
  net_amount numeric(12,2) NOT NULL,
  status public.payout_status NOT NULL DEFAULT 'queued',
  payout_method text,
  payout_reference text,
  paid_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_payouts_provider ON public.provider_payouts(provider_id);
CREATE INDEX IF NOT EXISTS idx_payouts_status ON public.provider_payouts(status);

ALTER TABLE public.provider_payouts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Providers view own payouts" ON public.provider_payouts
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.providers p WHERE p.id = provider_payouts.provider_id AND p.user_id = auth.uid())
  );
CREATE POLICY "Admins view all payouts" ON public.provider_payouts
  FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins manage payouts" ON public.provider_payouts
  FOR ALL USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER provider_payouts_updated_at
  BEFORE UPDATE ON public.provider_payouts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Platform settings (single-row config)
CREATE TABLE IF NOT EXISTS public.platform_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  platform_fee_percent numeric(5,2) NOT NULL DEFAULT 10.00 CHECK (platform_fee_percent >= 0 AND platform_fee_percent <= 50),
  bank_account_name text NOT NULL DEFAULT 'imisi HealthCARE LTD',
  bank_account_number text NOT NULL DEFAULT '1006790022',
  bank_name text NOT NULL DEFAULT 'DOT Microfinance Bank',
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.platform_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read settings" ON public.platform_settings
  FOR SELECT USING (true);
CREATE POLICY "Admins update settings" ON public.platform_settings
  FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));

-- Link appointments to payments
ALTER TABLE public.appointments
  ADD COLUMN IF NOT EXISTS payment_id uuid REFERENCES public.payments(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_appointments_payment ON public.appointments(payment_id);
