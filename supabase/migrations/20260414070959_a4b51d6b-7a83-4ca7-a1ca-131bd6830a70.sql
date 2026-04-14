
-- API Partners table for B2B access
CREATE TABLE public.api_partners (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_name TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  api_key TEXT NOT NULL UNIQUE DEFAULT encode(extensions.gen_random_bytes(32), 'hex'),
  is_active BOOLEAN NOT NULL DEFAULT true,
  rate_limit_per_minute INTEGER NOT NULL DEFAULT 60,
  allowed_endpoints TEXT[] NOT NULL DEFAULT ARRAY['search', 'details', 'booking'],
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.api_partners ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage api partners"
ON public.api_partners FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Super admins can manage api partners"
ON public.api_partners FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'super_admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'super_admin'::app_role));

-- API Usage Logs table
CREATE TABLE public.api_usage_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  partner_id UUID NOT NULL REFERENCES public.api_partners(id),
  endpoint TEXT NOT NULL,
  method TEXT NOT NULL DEFAULT 'GET',
  request_params JSONB DEFAULT '{}'::jsonb,
  response_status INTEGER NOT NULL,
  response_time_ms INTEGER,
  ip_address TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.api_usage_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view api usage logs"
ON public.api_usage_logs FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Super admins can view api usage logs"
ON public.api_usage_logs FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'super_admin'::app_role));

-- Index for fast lookups
CREATE INDEX idx_api_partners_api_key ON public.api_partners(api_key);
CREATE INDEX idx_api_usage_logs_partner_id ON public.api_usage_logs(partner_id);
CREATE INDEX idx_api_usage_logs_created_at ON public.api_usage_logs(created_at);

-- Trigger for updated_at
CREATE TRIGGER update_api_partners_updated_at
BEFORE UPDATE ON public.api_partners
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
