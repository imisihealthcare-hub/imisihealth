-- Create enum for plan tiers
DO $$ BEGIN
  CREATE TYPE public.dot_hmo_plan AS ENUM ('coral', 'emerald', 'beryl', 'diamond');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.dot_hmo_coverage AS ENUM ('individual', 'family');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.dot_hmo_payment_status AS ENUM ('pending_payment', 'paid', 'cancelled', 'failed');
EXCEPTION WHEN duplicate_object THEN null; END $$;

CREATE TABLE IF NOT EXISTS public.dot_hmo_enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  surname text NOT NULL,
  first_name text NOT NULL,
  other_name text,
  gender text NOT NULL,
  date_of_birth date NOT NULL,
  nin text NOT NULL,
  phone_number text NOT NULL,
  email text NOT NULL,
  address text NOT NULL,
  city text NOT NULL,
  state text NOT NULL,
  plan public.dot_hmo_plan NOT NULL,
  coverage public.dot_hmo_coverage NOT NULL,
  amount_naira integer NOT NULL,
  payment_method text NOT NULL DEFAULT 'bank_transfer',
  payment_reference text,
  payment_status public.dot_hmo_payment_status NOT NULL DEFAULT 'pending_payment',
  paid_at timestamptz,
  welcome_sent_at timestamptz,
  notes text,
  user_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.dot_hmo_enrollments ENABLE ROW LEVEL SECURITY;

-- Anyone (anon + authenticated) can insert their enrollment request
CREATE POLICY "Anyone can submit DOT HMO enrollment"
  ON public.dot_hmo_enrollments
  FOR INSERT
  WITH CHECK (true);

-- Admins can view all enrollments
CREATE POLICY "Admins can view all DOT HMO enrollments"
  ON public.dot_hmo_enrollments
  FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

-- Users can view their own enrollments (when authenticated and matched by user_id)
CREATE POLICY "Users can view own DOT HMO enrollments"
  ON public.dot_hmo_enrollments
  FOR SELECT
  USING (auth.uid() IS NOT NULL AND user_id = auth.uid());

-- Admins can update enrollments
CREATE POLICY "Admins can update DOT HMO enrollments"
  ON public.dot_hmo_enrollments
  FOR UPDATE
  USING (public.has_role(auth.uid(), 'admin'));

-- Admins can delete enrollments
CREATE POLICY "Admins can delete DOT HMO enrollments"
  ON public.dot_hmo_enrollments
  FOR DELETE
  USING (public.has_role(auth.uid(), 'admin'));

-- updated_at trigger
DROP TRIGGER IF EXISTS update_dot_hmo_enrollments_updated_at ON public.dot_hmo_enrollments;
CREATE TRIGGER update_dot_hmo_enrollments_updated_at
  BEFORE UPDATE ON public.dot_hmo_enrollments
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX IF NOT EXISTS idx_dot_hmo_enrollments_status ON public.dot_hmo_enrollments(payment_status);
CREATE INDEX IF NOT EXISTS idx_dot_hmo_enrollments_email ON public.dot_hmo_enrollments(email);
CREATE INDEX IF NOT EXISTS idx_dot_hmo_enrollments_created ON public.dot_hmo_enrollments(created_at DESC);