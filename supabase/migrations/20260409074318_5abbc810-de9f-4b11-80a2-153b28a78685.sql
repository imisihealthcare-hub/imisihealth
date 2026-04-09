
-- Create consultation_notes table for xPA AI outputs
CREATE TABLE public.consultation_notes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  appointment_id UUID REFERENCES public.appointments(id) ON DELETE SET NULL,
  patient_id UUID NOT NULL,
  provider_id UUID NOT NULL,
  note_type TEXT NOT NULL CHECK (note_type IN ('soap_note', 'differential_diagnosis', 'prescription', 'referral', 'freeform')),
  content TEXT NOT NULL,
  chief_complaint TEXT,
  consultation_input TEXT,
  language TEXT DEFAULT 'english',
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.consultation_notes ENABLE ROW LEVEL SECURITY;

-- Providers can view notes they created
CREATE POLICY "Providers can view own consultation notes"
ON public.consultation_notes FOR SELECT TO authenticated
USING (provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid()));

-- Providers can insert notes for their appointments
CREATE POLICY "Providers can create consultation notes"
ON public.consultation_notes FOR INSERT TO authenticated
WITH CHECK (provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid()));

-- Providers can update their own notes
CREATE POLICY "Providers can update own consultation notes"
ON public.consultation_notes FOR UPDATE TO authenticated
USING (provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid()));

-- Patients can view notes about them
CREATE POLICY "Patients can view their consultation notes"
ON public.consultation_notes FOR SELECT TO authenticated
USING (patient_id IN (SELECT id FROM public.patients WHERE user_id = auth.uid()));

-- Admins can view all
CREATE POLICY "Admins can view all consultation notes"
ON public.consultation_notes FOR SELECT TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- Super admins can view all
CREATE POLICY "Super admins can view all consultation notes"
ON public.consultation_notes FOR SELECT TO authenticated
USING (has_role(auth.uid(), 'super_admin'::app_role));

-- Timestamp trigger
CREATE TRIGGER update_consultation_notes_updated_at
BEFORE UPDATE ON public.consultation_notes
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Index for efficient lookups
CREATE INDEX idx_consultation_notes_patient ON public.consultation_notes(patient_id);
CREATE INDEX idx_consultation_notes_provider ON public.consultation_notes(provider_id);
CREATE INDEX idx_consultation_notes_appointment ON public.consultation_notes(appointment_id);
