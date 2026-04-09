
-- Provider settings for xPA customization
CREATE TABLE public.provider_settings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  provider_id UUID NOT NULL UNIQUE,
  specialty TEXT DEFAULT 'general_practice',
  custom_prompt TEXT,
  default_language TEXT DEFAULT 'english',
  facility_name TEXT,
  facility_address TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.provider_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Providers can view own settings"
  ON public.provider_settings FOR SELECT
  USING (provider_id IN (SELECT id FROM providers WHERE user_id = auth.uid()));

CREATE POLICY "Providers can insert own settings"
  ON public.provider_settings FOR INSERT
  WITH CHECK (provider_id IN (SELECT id FROM providers WHERE user_id = auth.uid()));

CREATE POLICY "Providers can update own settings"
  ON public.provider_settings FOR UPDATE
  USING (provider_id IN (SELECT id FROM providers WHERE user_id = auth.uid()));

CREATE TRIGGER update_provider_settings_updated_at
  BEFORE UPDATE ON public.provider_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Consultation vitals recorded per appointment
CREATE TABLE public.consultation_vitals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  appointment_id UUID NOT NULL,
  patient_id UUID NOT NULL,
  provider_id UUID NOT NULL,
  bp_systolic INTEGER,
  bp_diastolic INTEGER,
  temperature_celsius NUMERIC(4,1),
  pulse_bpm INTEGER,
  spo2_percent INTEGER,
  respiratory_rate INTEGER,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.consultation_vitals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Providers can insert vitals"
  ON public.consultation_vitals FOR INSERT
  WITH CHECK (provider_id IN (SELECT id FROM providers WHERE user_id = auth.uid()));

CREATE POLICY "Providers can view vitals for their patients"
  ON public.consultation_vitals FOR SELECT
  USING (provider_id IN (SELECT id FROM providers WHERE user_id = auth.uid())
    OR patient_id IN (SELECT a.patient_id FROM appointments a WHERE a.provider_id IN (SELECT p.id FROM providers p WHERE p.user_id = auth.uid())));

CREATE POLICY "Providers can update own vitals"
  ON public.consultation_vitals FOR UPDATE
  USING (provider_id IN (SELECT id FROM providers WHERE user_id = auth.uid()));

CREATE POLICY "Patients can view their own vitals"
  ON public.consultation_vitals FOR SELECT
  USING (patient_id IN (SELECT id FROM patients WHERE user_id = auth.uid()));

CREATE POLICY "Admins can view all vitals"
  ON public.consultation_vitals FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_consultation_vitals_updated_at
  BEFORE UPDATE ON public.consultation_vitals
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
