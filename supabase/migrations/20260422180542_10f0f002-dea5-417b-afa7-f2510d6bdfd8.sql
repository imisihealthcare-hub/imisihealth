CREATE TYPE public.ehr_action AS ENUM ('create', 'update', 'read', 'verify', 'share', 'revoke', 'anchor');
CREATE TYPE public.ehr_consent_status AS ENUM ('active', 'revoked', 'expired', 'pending');
CREATE TYPE public.anchor_status AS ENUM ('pending', 'anchored', 'failed', 'simulated');
CREATE TYPE public.anchor_proof_kind AS ENUM ('record_hash', 'consent_receipt', 'access_log', 'provider_credential');

CREATE TABLE public.trust_anchor_proofs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type TEXT NOT NULL,
  entity_id UUID,
  proof_kind public.anchor_proof_kind NOT NULL,
  hash_value TEXT NOT NULL,
  anchor_adapter TEXT NOT NULL DEFAULT 'algorand',
  anchor_network TEXT NOT NULL DEFAULT 'mainnet',
  anchor_status public.anchor_status NOT NULL DEFAULT 'simulated',
  transaction_ref TEXT,
  block_reference TEXT,
  anchored_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  anchored_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.ehr_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  provider_id UUID REFERENCES public.providers(id) ON DELETE SET NULL,
  source_system TEXT NOT NULL DEFAULT 'epic-compatible',
  interoperability_format TEXT NOT NULL DEFAULT 'HL7 FHIR R4',
  fhir_resource_type TEXT NOT NULL,
  fhir_resource_id TEXT NOT NULL,
  external_identifier TEXT,
  title TEXT,
  workflow_state TEXT NOT NULL DEFAULT 'draft',
  clinical_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  source_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  record_hash TEXT NOT NULL,
  latest_anchor_proof_id UUID REFERENCES public.trust_anchor_proofs(id) ON DELETE SET NULL,
  version_number INTEGER NOT NULL DEFAULT 1,
  last_actor_user_id UUID,
  last_action_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (fhir_resource_type, fhir_resource_id, version_number)
);

CREATE INDEX idx_ehr_resources_patient_id ON public.ehr_resources(patient_id);
CREATE INDEX idx_ehr_resources_provider_id ON public.ehr_resources(provider_id);
CREATE INDEX idx_ehr_resources_fhir_lookup ON public.ehr_resources(fhir_resource_type, fhir_resource_id);

CREATE TABLE public.ehr_consents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  granted_to_user_id UUID,
  granted_to_provider_id UUID REFERENCES public.providers(id) ON DELETE CASCADE,
  purpose_of_use TEXT NOT NULL,
  resource_scopes TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  status public.ehr_consent_status NOT NULL DEFAULT 'active',
  consent_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  consent_receipt_hash TEXT NOT NULL,
  latest_anchor_proof_id UUID REFERENCES public.trust_anchor_proofs(id) ON DELETE SET NULL,
  valid_from TIMESTAMPTZ NOT NULL DEFAULT now(),
  valid_to TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT ehr_consents_grantee_check CHECK (granted_to_user_id IS NOT NULL OR granted_to_provider_id IS NOT NULL)
);

CREATE INDEX idx_ehr_consents_patient_id ON public.ehr_consents(patient_id);
CREATE INDEX idx_ehr_consents_provider_id ON public.ehr_consents(granted_to_provider_id);
CREATE INDEX idx_ehr_consents_user_id ON public.ehr_consents(granted_to_user_id);

CREATE TABLE public.provider_credential_proofs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id UUID NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
  credential_type TEXT NOT NULL,
  issuer_name TEXT NOT NULL,
  source_reference TEXT,
  credential_details JSONB NOT NULL DEFAULT '{}'::jsonb,
  proof_hash TEXT NOT NULL,
  verification_status TEXT NOT NULL DEFAULT 'pending',
  latest_anchor_proof_id UUID REFERENCES public.trust_anchor_proofs(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_provider_credential_proofs_provider_id ON public.provider_credential_proofs(provider_id);

CREATE TABLE public.ehr_audit_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  resource_id UUID REFERENCES public.ehr_resources(id) ON DELETE SET NULL,
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  provider_id UUID REFERENCES public.providers(id) ON DELETE SET NULL,
  actor_user_id UUID NOT NULL,
  actor_role TEXT NOT NULL,
  action public.ehr_action NOT NULL,
  action_reason TEXT NOT NULL,
  access_scope TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  workflow_state TEXT,
  source_system TEXT NOT NULL DEFAULT 'epic-compatible',
  fhir_resource_type TEXT,
  fhir_resource_id TEXT,
  record_hash TEXT NOT NULL,
  event_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  consent_id UUID REFERENCES public.ehr_consents(id) ON DELETE SET NULL,
  anchor_proof_id UUID REFERENCES public.trust_anchor_proofs(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_ehr_audit_events_patient_id ON public.ehr_audit_events(patient_id, created_at DESC);
CREATE INDEX idx_ehr_audit_events_resource_id ON public.ehr_audit_events(resource_id, created_at DESC);
CREATE INDEX idx_ehr_audit_events_actor_user_id ON public.ehr_audit_events(actor_user_id, created_at DESC);

ALTER TABLE public.trust_anchor_proofs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ehr_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ehr_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.provider_credential_proofs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ehr_audit_events ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_active_ehr_consent(_patient_id UUID, _provider_user_id UUID, _resource_type TEXT DEFAULT NULL)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.ehr_consents c
    LEFT JOIN public.providers p ON p.id = c.granted_to_provider_id
    WHERE c.patient_id = _patient_id
      AND c.status = 'active'
      AND c.valid_from <= now()
      AND (c.valid_to IS NULL OR c.valid_to >= now())
      AND c.revoked_at IS NULL
      AND (
        p.user_id = _provider_user_id
        OR c.granted_to_user_id = _provider_user_id
      )
      AND (
        _resource_type IS NULL
        OR cardinality(c.resource_scopes) = 0
        OR _resource_type = ANY(c.resource_scopes)
      )
  )
$$;

CREATE OR REPLACE FUNCTION public.patient_has_appointment_with_provider(_patient_user_id UUID, _provider_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.appointments a
    JOIN public.patients pt ON pt.id = a.patient_id
    WHERE pt.user_id = _patient_user_id
      AND a.provider_id = _provider_id
  )
$$;

CREATE POLICY "Admins can view trust anchor proofs"
ON public.trust_anchor_proofs
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "Patients can view their own EHR resources"
ON public.ehr_resources
FOR SELECT
TO authenticated
USING (patient_id IN (SELECT id FROM public.patients WHERE user_id = auth.uid()));

CREATE POLICY "Patients can manage their own EHR resources"
ON public.ehr_resources
FOR ALL
TO authenticated
USING (patient_id IN (SELECT id FROM public.patients WHERE user_id = auth.uid()))
WITH CHECK (patient_id IN (SELECT id FROM public.patients WHERE user_id = auth.uid()));

CREATE POLICY "Providers can view consented patient EHR resources"
ON public.ehr_resources
FOR SELECT
TO authenticated
USING (
  provider_has_appointment_with_patient(auth.uid(), patient_id)
  AND public.has_active_ehr_consent(patient_id, auth.uid(), fhir_resource_type)
);

CREATE POLICY "Providers can manage consented patient EHR resources"
ON public.ehr_resources
FOR INSERT
TO authenticated
WITH CHECK (
  provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid())
  AND provider_has_appointment_with_patient(auth.uid(), patient_id)
  AND public.has_active_ehr_consent(patient_id, auth.uid(), fhir_resource_type)
);

CREATE POLICY "Providers can update consented patient EHR resources"
ON public.ehr_resources
FOR UPDATE
TO authenticated
USING (
  provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid())
  AND provider_has_appointment_with_patient(auth.uid(), patient_id)
  AND public.has_active_ehr_consent(patient_id, auth.uid(), fhir_resource_type)
)
WITH CHECK (
  provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid())
  AND provider_has_appointment_with_patient(auth.uid(), patient_id)
  AND public.has_active_ehr_consent(patient_id, auth.uid(), fhir_resource_type)
);

CREATE POLICY "Admins can review all EHR resources"
ON public.ehr_resources
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "Patients can view and manage their own consents"
ON public.ehr_consents
FOR ALL
TO authenticated
USING (patient_id IN (SELECT id FROM public.patients WHERE user_id = auth.uid()))
WITH CHECK (patient_id IN (SELECT id FROM public.patients WHERE user_id = auth.uid()));

CREATE POLICY "Providers can view consents granted to them"
ON public.ehr_consents
FOR SELECT
TO authenticated
USING (
  granted_to_provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid())
  OR granted_to_user_id = auth.uid()
);

CREATE POLICY "Admins can review all consents"
ON public.ehr_consents
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "Providers can view their own credential proofs"
ON public.provider_credential_proofs
FOR SELECT
TO authenticated
USING (provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid()));

CREATE POLICY "Providers can manage their own credential proofs"
ON public.provider_credential_proofs
FOR ALL
TO authenticated
USING (provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid()))
WITH CHECK (provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid()));

CREATE POLICY "Patients can view credential proofs for their providers"
ON public.provider_credential_proofs
FOR SELECT
TO authenticated
USING (public.patient_has_appointment_with_provider(auth.uid(), provider_id));

CREATE POLICY "Admins can review all credential proofs"
ON public.provider_credential_proofs
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "Patients can view their own EHR audit events"
ON public.ehr_audit_events
FOR SELECT
TO authenticated
USING (patient_id IN (SELECT id FROM public.patients WHERE user_id = auth.uid()));

CREATE POLICY "Providers can view EHR audit events for consented patients"
ON public.ehr_audit_events
FOR SELECT
TO authenticated
USING (
  provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid())
  OR (
    provider_has_appointment_with_patient(auth.uid(), patient_id)
    AND public.has_active_ehr_consent(patient_id, auth.uid(), fhir_resource_type)
  )
);

CREATE POLICY "Providers can create EHR audit events for consented patients"
ON public.ehr_audit_events
FOR INSERT
TO authenticated
WITH CHECK (
  actor_user_id = auth.uid()
  AND (
    patient_id IN (SELECT id FROM public.patients WHERE user_id = auth.uid())
    OR (
      provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid())
      AND provider_has_appointment_with_patient(auth.uid(), patient_id)
      AND public.has_active_ehr_consent(patient_id, auth.uid(), fhir_resource_type)
    )
  )
);

CREATE POLICY "Admins can review all EHR audit events"
ON public.ehr_audit_events
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'super_admin'));

CREATE TRIGGER update_trust_anchor_proofs_updated_at
BEFORE UPDATE ON public.trust_anchor_proofs
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_ehr_resources_updated_at
BEFORE UPDATE ON public.ehr_resources
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_ehr_consents_updated_at
BEFORE UPDATE ON public.ehr_consents
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_provider_credential_proofs_updated_at
BEFORE UPDATE ON public.provider_credential_proofs
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();