
-- Add webhook fields to api_partners
ALTER TABLE public.api_partners
  ADD COLUMN webhook_url TEXT DEFAULT NULL,
  ADD COLUMN webhook_secret TEXT NOT NULL DEFAULT encode(extensions.gen_random_bytes(32), 'hex');

-- Webhook delivery log
CREATE TABLE public.webhook_delivery_log (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  partner_id UUID NOT NULL REFERENCES public.api_partners(id),
  appointment_id UUID NOT NULL,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  delivery_status TEXT NOT NULL DEFAULT 'pending',
  response_status INTEGER,
  response_body TEXT,
  retry_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  delivered_at TIMESTAMP WITH TIME ZONE
);

ALTER TABLE public.webhook_delivery_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view webhook logs"
ON public.webhook_delivery_log FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Super admins can view webhook logs"
ON public.webhook_delivery_log FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'super_admin'::app_role));

CREATE INDEX idx_webhook_log_partner ON public.webhook_delivery_log(partner_id);
CREATE INDEX idx_webhook_log_appointment ON public.webhook_delivery_log(appointment_id);
