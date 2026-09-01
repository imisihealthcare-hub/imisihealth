CREATE TABLE IF NOT EXISTS public.confam_enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  email text NOT NULL,
  phone_number text NOT NULL,
  gender text,
  date_of_birth date,
  address text,
  city text,
  state text,
  billing_cycle text NOT NULL CHECK (billing_cycle IN ('monthly','quarterly','bi_annual','annual')),
  amount_naira integer NOT NULL,
  referral_code text,
  payment_reference text,
  status text NOT NULL DEFAULT 'pending_payment' CHECK (status IN ('pending_payment','active','cancelled','expired')),
  activated_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.confam_enrollments TO authenticated;
GRANT ALL ON public.confam_enrollments TO service_role;

ALTER TABLE public.confam_enrollments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view their own confam enrollments"
ON public.confam_enrollments FOR SELECT TO authenticated
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "Users create their own confam enrollments"
ON public.confam_enrollments FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users update their own confam enrollments"
ON public.confam_enrollments FOR UPDATE TO authenticated
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'super_admin'))
WITH CHECK (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'super_admin'));

CREATE TRIGGER update_confam_enrollments_updated_at
BEFORE UPDATE ON public.confam_enrollments
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();