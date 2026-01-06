-- Create table to track sent reminders
CREATE TABLE public.appointment_reminders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  appointment_id UUID NOT NULL REFERENCES public.appointments(id) ON DELETE CASCADE,
  reminder_type TEXT NOT NULL CHECK (reminder_type IN ('24h_patient', '12h_patient', '24h_provider', '12h_provider')),
  sent_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(appointment_id, reminder_type)
);

-- Enable RLS
ALTER TABLE public.appointment_reminders ENABLE ROW LEVEL SECURITY;

-- Admin-only access (reminders are managed by the system)
CREATE POLICY "Admins can manage reminders"
ON public.appointment_reminders
FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

-- Create index for efficient lookups
CREATE INDEX idx_appointment_reminders_appointment_id ON public.appointment_reminders(appointment_id);

-- Enable pg_cron and pg_net extensions for scheduled jobs
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;