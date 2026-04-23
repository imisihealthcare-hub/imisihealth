export type EHRResource = {
  id: string;
  patient_id: string;
  provider_id: string | null;
  facility_id: string | null;
  source_system: string;
  interoperability_format: string;
  fhir_resource_type: string;
  fhir_resource_id: string;
  external_identifier: string | null;
  identifier_system: string | null;
  identifier_value: string | null;
  title: string | null;
  workflow_state: string;
  clinical_payload: Record<string, unknown>;
  source_metadata: Record<string, unknown>;
  portability_metadata: Record<string, unknown>;
  record_hash: string;
  latest_anchor_proof_id: string | null;
  version_number: number;
  last_actor_user_id: string | null;
  last_action_reason: string | null;
  created_at: string;
  updated_at: string;
};

export type EHRConsent = {
  id: string;
  patient_id: string;
  granted_to_user_id: string | null;
  granted_to_provider_id: string | null;
  granted_to_facility_id: string | null;
  purpose_of_use: string;
  resource_scopes: string[];
  status: "active" | "revoked" | "expired" | "pending";
  consent_payload: Record<string, unknown>;
  consent_scope_metadata: Record<string, unknown>;
  consent_receipt_hash: string;
  latest_anchor_proof_id: string | null;
  valid_from: string;
  valid_to: string | null;
  revoked_at: string | null;
  created_at: string;
  updated_at: string;
};

export type EHRAuditEvent = {
  id: string;
  resource_id: string | null;
  patient_id: string;
  provider_id: string | null;
  facility_id: string | null;
  actor_user_id: string;
  actor_role: string;
  action: "create" | "update" | "read" | "verify" | "share" | "revoke" | "anchor" | "break_glass";
  action_reason: string;
  access_scope: string[];
  access_context: string;
  break_glass_reason: string | null;
  workflow_state: string | null;
  source_system: string;
  fhir_resource_type: string | null;
  fhir_resource_id: string | null;
  record_hash: string;
  event_payload: Record<string, unknown>;
  consent_id: string | null;
  anchor_proof_id: string | null;
  created_at: string;
};

export type TrustAnchorProof = {
  id: string;
  entity_type: string;
  entity_id: string | null;
  proof_kind: "record_hash" | "consent_receipt" | "access_log" | "provider_credential";
  hash_value: string;
  anchor_adapter: string;
  anchor_network: string;
  anchor_status: "pending" | "anchored" | "failed" | "simulated";
  transaction_ref: string | null;
  block_reference: string | null;
  anchored_metadata: Record<string, unknown>;
  anchored_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ProviderCredentialProof = {
  id: string;
  provider_id: string;
  credential_type: string;
  issuer_name: string;
  source_reference: string | null;
  credential_details: Record<string, unknown>;
  proof_hash: string;
  verification_status: string;
  latest_anchor_proof_id: string | null;
  verified_at: string | null;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
};

export type HealthcareFacility = {
  id: string;
  facility_name: string;
  facility_type: string;
  identifier_system: string;
  identifier_value: string;
  address: string | null;
  contact_phone: string | null;
  interoperability_metadata: Record<string, unknown>;
  status: string;
  created_at: string;
  updated_at: string;
};

export type ProviderFacilityAffiliation = {
  id: string;
  provider_id: string;
  facility_id: string;
  provider_user_id: string;
  role_title: string | null;
  identifier_system: string;
  identifier_value: string | null;
  trust_status: string;
  relationship_metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export type EHRDashboardPayload = {
  patient: {
    id: string;
    full_name: string;
    phone_number: string;
  } | null;
  resources: EHRResource[];
  consents: EHRConsent[];
  auditEvents: EHRAuditEvent[];
  proofs: TrustAnchorProof[];
  providerCredentialProofs: ProviderCredentialProof[];
  facilities: HealthcareFacility[];
  affiliations: ProviderFacilityAffiliation[];
  accessPolicy: {
    canAccessRecords: boolean;
    accessContext: "standard" | "break_glass";
    requiresBreakGlass: boolean;
  };
};