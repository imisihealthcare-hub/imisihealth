BEGIN;

CREATE TABLE IF NOT EXISTS public.healthcare_facilities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  facility_name text NOT NULL,
  facility_type text NOT NULL,
  identifier_system text NOT NULL DEFAULT 'urn:oid:2.16.840.1.113883.19',
  identifier_value text NOT NULL,
  address text,
  contact_phone text,
  interoperability_metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'active',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT healthcare_facilities_identifier_unique UNIQUE (identifier_system, identifier_value)
);

ALTER TABLE public.healthcare_facilities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage healthcare facilities"
ON public.healthcare_facilities
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'super_admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "Authenticated users can view active healthcare facilities"
ON public.healthcare_facilities
FOR SELECT
TO authenticated
USING (status = 'active');

CREATE TABLE IF NOT EXISTS public.provider_facility_affiliations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
  facility_id uuid NOT NULL REFERENCES public.healthcare_facilities(id) ON DELETE CASCADE,
  provider_user_id uuid NOT NULL,
  role_title text,
  identifier_system text NOT NULL DEFAULT 'urn:oid:2.16.840.1.113883.4.6',
  identifier_value text,
  trust_status text NOT NULL DEFAULT 'active',
  relationship_metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT provider_facility_affiliations_unique UNIQUE (provider_id, facility_id)
);

ALTER TABLE public.provider_facility_affiliations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage provider facility affiliations"
ON public.provider_facility_affiliations
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'super_admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "Providers can view own facility affiliations"
ON public.provider_facility_affiliations
FOR SELECT
TO authenticated
USING (provider_user_id = auth.uid());

ALTER TABLE public.ehr_resources
  ADD COLUMN IF NOT EXISTS facility_id uuid REFERENCES public.healthcare_facilities(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS identifier_system text,
  ADD COLUMN IF NOT EXISTS identifier_value text,
  ADD COLUMN IF NOT EXISTS portability_metadata jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.ehr_consents
  ADD COLUMN IF NOT EXISTS granted_to_facility_id uuid REFERENCES public.healthcare_facilities(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS consent_scope_metadata jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.ehr_audit_events
  ADD COLUMN IF NOT EXISTS facility_id uuid REFERENCES public.healthcare_facilities(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS access_context text NOT NULL DEFAULT 'standard',
  ADD COLUMN IF NOT EXISTS break_glass_reason text;

ALTER TYPE public.ehr_action ADD VALUE IF NOT EXISTS 'break_glass';

CREATE POLICY "Patients can view affiliations for consented providers"
ON public.provider_facility_affiliations
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.ehr_consents c
    JOIN public.patients pt ON pt.id = c.patient_id
    WHERE pt.user_id = auth.uid()
      AND c.status = 'active'
      AND (
        c.granted_to_provider_id = provider_facility_affiliations.provider_id
        OR c.granted_to_facility_id = provider_facility_affiliations.facility_id
      )
  )
);

CREATE OR REPLACE FUNCTION public.provider_has_facility_affiliation(_provider_user_id uuid, _facility_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.provider_facility_affiliations pfa
    WHERE pfa.provider_user_id = _provider_user_id
      AND pfa.facility_id = _facility_id
      AND pfa.trust_status = 'active'
  )
$$;

CREATE OR REPLACE FUNCTION public.has_active_ehr_consent(
  _patient_id uuid,
  _provider_user_id uuid,
  _resource_type text DEFAULT NULL,
  _facility_id uuid DEFAULT NULL
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.ehr_consents c
    LEFT JOIN public.providers p ON p.id = c.granted_to_provider_id
    LEFT JOIN public.provider_facility_affiliations pfa
      ON pfa.provider_user_id = _provider_user_id
     AND pfa.facility_id = c.granted_to_facility_id
     AND pfa.trust_status = 'active'
    WHERE c.patient_id = _patient_id
      AND c.status = 'active'
      AND c.valid_from <= now()
      AND (c.valid_to IS NULL OR c.valid_to >= now())
      AND c.revoked_at IS NULL
      AND (
        p.user_id = _provider_user_id
        OR c.granted_to_user_id = _provider_user_id
        OR pfa.id IS NOT NULL
        OR (_facility_id IS NOT NULL AND c.granted_to_facility_id = _facility_id AND pfa.id IS NOT NULL)
      )
      AND (
        _resource_type IS NULL
        OR cardinality(c.resource_scopes) = 0
        OR _resource_type = ANY(c.resource_scopes)
      )
  )
$$;

DROP POLICY IF EXISTS "Providers can view consented patient EHR resources" ON public.ehr_resources;
CREATE POLICY "Providers can view consented patient EHR resources"
ON public.ehr_resources
FOR SELECT
TO authenticated
USING (
  public.provider_has_appointment_with_patient(auth.uid(), patient_id)
  AND public.has_active_ehr_consent(patient_id, auth.uid(), fhir_resource_type, facility_id)
);

DROP POLICY IF EXISTS "Providers can manage consented patient EHR resources" ON public.ehr_resources;
CREATE POLICY "Providers can manage consented patient EHR resources"
ON public.ehr_resources
FOR INSERT
TO authenticated
WITH CHECK (
  provider_id IN (SELECT providers.id FROM public.providers WHERE providers.user_id = auth.uid())
  AND public.provider_has_appointment_with_patient(auth.uid(), patient_id)
  AND public.has_active_ehr_consent(patient_id, auth.uid(), fhir_resource_type, facility_id)
);

DROP POLICY IF EXISTS "Providers can update consented patient EHR resources" ON public.ehr_resources;
CREATE POLICY "Providers can update consented patient EHR resources"
ON public.ehr_resources
FOR UPDATE
TO authenticated
USING (
  provider_id IN (SELECT providers.id FROM public.providers WHERE providers.user_id = auth.uid())
  AND public.provider_has_appointment_with_patient(auth.uid(), patient_id)
  AND public.has_active_ehr_consent(patient_id, auth.uid(), fhir_resource_type, facility_id)
)
WITH CHECK (
  provider_id IN (SELECT providers.id FROM public.providers WHERE providers.user_id = auth.uid())
  AND public.provider_has_appointment_with_patient(auth.uid(), patient_id)
  AND public.has_active_ehr_consent(patient_id, auth.uid(), fhir_resource_type, facility_id)
);

DROP POLICY IF EXISTS "Providers can create EHR audit events for consented patients" ON public.ehr_audit_events;
CREATE POLICY "Providers can create EHR audit events for consented patients"
ON public.ehr_audit_events
FOR INSERT
TO authenticated
WITH CHECK (
  actor_user_id = auth.uid()
  AND (
    patient_id IN (SELECT patients.id FROM public.patients WHERE patients.user_id = auth.uid())
    OR (
      provider_id IN (SELECT providers.id FROM public.providers WHERE providers.user_id = auth.uid())
      AND public.provider_has_appointment_with_patient(auth.uid(), patient_id)
      AND (
        access_context = 'break_glass'
        OR public.has_active_ehr_consent(patient_id, auth.uid(), fhir_resource_type, facility_id)
      )
    )
  )
);

DROP POLICY IF EXISTS "Providers can view EHR audit events for consented patients" ON public.ehr_audit_events;
CREATE POLICY "Providers can view EHR audit events for consented patients"
ON public.ehr_audit_events
FOR SELECT
TO authenticated
USING (
  provider_id IN (SELECT providers.id FROM public.providers WHERE providers.user_id = auth.uid())
  OR (
    public.provider_has_appointment_with_patient(auth.uid(), patient_id)
    AND (
      access_context = 'break_glass'
      OR public.has_active_ehr_consent(patient_id, auth.uid(), fhir_resource_type, facility_id)
    )
  )
);

DROP POLICY IF EXISTS "Providers can view consents granted to them" ON public.ehr_consents;
CREATE POLICY "Providers can view consents granted to them"
ON public.ehr_consents
FOR SELECT
TO authenticated
USING (
  granted_to_provider_id IN (SELECT providers.id FROM public.providers WHERE providers.user_id = auth.uid())
  OR granted_to_user_id = auth.uid()
  OR (
    granted_to_facility_id IS NOT NULL
    AND public.provider_has_facility_affiliation(auth.uid(), granted_to_facility_id)
  )
);

CREATE TRIGGER update_healthcare_facilities_updated_at
BEFORE UPDATE ON public.healthcare_facilities
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_provider_facility_affiliations_updated_at
BEFORE UPDATE ON public.provider_facility_affiliations
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

COMMIT;