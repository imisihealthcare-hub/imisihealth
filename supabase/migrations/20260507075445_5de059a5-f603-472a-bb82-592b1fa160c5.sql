
-- Care requests for under-10-min emergency intake wizard
CREATE TABLE public.care_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('consultation','diagnostics','treatment','pharmacy')),
  urgency TEXT NOT NULL CHECK (urgency IN ('emergency','urgent','soon','routine')),
  chief_complaint TEXT NOT NULL,
  symptoms TEXT,
  duration TEXT,
  location_text TEXT,
  latitude NUMERIC,
  longitude NUMERIC,
  contact_phone TEXT,
  preferred_provider_type TEXT,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','matching','provider_assigned','in_progress','completed','cancelled')),
  matched_provider_id UUID,
  next_step TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.care_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own care requests"
ON public.care_requests FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can create own care requests"
ON public.care_requests FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own care requests"
ON public.care_requests FOR UPDATE TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all care requests"
ON public.care_requests FOR SELECT TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "Admins can update care requests"
ON public.care_requests FOR UPDATE TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'super_admin'::app_role));

CREATE TRIGGER update_care_requests_updated_at
BEFORE UPDATE ON public.care_requests
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_care_requests_user ON public.care_requests(user_id, created_at DESC);
CREATE INDEX idx_care_requests_status ON public.care_requests(status);
