export const FHIR_RESOURCE_OPTIONS = [
  "Patient",
  "Observation",
  "Condition",
  "MedicationRequest",
  "DiagnosticReport",
  "CarePlan",
  "Encounter",
  "DocumentReference",
] as const;

export const CONSENT_SCOPE_OPTIONS = [
  "Patient",
  "Observation",
  "Condition",
  "MedicationRequest",
  "DiagnosticReport",
  "CarePlan",
  "Encounter",
  "DocumentReference",
] as const;

export const FACILITY_TYPE_OPTIONS = [
  "hospital",
  "clinic",
  "lab",
  "pharmacy",
  "insurer",
] as const;

export const PURPOSE_OF_USE_OPTIONS = [
  "Treatment and emergency continuity of care",
  "Care coordination across facilities",
  "Medication reconciliation",
  "Claims and insurance review",
  "Diagnostic follow-up",
] as const;

export const sampleClinicalPayload = {
  identifier: [
    {
      system: "urn:oid:1.2.840.114350",
      value: "SIM-EPIC-001",
    },
  ],
  category: "emergency-triage",
  clinical_summary: "Patient triaged for chest pain; ECG and labs ordered.",
  note: "SMART on FHIR launch simulated. Off-chain payload only.",
  labs: [
    { code: "troponin", status: "pending" },
    { code: "cbc", status: "final" },
  ],
  prescriptions: [
    { medication: "Aspirin 75mg", intent: "order", status: "active" },
  ],
};

export const sampleCredentialDetails = {
  license_number: "MDCN-123456",
  specialty: "Emergency Medicine",
  issuer_country: "NG",
  verification_source: "Medical and Dental Council registry",
};

export const formatDateTime = (value: string | null | undefined) => {
  if (!value) return "—";
  return new Date(value).toLocaleString();
};

export const prettyJson = (value: unknown) => JSON.stringify(value, null, 2);

export const getActionLabel = (action: string) => {
  switch (action) {
    case "create":
      return "Write";
    case "update":
      return "Update";
    case "read":
      return "Access";
    case "verify":
      return "Verify";
    case "share":
      return "Consent";
    case "revoke":
      return "Revoke";
    case "anchor":
      return "Anchor";
    case "break_glass":
      return "Break Glass";
    default:
      return action;
  }
};