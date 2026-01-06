-- Create appointment status enum
CREATE TYPE public.appointment_status AS ENUM (
  'pending',
  'confirmed',
  'completed',
  'cancelled',
  'rescheduled',
  'no_show'
);

-- Create appointments table
CREATE TABLE public.appointments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  provider_id UUID NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
  appointment_date DATE NOT NULL,
  appointment_time TIME NOT NULL,
  status appointment_status NOT NULL DEFAULT 'pending',
  service_type TEXT,
  notes TEXT,
  patient_notes TEXT,
  provider_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add location columns to patients and providers for proximity matching
ALTER TABLE public.patients 
ADD COLUMN IF NOT EXISTS latitude DECIMAL(10, 8),
ADD COLUMN IF NOT EXISTS longitude DECIMAL(11, 8);

ALTER TABLE public.providers
ADD COLUMN IF NOT EXISTS latitude DECIMAL(10, 8),
ADD COLUMN IF NOT EXISTS longitude DECIMAL(11, 8),
ADD COLUMN IF NOT EXISTS available_hours JSONB DEFAULT '{"monday": {"start": "09:00", "end": "17:00"}, "tuesday": {"start": "09:00", "end": "17:00"}, "wednesday": {"start": "09:00", "end": "17:00"}, "thursday": {"start": "09:00", "end": "17:00"}, "friday": {"start": "09:00", "end": "17:00"}}';

-- Enable RLS
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;

-- RLS Policies for appointments

-- Patients can view their own appointments
CREATE POLICY "Patients can view their own appointments"
ON public.appointments
FOR SELECT
TO authenticated
USING (
  patient_id IN (
    SELECT id FROM public.patients WHERE user_id = auth.uid()
  )
);

-- Providers can view appointments for them
CREATE POLICY "Providers can view their appointments"
ON public.appointments
FOR SELECT
TO authenticated
USING (
  provider_id IN (
    SELECT id FROM public.providers WHERE user_id = auth.uid()
  )
);

-- Patients can create appointments
CREATE POLICY "Patients can create appointments"
ON public.appointments
FOR INSERT
TO authenticated
WITH CHECK (
  patient_id IN (
    SELECT id FROM public.patients WHERE user_id = auth.uid()
  )
);

-- Patients can update their own appointments (cancel, reschedule)
CREATE POLICY "Patients can update their appointments"
ON public.appointments
FOR UPDATE
TO authenticated
USING (
  patient_id IN (
    SELECT id FROM public.patients WHERE user_id = auth.uid()
  )
);

-- Providers can update appointments for them (confirm, complete, etc.)
CREATE POLICY "Providers can update their appointments"
ON public.appointments
FOR UPDATE
TO authenticated
USING (
  provider_id IN (
    SELECT id FROM public.providers WHERE user_id = auth.uid()
  )
);

-- Admins can view all appointments
CREATE POLICY "Admins can view all appointments"
ON public.appointments
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'));

-- Create trigger for updated_at
CREATE TRIGGER update_appointments_updated_at
BEFORE UPDATE ON public.appointments
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to find nearby providers
CREATE OR REPLACE FUNCTION public.find_nearby_providers(
  patient_lat DECIMAL,
  patient_lng DECIMAL,
  provider_type_filter TEXT DEFAULT NULL,
  max_distance_km INTEGER DEFAULT 50
)
RETURNS TABLE (
  id UUID,
  full_name TEXT,
  provider_type TEXT,
  address TEXT,
  phone_number TEXT,
  distance_km DECIMAL
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.id,
    p.full_name,
    p.provider_type::TEXT,
    p.address,
    p.phone_number,
    ROUND(
      (6371 * acos(
        cos(radians(patient_lat)) * cos(radians(p.latitude)) *
        cos(radians(p.longitude) - radians(patient_lng)) +
        sin(radians(patient_lat)) * sin(radians(p.latitude))
      ))::DECIMAL, 2
    ) AS distance_km
  FROM public.providers p
  WHERE p.verification_status = 'approved'
    AND p.latitude IS NOT NULL 
    AND p.longitude IS NOT NULL
    AND (provider_type_filter IS NULL OR p.provider_type::TEXT = provider_type_filter)
  HAVING ROUND(
    (6371 * acos(
      cos(radians(patient_lat)) * cos(radians(p.latitude)) *
      cos(radians(p.longitude) - radians(patient_lng)) +
      sin(radians(patient_lat)) * sin(radians(p.latitude))
    ))::DECIMAL, 2
  ) <= max_distance_km
  ORDER BY distance_km ASC;
END;
$$;