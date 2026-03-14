
CREATE TABLE public.confam_payment_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_user_id uuid NOT NULL,
  plan_type text NOT NULL,
  amount numeric NOT NULL,
  share_token text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  status text NOT NULL DEFAULT 'pending',
  payer_name text,
  payer_email text,
  payer_user_id uuid,
  message text,
  settled_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.confam_payment_requests ENABLE ROW LEVEL SECURITY;

-- Patients can view their own requests
CREATE POLICY "Patients can view their own requests"
ON public.confam_payment_requests FOR SELECT
TO authenticated
USING (auth.uid() = patient_user_id);

-- Patients can create their own requests
CREATE POLICY "Patients can create their own requests"
ON public.confam_payment_requests FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = patient_user_id);

-- Patients can update their own requests
CREATE POLICY "Patients can update their own requests"
ON public.confam_payment_requests FOR UPDATE
TO authenticated
USING (auth.uid() = patient_user_id);

-- Anyone authenticated can view requests by share_token (for payers)
CREATE POLICY "Authenticated users can view requests by token"
ON public.confam_payment_requests FOR SELECT
TO authenticated
USING (true);

-- Allow anonymous SELECT for public payment page
CREATE POLICY "Public can view requests by token"
ON public.confam_payment_requests FOR SELECT
TO anon
USING (true);

-- Trigger for updated_at
CREATE TRIGGER update_confam_payment_requests_updated_at
  BEFORE UPDATE ON public.confam_payment_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
