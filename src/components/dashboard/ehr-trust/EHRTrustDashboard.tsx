import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Database,
  FilePenLine,
  FileStack,
  Fingerprint,
  Link2,
  Loader2,
  ScrollText,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UserRoundSearch,
} from "lucide-react";
import type {
  EHRConsent,
  EHRDashboardPayload,
  EHRAuditEvent,
  EHRResource,
  HealthcareFacility,
  ProviderCredentialProof,
  ProviderFacilityAffiliation,
  TrustAnchorProof,
} from "./types";
import {
  CONSENT_SCOPE_OPTIONS,
  FACILITY_TYPE_OPTIONS,
  FHIR_RESOURCE_OPTIONS,
  PURPOSE_OF_USE_OPTIONS,
  formatDateTime,
  getActionLabel,
  prettyJson,
  sampleClinicalPayload,
  sampleCredentialDetails,
} from "./utils";

type ProviderSummary = {
  id: string;
  full_name: string;
  provider_type: string;
  verification_status: string;
};

type ProviderPatientSummary = {
  id: string;
  full_name: string;
  phone_number: string;
};

type VerificationState = {
  resourceId: string;
  computedHash: string;
  anchoredHash: string | null;
  match: boolean;
  proofId: string | null;
};

type ConsentFormState = {
  providerId: string;
  facilityId: string;
  purposeOfUse: string;
  validTo: string;
  resourceScopes: string[];
};

type EventFormState = {
  resourceType: string;
  title: string;
  workflowState: string;
  reason: string;
  externalIdentifier: string;
  identifierSystem: string;
  identifierValue: string;
  facilityId: string;
  payload: string;
};

type AccessRequestState = {
  resource: EHRResource | null;
  mode: "standard" | "break_glass";
  reason: string;
};

type EHRTrustDashboardProps = {
  embeddedInImisiRecord?: boolean;
};

const emptyDashboard: EHRDashboardPayload = {
  patient: null,
  resources: [],
  consents: [],
  auditEvents: [],
  proofs: [],
  providerCredentialProofs: [],
  facilities: [],
  affiliations: [],
  accessPolicy: {
    canAccessRecords: false,
    accessContext: "standard",
    requiresBreakGlass: false,
  },
};

const defaultConsentForm: ConsentFormState = {
  providerId: "",
  facilityId: "",
  purposeOfUse: PURPOSE_OF_USE_OPTIONS[0],
  validTo: "",
  resourceScopes: ["Observation", "MedicationRequest", "DiagnosticReport"],
};

const defaultEventForm: EventFormState = {
  resourceType: "Observation",
  title: "Emergency triage event",
  workflowState: "triage_in_progress",
  reason: "Clinician created an interoperable FHIR event",
  externalIdentifier: "SIM-EPIC-001",
  identifierSystem: "urn:oid:1.2.840.114350",
  identifierValue: "SIM-EPIC-001",
  facilityId: "",
  payload: prettyJson(sampleClinicalPayload),
};

const defaultCredentialForm = {
  credentialType: "medical_license",
  issuerName: "Medical and Dental Council",
  sourceReference: "https://credential-registry.example.org/providers/123456",
  details: prettyJson(sampleCredentialDetails),
};

const sectionCardClass = "border-border shadow-soft";

function toDateTimeLocal(value: string | null | undefined) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (num: number) => String(num).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function EHRTrustDashboard({ embeddedInImisiRecord = false }: EHRTrustDashboardProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState<EHRDashboardPayload>(emptyDashboard);
  const [providers, setProviders] = useState<ProviderSummary[]>([]);
  const [facilities, setFacilities] = useState<HealthcareFacility[]>([]);
  const [providerPatients, setProviderPatients] = useState<ProviderPatientSummary[]>([]);
  const [patientId, setPatientId] = useState<string | null>(null);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [providerProfileId, setProviderProfileId] = useState<string | null>(null);
  const [isProvider, setIsProvider] = useState(false);
  const [isPatient, setIsPatient] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [consentOpen, setConsentOpen] = useState(false);
  const [eventOpen, setEventOpen] = useState(false);
  const [credentialOpen, setCredentialOpen] = useState(false);
  const [accessOpen, setAccessOpen] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [consentForm, setConsentForm] = useState<ConsentFormState>(defaultConsentForm);
  const [eventForm, setEventForm] = useState<EventFormState>(defaultEventForm);
  const [credentialForm, setCredentialForm] = useState(defaultCredentialForm);
  const [editingResource, setEditingResource] = useState<EHRResource | null>(null);
  const [accessRequest, setAccessRequest] = useState<AccessRequestState>({
    resource: null,
    mode: "standard",
    reason: "Record accessed for treatment review",
  });
  const [verification, setVerification] = useState<VerificationState | null>(null);

  const resources = dashboard.resources;
  const consents = dashboard.consents;
  const auditEvents = dashboard.auditEvents;
  const proofs = dashboard.proofs;
  const credentialProofs = dashboard.providerCredentialProofs;
  const affiliations = dashboard.affiliations;
  const patient = dashboard.patient;
  const accessPolicy = dashboard.accessPolicy;

  const proofMap = useMemo(() => new Map(proofs.map((proof) => [proof.id, proof])), [proofs]);
  const providerMap = useMemo(() => new Map(providers.map((provider) => [provider.id, provider])), [providers]);
  const facilityMap = useMemo(() => new Map(facilities.map((facility) => [facility.id, facility])), [facilities]);
  const affiliationMap = useMemo(() => new Map(affiliations.map((affiliation) => [affiliation.facility_id, affiliation])), [affiliations]);

  const latestResource = resources[0] ?? null;

  const accessSummary = useMemo(() => {
    const writes = auditEvents.filter((event) => event.action === "create" || event.action === "update").length;
    const reads = auditEvents.filter((event) => event.action === "read" || event.action === "break_glass").length;
    const verifies = auditEvents.filter((event) => event.action === "verify").length;
    return { writes, reads, verifies };
  }, [auditEvents]);

  const selectedFacilityName = useMemo(() => {
    if (!eventForm.facilityId) return "No facility selected";
    return facilityMap.get(eventForm.facilityId)?.facility_name ?? "Selected facility";
  }, [eventForm.facilityId, facilityMap]);

  const invokeTrustApi = async <T,>(action: string, payload: Record<string, unknown>) => {
    const { data, error } = await supabase.functions.invoke("ehr-trust-api", {
      body: {
        action,
        ...payload,
      },
    });

    if (error) {
      throw new Error(error.message || `Unable to ${action}`);
    }

    if (!data?.ok) {
      throw new Error(data?.error || `Unable to ${action}`);
    }

    return data as T;
  };

  const fetchDashboard = async (activePatientId: string) => {
    const data = await invokeTrustApi<{
      ok: true;
      patient: EHRDashboardPayload["patient"];
      resources: EHRResource[];
      consents: EHRConsent[];
      auditEvents: EHRAuditEvent[];
      proofs: TrustAnchorProof[];
      providerCredentialProofs: ProviderCredentialProof[];
      facilities: HealthcareFacility[];
      affiliations: ProviderFacilityAffiliation[];
      accessPolicy: EHRDashboardPayload["accessPolicy"];
    }>("dashboard", {
      patient_id: activePatientId,
      facility_id: eventForm.facilityId || null,
    });

    setDashboard({
      patient: data.patient,
      resources: data.resources ?? [],
      consents: data.consents ?? [],
      auditEvents: data.auditEvents ?? [],
      proofs: data.proofs ?? [],
      providerCredentialProofs: data.providerCredentialProofs ?? [],
      facilities: data.facilities ?? [],
      affiliations: data.affiliations ?? [],
      accessPolicy: data.accessPolicy ?? emptyDashboard.accessPolicy,
    });
  };

  useEffect(() => {
    const fetchContext = async () => {
      if (!user) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const [patientRes, providerRes, providersRes, facilitiesRes] = await Promise.all([
          supabase.from("patients").select("id, full_name, phone_number").eq("user_id", user.id).maybeSingle(),
          supabase.from("providers").select("id, verification_status").eq("user_id", user.id).maybeSingle(),
          supabase.from("providers").select("id, full_name, provider_type, verification_status").eq("verification_status", "approved").order("full_name"),
          supabase.from("healthcare_facilities" as never).select("*").eq("status", "active").order("facility_name"),
        ]);

        const nextPatientId = patientRes.data?.id ?? null;
        const nextProviderId = providerRes.data?.id ?? null;
        const nextIsPatient = Boolean(nextPatientId);
        const nextIsProvider = Boolean(nextProviderId);

        setIsPatient(nextIsPatient);
        setIsProvider(nextIsProvider);
        setPatientId(nextPatientId);
        setProviderProfileId(nextProviderId);
        setProviders((providersRes.data as ProviderSummary[]) ?? []);
        setFacilities((facilitiesRes.data as HealthcareFacility[]) ?? []);

        let providerPatientOptions: ProviderPatientSummary[] = [];
        if (nextProviderId) {
          const { data: appointmentsData } = await supabase
            .from("appointments")
            .select("patient_id, patients(id, full_name, phone_number)")
            .eq("provider_id", nextProviderId)
            .order("appointment_date", { ascending: false });

          providerPatientOptions = Array.from(
            new Map(
              ((appointmentsData as Array<{ patients: ProviderPatientSummary | null }> | null) ?? [])
                .map((row) => row.patients)
                .filter(Boolean)
                .map((patientRow) => [patientRow!.id, patientRow!]),
            ).values(),
          );
        }

        setProviderPatients(providerPatientOptions);

        const nextSelectedPatientId = nextPatientId ?? providerPatientOptions[0]?.id ?? null;
        setSelectedPatientId(nextSelectedPatientId);

        if (nextSelectedPatientId) {
          await fetchDashboard(nextSelectedPatientId);
        } else {
          setDashboard(emptyDashboard);
        }
      } catch (error) {
        console.error(error);
        toast({
          title: "EHR workspace unavailable",
          description: error instanceof Error ? error.message : "Unable to load the trust workspace.",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchContext();
  }, [user]);

  useEffect(() => {
    if (!selectedPatientId || loading) return;
    fetchDashboard(selectedPatientId).catch((error) => {
      toast({
        title: "Refresh failed",
        description: error instanceof Error ? error.message : "Unable to refresh patient trust data.",
        variant: "destructive",
      });
    });
  }, [selectedPatientId]);

  const refreshCurrentPatient = async () => {
    if (!selectedPatientId) return;
    await fetchDashboard(selectedPatientId);
  };

  const resetEventComposer = () => {
    setEditingResource(null);
    setEventForm({
      ...defaultEventForm,
      facilityId: affiliations[0]?.facility_id ?? "",
    });
  };

  const openCreateEvent = () => {
    resetEventComposer();
    setEventOpen(true);
  };

  const startEditEvent = (resource: EHRResource) => {
    setEditingResource(resource);
    setEventForm({
      resourceType: resource.fhir_resource_type,
      title: resource.title ?? "",
      workflowState: resource.workflow_state,
      reason: resource.last_action_reason ?? "Clinician updated the patient record",
      externalIdentifier: resource.external_identifier ?? "",
      identifierSystem: resource.identifier_system ?? "urn:oid:1.2.840.114350",
      identifierValue: resource.identifier_value ?? resource.fhir_resource_id,
      facilityId: resource.facility_id ?? "",
      payload: prettyJson(resource.clinical_payload),
    });
    setEventOpen(true);
  };

  const handleCreateConsent = async () => {
    if (!selectedPatientId || (!consentForm.providerId && !consentForm.facilityId)) return;

    setBusyAction("consent");
    try {
      await invokeTrustApi("grant-consent", {
        patient_id: selectedPatientId,
        granted_to_provider_id: consentForm.providerId || null,
        granted_to_facility_id: consentForm.facilityId || null,
        purpose_of_use: consentForm.purposeOfUse,
        resource_scopes: consentForm.resourceScopes,
        valid_to: consentForm.validTo ? new Date(consentForm.validTo).toISOString() : null,
        consent_scope_metadata: {
          owner: "patient",
          facility_type: consentForm.facilityId ? facilityMap.get(consentForm.facilityId)?.facility_type ?? null : null,
          portable: true,
          launch_context: "SMART on FHIR",
        },
      });

      await refreshCurrentPatient();
      setConsentOpen(false);
      setConsentForm(defaultConsentForm);
      toast({
        title: "Consent recorded",
        description: "The patient-controlled consent receipt was anchored while all PHI stayed off-chain.",
      });
    } catch (error) {
      toast({
        title: "Consent failed",
        description: error instanceof Error ? error.message : "Unable to grant access.",
        variant: "destructive",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleRevokeConsent = async (consent: EHRConsent) => {
    if (!selectedPatientId) return;

    setBusyAction(`revoke-${consent.id}`);
    try {
      await invokeTrustApi("revoke-consent", {
        patient_id: selectedPatientId,
        consent_id: consent.id,
        reason: `Patient revoked ${consent.purpose_of_use}`,
      });
      await refreshCurrentPatient();
      toast({
        title: "Consent revoked",
        description: "The revocation was logged and anchored without exposing private health information.",
      });
    } catch (error) {
      toast({
        title: "Revocation failed",
        description: error instanceof Error ? error.message : "Unable to revoke consent.",
        variant: "destructive",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleSubmitEvent = async () => {
    if (!selectedPatientId) return;

    setBusyAction("event");
    try {
      const parsedPayload = JSON.parse(eventForm.payload);
      const action = editingResource ? "update-event" : "write-event";
      await invokeTrustApi(action, {
        patient_id: selectedPatientId,
        resource_id: editingResource?.id ?? null,
        provider_id: providerProfileId,
        facility_id: eventForm.facilityId || null,
        fhir_resource_type: eventForm.resourceType,
        title: eventForm.title,
        workflow_state: eventForm.workflowState,
        external_identifier: eventForm.externalIdentifier || null,
        identifier_system: eventForm.identifierSystem || null,
        identifier_value: eventForm.identifierValue || null,
        action_reason: eventForm.reason,
        clinical_payload: parsedPayload,
      });

      await refreshCurrentPatient();
      setEventOpen(false);
      resetEventComposer();
      toast({
        title: editingResource ? "EHR event updated" : "EHR event written",
        description: "The off-chain record was saved and only a trust proof plus metadata was anchored.",
      });
    } catch (error) {
      toast({
        title: "Write failed",
        description: error instanceof Error ? error.message : "Unable to save the EHR event.",
        variant: "destructive",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleCreateCredential = async () => {
    if (!providerProfileId) return;

    setBusyAction("credential");
    try {
      await invokeTrustApi("anchor-credential", {
        provider_id: providerProfileId,
        credential_type: credentialForm.credentialType,
        issuer_name: credentialForm.issuerName,
        source_reference: credentialForm.sourceReference || null,
        credential_details: JSON.parse(credentialForm.details),
      });
      await refreshCurrentPatient();
      setCredentialOpen(false);
      setCredentialForm(defaultCredentialForm);
      toast({
        title: "Credential anchored",
        description: "The provider proof is immutable while the source credential details remain off-chain.",
      });
    } catch (error) {
      toast({
        title: "Credential failed",
        description: error instanceof Error ? error.message : "Unable to anchor the credential proof.",
        variant: "destructive",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const openAccessDialog = (resource: EHRResource, mode: "standard" | "break_glass") => {
    setAccessRequest({
      resource,
      mode,
      reason:
        mode === "break_glass"
          ? "Immediate emergency access required to prevent harm"
          : "Record accessed for treatment review",
    });
    setAccessOpen(true);
  };

  const handleConfirmAccess = async () => {
    if (!selectedPatientId || !accessRequest.resource) return;

    const isBreakGlass = accessRequest.mode === "break_glass";
    setBusyAction(isBreakGlass ? "break-glass" : "access");
    try {
      const response = await invokeTrustApi<{
        ok: true;
        anchor_proof: TrustAnchorProof;
      }>(isBreakGlass ? "break-glass-access" : "log-access", {
        patient_id: selectedPatientId,
        resource_id: accessRequest.resource.id,
        action_reason: accessRequest.reason,
        break_glass_reason: isBreakGlass ? accessRequest.reason : null,
        facility_id: accessRequest.resource.facility_id,
      });

      await refreshCurrentPatient();
      setAccessOpen(false);
      setAccessRequest({
        resource: null,
        mode: "standard",
        reason: "Record accessed for treatment review",
      });
      toast({
        title: isBreakGlass ? "Emergency access logged" : "Access logged",
        description: `Audit event captured with ${response.anchor_proof.anchor_adapter} proof metadata and no PHI on-chain.`,
      });
    } catch (error) {
      toast({
        title: isBreakGlass ? "Break-glass failed" : "Access failed",
        description: error instanceof Error ? error.message : "Unable to log record access.",
        variant: "destructive",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleVerifyResource = async (resource: EHRResource) => {
    if (!selectedPatientId) return;

    setBusyAction(`verify-${resource.id}`);
    try {
      const data = await invokeTrustApi<{
        ok: true;
        match: boolean;
        computed_hash: string;
        anchored_hash: string;
        proof: TrustAnchorProof | null;
      }>("verify", {
        patient_id: selectedPatientId,
        resource_id: resource.id,
      });

      setVerification({
        resourceId: resource.id,
        computedHash: data.computed_hash,
        anchoredHash: data.anchored_hash,
        match: data.match,
        proofId: data.proof?.id ?? null,
      });
      setActiveTab("verify");
      await refreshCurrentPatient();
    } catch (error) {
      toast({
        title: "Verification failed",
        description: error instanceof Error ? error.message : "Unable to verify the record.",
        variant: "destructive",
      });
    } finally {
      setBusyAction(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isPatient && !isProvider) {
    return (
      <Card className={sectionCardClass}>
        <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
          <ShieldAlert className="h-10 w-10 text-primary" />
          <div className="space-y-2">
            <h2 className="text-xl font-semibold">EHR trust workspace</h2>
            <p className="text-sm text-muted-foreground">
              Create a patient or provider profile first to run portable FHIR record, consent, and trust-proof workflows.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="space-y-2">
          <Badge className="border-primary/20 bg-primary/10 text-primary">
            {embeddedInImisiRecord ? "imisiRecord EHR" : "EHR Trust Layer"}
          </Badge>
          <h1 className="text-2xl font-bold text-foreground">
            {embeddedInImisiRecord ? "Portable consent, audit, and verification inside imisiRecord" : "Portable consented EHR integrity for imisi"}
          </h1>
          <p className="max-w-4xl text-sm text-muted-foreground">
            All clinical payloads, notes, labs, prescriptions, identifiers, and workflow state remain off-chain in the backend.
            Only hashes, consent receipts, access logs, break-glass logs, and provider credential proofs are anchored through an
            Algorand-ready trust adapter.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isPatient && (
            <Button onClick={() => setConsentOpen(true)}>
              <ShieldCheck className="h-4 w-4" />
              Grant Consent
            </Button>
          )}
          {isProvider && (
            <Button variant="outline" onClick={() => setCredentialOpen(true)}>
              <Fingerprint className="h-4 w-4" />
              Anchor Credential
            </Button>
          )}
          {(isPatient || isProvider) && (
            <Button variant="secondary" onClick={openCreateEvent}>
              <FileStack className="h-4 w-4" />
              Write EHR Event
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Off-chain EHR events", value: resources.length, icon: Database, detail: "FHIR records stored privately" },
          { label: "Immutable audit events", value: auditEvents.length, icon: ScrollText, detail: `${accessSummary.reads} accesses • ${accessSummary.writes} writes` },
          { label: "Active consents", value: consents.filter((consent) => consent.status === "active").length, icon: ShieldCheck, detail: "Patient-owned permission model" },
          { label: "Anchored proofs", value: proofs.length, icon: Link2, detail: "Algorand trust metadata only" },
        ].map((item) => (
          <Card key={item.label} className={sectionCardClass}>
            <CardContent className="flex items-start justify-between p-5">
              <div className="space-y-1">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">{item.label}</p>
                <p className="text-3xl font-semibold text-foreground">{item.value}</p>
                <p className="text-xs text-muted-foreground">{item.detail}</p>
              </div>
              <div className="rounded-md bg-primary/10 p-2 text-primary">
                <item.icon className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <Card className={sectionCardClass}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserRoundSearch className="h-5 w-5 text-primary" />
              Active patient context
            </CardTitle>
            <CardDescription>
              Providers can only work with records when the patient has granted active permission, unless break-glass emergency access is used.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="ehr-patient-select">Patient</Label>
              {isPatient ? (
                <div className="rounded-md border border-border bg-muted/30 px-3 py-2 text-sm text-foreground">
                  {patient?.full_name ?? "Current patient"}
                </div>
              ) : (
                <select
                  id="ehr-patient-select"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={selectedPatientId ?? ""}
                  onChange={(event) => setSelectedPatientId(event.target.value || null)}
                >
                  <option value="">Select a patient</option>
                  {providerPatients.map((providerPatient) => (
                    <option key={providerPatient.id} value={providerPatient.id}>
                      {providerPatient.full_name}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="ehr-facility-select">Facility context</Label>
              <select
                id="ehr-facility-select"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={eventForm.facilityId}
                onChange={(event) => setEventForm((current) => ({ ...current, facilityId: event.target.value }))}
              >
                <option value="">No facility context</option>
                {facilities.map((facility) => (
                  <option key={facility.id} value={facility.id}>
                    {facility.facility_name} ({facility.facility_type})
                  </option>
                ))}
              </select>
            </div>
            <div className="rounded-lg border border-border bg-muted/20 p-4 md:col-span-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline">{accessPolicy.canAccessRecords ? "Access permitted" : "Permission required"}</Badge>
                {accessPolicy.requiresBreakGlass && <Badge variant="outline">Break-glass available</Badge>}
                {eventForm.facilityId && affiliationMap.has(eventForm.facilityId) && <Badge variant="outline">Affiliated facility</Badge>}
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                {accessPolicy.canAccessRecords
                  ? "The selected provider context has an active patient-approved access path for this record workflow."
                  : "No active patient-approved access path is available for standard record access in the current provider/facility context."}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className={sectionCardClass}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-primary" />
              Provider and facility identity
            </CardTitle>
            <CardDescription>Portable identifiers make the record structure interoperable across clinics, hospitals, labs, pharmacies, and insurers.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-lg border border-border bg-muted/20 p-4">
              <p className="text-sm font-medium text-foreground">Selected facility</p>
              <p className="text-sm text-muted-foreground">{selectedFacilityName}</p>
            </div>
            <div className="rounded-lg border border-border bg-muted/20 p-4">
              <p className="text-sm font-medium text-foreground">Affiliations</p>
              <p className="text-sm text-muted-foreground">{affiliations.length} active relationship{affiliations.length === 1 ? "" : "s"} available for provider-scoped interoperability.</p>
            </div>
            <div className="rounded-lg border border-border bg-muted/20 p-4">
              <p className="text-sm font-medium text-foreground">FHIR + SMART on FHIR</p>
              <p className="text-sm text-muted-foreground">Payloads stay off-chain and portable through HL7 FHIR R4 resource typing, SMART launch context, and OAuth-aligned metadata.</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid h-auto w-full grid-cols-2 gap-2 sm:grid-cols-5">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="records">Records</TabsTrigger>
          <TabsTrigger value="consent">Consent</TabsTrigger>
          <TabsTrigger value="audit">Audit Trail</TabsTrigger>
          <TabsTrigger value="verify">Verify</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 xl:grid-cols-[1.3fr_0.7fr]">
            <Card className={sectionCardClass}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary" />
                  Sample interoperable patient record flow
                </CardTitle>
                <CardDescription>Create → update → grant consent → access or break-glass → verify, with PHI kept entirely off-chain.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {[
                  {
                    title: "1. Create portable off-chain FHIR data",
                    body: "Clinicians write Observation, DiagnosticReport, MedicationRequest, DocumentReference, and related clinical payloads to the backend database with provider, facility, and identifier metadata.",
                  },
                  {
                    title: "2. Patient approves scoped access",
                    body: "The patient grants time-limited access by provider, facility, record type, and purpose of use. The consent receipt hash is what gets anchored — not the private medical content.",
                  },
                  {
                    title: "3. Access or break glass",
                    body: "Providers can access only when permission exists. Emergency break-glass is a separate fully logged path with actor, timestamp, reason, facility context, and record hash.",
                  },
                  {
                    title: "4. Verify integrity later",
                    body: "A verifier recomputes the off-chain hash and compares it to the anchored proof, confirming integrity without writing PHI to Algorand.",
                  },
                ].map((step) => (
                  <div key={step.title} className="rounded-lg border border-border bg-muted/20 p-4">
                    <p className="text-sm font-medium text-foreground">{step.title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{step.body}</p>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className={sectionCardClass}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Stethoscope className="h-5 w-5 text-primary" />
                  Current context
                </CardTitle>
                <CardDescription>Identity, consent state, and most recent anchored record.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="rounded-lg border border-border bg-muted/20 p-4">
                  <p className="text-sm font-medium text-foreground">Patient</p>
                  <p className="text-sm text-muted-foreground">{patient?.full_name ?? "No patient selected"}</p>
                  <p className="text-xs text-muted-foreground">{patient?.phone_number ?? "—"}</p>
                </div>
                <div className="rounded-lg border border-border bg-muted/20 p-4">
                  <p className="text-sm font-medium text-foreground">Latest record</p>
                  <p className="text-sm text-muted-foreground">{latestResource?.title ?? "No EHR event yet"}</p>
                  <p className="text-xs text-muted-foreground">
                    {latestResource
                      ? `${latestResource.fhir_resource_type} • ${formatDateTime(latestResource.updated_at)}`
                      : "Write the first record to begin the trust workflow."}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-muted/20 p-4">
                  <p className="text-sm font-medium text-foreground">Credential proofs</p>
                  <p className="text-sm text-muted-foreground">{credentialProofs.length} proof{credentialProofs.length === 1 ? "" : "s"} anchored for provider verification.</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="records" className="space-y-4">
          <Card className={sectionCardClass}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileStack className="h-5 w-5 text-primary" />
                Off-chain EHR resources
              </CardTitle>
              <CardDescription>FHIR-aligned records remain private off-chain; only trust metadata is anchored.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Resource</TableHead>
                    <TableHead>Provider / Facility</TableHead>
                    <TableHead>Workflow</TableHead>
                    <TableHead>Version</TableHead>
                    <TableHead>Anchor</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {resources.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground">
                        No EHR records yet for the selected patient context.
                      </TableCell>
                    </TableRow>
                  ) : (
                    resources.map((resource) => {
                      const proof = resource.latest_anchor_proof_id ? proofMap.get(resource.latest_anchor_proof_id) : null;
                      const facility = resource.facility_id ? facilityMap.get(resource.facility_id) : null;
                      const provider = resource.provider_id ? providerMap.get(resource.provider_id) : null;
                      return (
                        <TableRow key={resource.id}>
                          <TableCell>
                            <div>
                              <p className="font-medium text-foreground">{resource.title || resource.fhir_resource_type}</p>
                              <p className="text-xs text-muted-foreground">{resource.fhir_resource_type} • {resource.identifier_value || resource.fhir_resource_id}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="text-sm text-foreground">{provider?.full_name || "Assigned provider"}</p>
                              <p className="text-xs text-muted-foreground">{facility?.facility_name || "No facility"}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{resource.workflow_state}</Badge>
                          </TableCell>
                          <TableCell>v{resource.version_number}</TableCell>
                          <TableCell>
                            {proof ? <Badge variant="outline">{proof.anchor_status}</Badge> : <span className="text-xs text-muted-foreground">Unanchored</span>}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex flex-wrap justify-end gap-2">
                              <Button size="sm" variant="outline" onClick={() => startEditEvent(resource)}>
                                <FilePenLine className="h-4 w-4" />
                                Update
                              </Button>
                              <Button size="sm" variant="outline" onClick={() => openAccessDialog(resource, "standard")}>
                                Access
                              </Button>
                              {isProvider && (
                                <Button size="sm" variant="outline" onClick={() => openAccessDialog(resource, "break_glass")}>
                                  <AlertTriangle className="h-4 w-4" />
                                  Break Glass
                                </Button>
                              )}
                              <Button size="sm" onClick={() => handleVerifyResource(resource)} disabled={busyAction === `verify-${resource.id}`}>
                                {busyAction === `verify-${resource.id}` ? <Loader2 className="h-4 w-4 animate-spin" /> : "Verify"}
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="consent" className="space-y-4">
          <Card className={sectionCardClass}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-primary" />
                Patient consent management
              </CardTitle>
              <CardDescription>Patients own access decisions and can grant, scope, time-limit, and revoke permissions by provider or facility.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {consents.length === 0 ? (
                <div className="rounded-lg border border-border bg-muted/20 p-4 text-sm text-muted-foreground">
                  No consent records yet for this patient.
                </div>
              ) : (
                consents.map((consent) => {
                  const provider = consent.granted_to_provider_id ? providerMap.get(consent.granted_to_provider_id) : null;
                  const facility = consent.granted_to_facility_id ? facilityMap.get(consent.granted_to_facility_id) : null;
                  return (
                    <div key={consent.id} className="rounded-lg border border-border bg-muted/20 p-4">
                      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-medium text-foreground">
                              {provider?.full_name || facility?.facility_name || consent.granted_to_user_id || "Scoped access"}
                            </p>
                            <Badge variant="outline">{consent.status}</Badge>
                            {facility && <Badge variant="outline">{facility.facility_type}</Badge>}
                          </div>
                          <p className="text-sm text-muted-foreground">{consent.purpose_of_use}</p>
                          <p className="text-xs text-muted-foreground">Scopes: {consent.resource_scopes.join(", ") || "All permitted resources"}</p>
                          <p className="text-xs text-muted-foreground">Valid: {formatDateTime(consent.valid_from)} → {formatDateTime(consent.valid_to)}</p>
                        </div>
                        {isPatient && consent.status === "active" && (
                          <Button variant="outline" size="sm" disabled={busyAction === `revoke-${consent.id}`} onClick={() => handleRevokeConsent(consent)}>
                            {busyAction === `revoke-${consent.id}` ? <Loader2 className="h-4 w-4 animate-spin" /> : "Revoke"}
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="audit" className="space-y-4">
          <Card className={sectionCardClass}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ScrollText className="h-5 w-5 text-primary" />
                Immutable audit trail
              </CardTitle>
              <CardDescription>Every write, access, verify, consent, revoke, and break-glass event stores timestamp, actor, reason, context, and record hash.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>When</TableHead>
                    <TableHead>Actor</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Provider / Facility</TableHead>
                    <TableHead>Context</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Hash</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {auditEvents.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center text-muted-foreground">
                        No audit events yet.
                      </TableCell>
                    </TableRow>
                  ) : (
                    auditEvents.map((event) => {
                      const provider = event.provider_id ? providerMap.get(event.provider_id) : null;
                      const facility = event.facility_id ? facilityMap.get(event.facility_id) : null;
                      return (
                        <TableRow key={event.id}>
                          <TableCell>{formatDateTime(event.created_at)}</TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium text-foreground">{event.actor_role}</p>
                              <p className="text-xs text-muted-foreground">{event.actor_user_id.slice(0, 8)}…</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{getActionLabel(event.action)}</Badge>
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="text-sm text-foreground">{provider?.full_name || "—"}</p>
                              <p className="text-xs text-muted-foreground">{facility?.facility_name || "—"}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="text-sm text-foreground">{event.access_context}</p>
                              {event.break_glass_reason && <p className="text-xs text-muted-foreground">{event.break_glass_reason}</p>}
                            </div>
                          </TableCell>
                          <TableCell className="max-w-[260px] text-sm text-muted-foreground">{event.action_reason}</TableCell>
                          <TableCell>
                            <code className="text-xs text-muted-foreground">{event.record_hash.slice(0, 16)}…</code>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="verify" className="space-y-4">
          <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
            <Card className={sectionCardClass}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Fingerprint className="h-5 w-5 text-primary" />
                  Verification screen
                </CardTitle>
                <CardDescription>Compare the current off-chain payload hash to the anchored Algorand proof reference.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {verification ? (
                  <>
                    <div className="rounded-lg border border-border bg-muted/20 p-4">
                      <div className="flex items-center gap-2">
                        {verification.match ? <CheckCircle2 className="h-5 w-5 text-primary" /> : <ShieldAlert className="h-5 w-5 text-destructive" />}
                        <p className="font-medium text-foreground">
                          {verification.match ? "Verified: off-chain record matches anchored proof" : "Mismatch detected between record and proof"}
                        </p>
                      </div>
                      <p className="mt-2 text-sm text-muted-foreground">Resource ID: {verification.resourceId}</p>
                    </div>
                    <div className="grid gap-3">
                      <div className="rounded-lg border border-border p-4">
                        <p className="text-xs uppercase tracking-wide text-muted-foreground">Computed off-chain hash</p>
                        <code className="mt-2 block break-all text-xs text-foreground">{verification.computedHash}</code>
                      </div>
                      <div className="rounded-lg border border-border p-4">
                        <p className="text-xs uppercase tracking-wide text-muted-foreground">Anchored proof hash</p>
                        <code className="mt-2 block break-all text-xs text-foreground">{verification.anchoredHash ?? "No proof"}</code>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="rounded-lg border border-border bg-muted/20 p-4 text-sm text-muted-foreground">
                    Choose Verify on any EHR record to compare the off-chain payload with its anchored trust proof.
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className={sectionCardClass}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-primary" />
                  Interoperability mapping
                </CardTitle>
                <CardDescription>How the simulated workflow aligns with Epic-compatible and standards-based healthcare exchange.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                <div className="rounded-lg border border-border bg-muted/20 p-4">
                  <p className="font-medium text-foreground">HL7 FHIR R4 portability</p>
                  <p className="mt-1">Observation, DiagnosticReport, MedicationRequest, Condition, Encounter, CarePlan, DocumentReference, and Patient payloads are stored off-chain as portable JSON resources.</p>
                </div>
                <div className="rounded-lg border border-border bg-muted/20 p-4">
                  <p className="font-medium text-foreground">SMART on FHIR + OAuth 2.0</p>
                  <p className="mt-1">Source metadata preserves launch context, access purpose, facility identity, and OAuth-aligned interoperability notes for Epic-compatible workflows.</p>
                </div>
                <div className="rounded-lg border border-border bg-muted/20 p-4">
                  <p className="font-medium text-foreground">Algorand trust abstraction</p>
                  <p className="mt-1">Only hashes and proof metadata are anchored today, and the trust adapter can be swapped later without redesigning the EHR schema or consent model.</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={consentOpen} onOpenChange={setConsentOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Grant patient consent</DialogTitle>
            <DialogDescription>Approve a provider, a facility, or both. Only the consent receipt proof is anchored.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="consent-provider">Provider</Label>
                <select
                  id="consent-provider"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={consentForm.providerId}
                  onChange={(event) => setConsentForm((current) => ({ ...current, providerId: event.target.value }))}
                >
                  <option value="">No specific provider</option>
                  {providers.map((provider) => (
                    <option key={provider.id} value={provider.id}>
                      {provider.full_name} ({provider.provider_type})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="consent-facility">Facility</Label>
                <select
                  id="consent-facility"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={consentForm.facilityId}
                  onChange={(event) => setConsentForm((current) => ({ ...current, facilityId: event.target.value }))}
                >
                  <option value="">No specific facility</option>
                  {facilities.map((facility) => (
                    <option key={facility.id} value={facility.id}>
                      {facility.facility_name} ({facility.facility_type})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="consent-purpose">Purpose of use</Label>
              <select
                id="consent-purpose"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={consentForm.purposeOfUse}
                onChange={(event) => setConsentForm((current) => ({ ...current, purposeOfUse: event.target.value }))}
              >
                {PURPOSE_OF_USE_OPTIONS.map((purpose) => (
                  <option key={purpose} value={purpose}>
                    {purpose}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="consent-valid-to">Valid until</Label>
              <Input
                id="consent-valid-to"
                type="datetime-local"
                value={consentForm.validTo}
                onChange={(event) => setConsentForm((current) => ({ ...current, validTo: event.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Resource scopes</Label>
              <div className="flex flex-wrap gap-2">
                {CONSENT_SCOPE_OPTIONS.map((scope) => {
                  const selected = consentForm.resourceScopes.includes(scope);
                  return (
                    <button
                      key={scope}
                      type="button"
                      className={`rounded-md border px-3 py-1.5 text-sm ${selected ? "border-primary bg-primary/10 text-primary" : "border-border bg-background text-muted-foreground"}`}
                      onClick={() =>
                        setConsentForm((current) => ({
                          ...current,
                          resourceScopes: selected
                            ? current.resourceScopes.filter((value) => value !== scope)
                            : [...current.resourceScopes, scope],
                        }))
                      }
                    >
                      {scope}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConsentOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleCreateConsent}
              disabled={busyAction === "consent" || (!consentForm.providerId && !consentForm.facilityId) || consentForm.resourceScopes.length === 0}
            >
              {busyAction === "consent" ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
              Anchor consent
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={eventOpen} onOpenChange={setEventOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{editingResource ? "Update EHR event" : "Write EHR event"}</DialogTitle>
            <DialogDescription>
              Store the clinical payload off-chain and anchor only the integrity proof plus non-PHI interoperability metadata.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="event-resource-type">FHIR resource type</Label>
              <select
                id="event-resource-type"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={eventForm.resourceType}
                onChange={(event) => setEventForm((current) => ({ ...current, resourceType: event.target.value }))}
              >
                {FHIR_RESOURCE_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="event-title">Title</Label>
              <Input id="event-title" value={eventForm.title} onChange={(event) => setEventForm((current) => ({ ...current, title: event.target.value.slice(0, 120) }))} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="event-workflow">Workflow state</Label>
              <Input id="event-workflow" value={eventForm.workflowState} onChange={(event) => setEventForm((current) => ({ ...current, workflowState: event.target.value.slice(0, 120) }))} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="event-facility">Facility context</Label>
              <select
                id="event-facility"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={eventForm.facilityId}
                onChange={(event) => setEventForm((current) => ({ ...current, facilityId: event.target.value }))}
              >
                <option value="">No facility context</option>
                {facilities.filter((facility) => FACILITY_TYPE_OPTIONS.includes(facility.facility_type as (typeof FACILITY_TYPE_OPTIONS)[number])).map((facility) => (
                  <option key={facility.id} value={facility.id}>
                    {facility.facility_name} ({facility.facility_type})
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="event-external-id">External identifier</Label>
              <Input id="event-external-id" value={eventForm.externalIdentifier} onChange={(event) => setEventForm((current) => ({ ...current, externalIdentifier: event.target.value.slice(0, 120) }))} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="event-identifier-system">Identifier system</Label>
              <Input id="event-identifier-system" value={eventForm.identifierSystem} onChange={(event) => setEventForm((current) => ({ ...current, identifierSystem: event.target.value.slice(0, 160) }))} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="event-identifier-value">Identifier value</Label>
              <Input id="event-identifier-value" value={eventForm.identifierValue} onChange={(event) => setEventForm((current) => ({ ...current, identifierValue: event.target.value.slice(0, 160) }))} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="event-reason">Reason</Label>
            <Input id="event-reason" value={eventForm.reason} onChange={(event) => setEventForm((current) => ({ ...current, reason: event.target.value.slice(0, 160) }))} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="event-payload">Off-chain clinical payload JSON</Label>
            <Textarea id="event-payload" className="min-h-[220px] font-mono text-xs" value={eventForm.payload} onChange={(event) => setEventForm((current) => ({ ...current, payload: event.target.value }))} />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setEventOpen(false);
                resetEventComposer();
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleSubmitEvent} disabled={busyAction === "event" || !selectedPatientId}>
              {busyAction === "event" ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileStack className="h-4 w-4" />}
              {editingResource ? "Update and anchor" : "Write and anchor"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={credentialOpen} onOpenChange={setCredentialOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Anchor provider credential proof</DialogTitle>
            <DialogDescription>Keep source credential details off-chain while anchoring a portable trust proof for provider identity.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="credential-type">Credential type</Label>
              <Input id="credential-type" value={credentialForm.credentialType} onChange={(event) => setCredentialForm((current) => ({ ...current, credentialType: event.target.value.slice(0, 80) }))} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="credential-issuer">Issuer</Label>
              <Input id="credential-issuer" value={credentialForm.issuerName} onChange={(event) => setCredentialForm((current) => ({ ...current, issuerName: event.target.value.slice(0, 120) }))} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="credential-source">Source reference</Label>
            <Input id="credential-source" value={credentialForm.sourceReference} onChange={(event) => setCredentialForm((current) => ({ ...current, sourceReference: event.target.value.slice(0, 255) }))} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="credential-details">Off-chain credential details JSON</Label>
            <Textarea id="credential-details" className="min-h-[180px] font-mono text-xs" value={credentialForm.details} onChange={(event) => setCredentialForm((current) => ({ ...current, details: event.target.value }))} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCredentialOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateCredential} disabled={busyAction === "credential"}>
              {busyAction === "credential" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Fingerprint className="h-4 w-4" />}
              Anchor proof
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={accessOpen} onOpenChange={setAccessOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{accessRequest.mode === "break_glass" ? "Break-glass emergency access" : "Log record access"}</DialogTitle>
            <DialogDescription>
              {accessRequest.mode === "break_glass"
                ? "Use only for emergencies. The event will be logged with timestamp, actor, reason, facility context, and record hash."
                : "Capture who accessed what, when, and why without placing clinical data on-chain."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {accessRequest.mode === "break_glass" && (
              <div className="rounded-lg border border-border bg-muted/20 p-4 text-sm text-muted-foreground">
                Explicit patient permission is bypassed only for emergency continuity of care. This path is always fully audited.
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="access-reason">Reason</Label>
              <Textarea
                id="access-reason"
                className="min-h-[120px]"
                value={accessRequest.reason}
                onChange={(event) => setAccessRequest((current) => ({ ...current, reason: event.target.value.slice(0, 200) }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAccessOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleConfirmAccess} disabled={!accessRequest.reason || busyAction === "access" || busyAction === "break-glass"}>
              {busyAction === "access" || busyAction === "break-glass" ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
              {accessRequest.mode === "break_glass" ? "Log break glass" : "Log access"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
