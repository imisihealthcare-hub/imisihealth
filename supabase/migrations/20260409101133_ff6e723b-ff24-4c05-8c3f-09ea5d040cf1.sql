-- Create a SECURITY DEFINER function to break the RLS recursion
CREATE OR REPLACE FUNCTION public.provider_has_appointment_with_patient(_provider_user_id uuid, _patient_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.appointments a
    JOIN public.providers p ON p.id = a.provider_id
    WHERE p.user_id = _provider_user_id
      AND a.patient_id = _patient_id
  )
$$;

-- Drop the recursive policy on patients
DROP POLICY IF EXISTS "Providers can view patients they have appointments with" ON public.patients;

-- Recreate without recursion
CREATE POLICY "Providers can view patients they have appointments with"
ON public.patients
FOR SELECT
TO authenticated
USING (public.provider_has_appointment_with_patient(auth.uid(), id));

-- Also fix consultation_notes policy that references appointments→providers (potential recursion)
DROP POLICY IF EXISTS "Providers can view notes for their patients" ON public.consultation_notes;

CREATE POLICY "Providers can view notes for their patients"
ON public.consultation_notes
FOR SELECT
TO authenticated
USING (public.provider_has_appointment_with_patient(auth.uid(), patient_id));

-- Fix consultation_vitals policy too
DROP POLICY IF EXISTS "Providers can view vitals for their patients" ON public.consultation_vitals;

CREATE POLICY "Providers can view vitals for their patients"
ON public.consultation_vitals
FOR SELECT
TO authenticated
USING (
  provider_id IN (SELECT id FROM providers WHERE user_id = auth.uid())
  OR public.provider_has_appointment_with_patient(auth.uid(), patient_id)
);