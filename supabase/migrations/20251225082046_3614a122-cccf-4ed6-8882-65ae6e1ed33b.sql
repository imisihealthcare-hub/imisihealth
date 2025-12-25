-- Create enum for provider types
CREATE TYPE public.provider_type AS ENUM ('doctor', 'caregiver', 'hospital', 'lab', 'pharmacy', 'chemist', 'others');

-- Create enum for provider verification status
CREATE TYPE public.verification_status AS ENUM ('pending', 'approved', 'rejected');

-- Create patients table
CREATE TABLE public.patients (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  nin TEXT NOT NULL,
  full_name TEXT NOT NULL,
  address TEXT NOT NULL,
  phone_number TEXT NOT NULL,
  -- Next of kin information
  nok_full_name TEXT NOT NULL,
  nok_address TEXT NOT NULL,
  nok_phone_number TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create providers table
CREATE TABLE public.providers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  nin TEXT NOT NULL,
  full_name TEXT NOT NULL,
  address TEXT NOT NULL,
  phone_number TEXT NOT NULL,
  provider_type provider_type NOT NULL,
  license_url TEXT,
  verification_status verification_status NOT NULL DEFAULT 'pending',
  verification_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on both tables
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.providers ENABLE ROW LEVEL SECURITY;

-- RLS policies for patients
CREATE POLICY "Patients can view their own profile"
ON public.patients
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Patients can insert their own profile"
ON public.patients
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Patients can update their own profile"
ON public.patients
FOR UPDATE
USING (auth.uid() = user_id);

-- RLS policies for providers
CREATE POLICY "Providers can view their own profile"
ON public.providers
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Providers can insert their own profile"
ON public.providers
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Providers can update their own profile"
ON public.providers
FOR UPDATE
USING (auth.uid() = user_id);

-- Create updated_at triggers
CREATE TRIGGER update_patients_updated_at
BEFORE UPDATE ON public.patients
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_providers_updated_at
BEFORE UPDATE ON public.providers
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create storage bucket for provider licenses
INSERT INTO storage.buckets (id, name, public) VALUES ('provider-licenses', 'provider-licenses', false);

-- Storage policies for provider licenses
CREATE POLICY "Providers can upload their own licenses"
ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'provider-licenses' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Providers can view their own licenses"
ON storage.objects
FOR SELECT
USING (bucket_id = 'provider-licenses' AND auth.uid()::text = (storage.foldername(name))[1]);