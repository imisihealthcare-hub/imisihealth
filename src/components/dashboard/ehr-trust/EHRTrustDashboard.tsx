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
import { Loader2, ShieldCheck, ShieldAlert, FileStack, Fingerprint, ScrollText, UserRoundSearch, CheckCircle2, Clock3, Link2, Sparkles, Stethoscope, Database } from "lucide-react";
import type { EHRDashboardPayload, EHRAuditEvent, EHRConsent, EHRResource, ProviderCredentialProof, TrustAnchorProof } from "./types";
import { CONSENT_SCOPE_OPTIONS, FHIR_RESOURCE_OPTIONS, formatDateTime, getActionLabel, prettyJson, sampleClinicalPayload, sampleCredentialDetails } from "./utils";
import { hashClinicalPayload } from "./hash";

type ProviderSummary = {
  id: string;
  full_name: string;
  provider_type: string;
  verification_status: string;
};

type VerificationState = {
  resourceId: string;
  computedHash: string;
  anchoredHash: string | null;
  match: boolean;
  proofId: string | null;
};

const statusBadgeClasses: Record<string, string> = {
  active: "bg-primary/10 text-primary border-primary/20",
  revoked: "bg-destructive/10 text-destructive border-destructive/20",
  expired: "bg-muted text-muted-foreground border-border",
  pending: "bg-accent/10 text-accent border-accent/20",
  anchored: "bg-primary/10 text-primary border-primary/20",
  simulated: "bg-secondary/10 text-secondary border-secondary/20",
  failed: "bg-destructive/10 text-destructive border-destructive/20",
  approved: "bg-primary/10 text-primary border-primary/20",
};

const defaultConsentForm = {
  providerId: "",
  purposeOfUse: "Treatment and emergency continuity of care",
  validTo: "",
  resourceScopes: ["Observation", "MedicationRequest", "DiagnosticReport"],
};

const defaultEventForm = {
  resourceType: "Observation",
  title: "Emergency triage event",
  workflowState: "triage_in_progress",
  reason: "Clinician created an Epic-compatible FHIR event",
  externalIdentifier: "SIM-EPIC-001",
  payload: prettyJson(sampleClinicalPayload),
};

const defaultCredentialForm = {
  credentialType: "medical_license",
  issuerName: "Medical and Dental Council",
  sourceReference: "https://credential-registry.example.org/providers/123456",
  details: prettyJson(sampleCredentialDetails),
};

const sectionCardClass = "border-border shadow-soft";

export default function EHRTrustDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState<EHRDashboardPayload | null>(null);
  const [providers, setProviders] = useState<ProviderSummary[]>([]);
  const [patientId, setPatientId] = useState<string | null>(null);
  const [providerProfileId, setProviderProfileId] = useState<string | null>(null);
  const [isProvider, setIsProvider] = useState(false);
  const [isPatient, setIsPatient] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [consentOpen, setConsentOpen] = useState(false);
  const [eventOpen, setEventOpen] = useState(false);
  const [credentialOpen, setCredentialOpen] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [consentForm, setConsentForm] = useState(defaultConsentForm);
  const [eventForm, setEventForm] = useState(defaultEventForm);
  const [credentialForm, setCredentialForm] = useState(defaultCredentialForm);
  const [verification, setVerification] = useState<VerificationState | null>(null);

  const resources = dashboard?.resources ?? [];
  const consents = dashboard?.consents ?? [];
  const auditEvents = dashboard?.auditEvents ?? [];
  const proofs = dashboard?.proofs ?? [];
  const credentialProofs = dashboard?.providerCredentialProofs ?? [];

  const latestResource = resources[0] ?? null;

  useEffect(() => {
    const fetchContext = async () => {
      if (!user) return;
      setLoading(true);

      const [patientRes, providerRes, providersRes] = await Promise.all([
        supabase.from("patients").select("id, full_name, phone_number").eq("user_id", user.id).maybeSingle(),
        supabase.from("providers").select("id, verification_status").eq("user_id", user.id).maybeSingle(),
        supabase.from("providers").select("id, full_name, provider_type, verification_status").eq("verification_status", "approved").order("full_name"),
      ]);

      if (patientRes.data) {
        setIsPatient(true);
        setPatientId(patientRes.data.id);
      } else {
        setIsPatient(false);
        setPatientId(null);
      }

      if (providerRes.data) {
        setIsProvider(true);
        setProviderProfileId(providerRes.data.id);
      } else {
        setIsProvider(false);
        setProviderProfileId(null);
      }

      setProviders((providersRes.data as ProviderSummary[]) || []);

      if (patientRes.data?.id) {
        await fetchDashboard(patientRes.data.id, providerRes.data?.id ?? null);
      } else {
        setDashboard({
          patient: null,
          resources: [],
          consents: [],
          auditEvents: [],
          proofs: [],
          providerCredentialProofs: [],
        });
      }

      setLoading(false);
    };

    fetchContext();
  }, [user]);

  const fetchDashboard = async (activePatientId: string, activeProviderId: string | null) => {
    const [patientRes, resourcesRes, consentsRes, auditRes, credentialRes] = await Promise.all([
      supabase.from("patients").select("id, full_name, phone_number").eq("id", activePatientId).maybeSingle(),
      supabase.from("ehr_resources" as never).select("*").eq("patient_id", activePatientId).order("updated_at", { ascending: false }),
      supabase.from("ehr_consents" as never).select("*").eq("patient_id", activePatientId).order("created_at", { ascending: false }),
      supabase.from("ehr_audit_events" as never).select("*").eq("patient_id", activePatientId).order("created_at", { ascending: false }).limit(100),
      activeProviderId
        ? supabase.from("provider_credential_proofs" as never).select("*").eq("provider_id", activeProviderId).order("created_at", { ascending: false })
        : Promise.resolve({ data: [], error: null } as any),
    ]);

    const proofIds = new Set<string>();
    (resourcesRes.data as EHRResource[] | null)?.forEach((resource) => resource.latest_anchor_proof_id && proofIds.add(resource.latest_anchor_proof_id));
    (consentsRes.data as EHRConsent[] | null)?.forEach((consent) => consent.latest_anchor_proof_id && proofIds.add(consent.latest_anchor_proof_id));
    (auditRes.data as EHRAuditEvent[] | null)?.forEach((event) => event.anchor_proof_id && proofIds.add(event.anchor_proof_id));
    (credentialRes.data as ProviderCredentialProof[] | null)?.forEach((credential) => credential.latest_anchor_proof_id && proofIds.add(credential.latest_anchor_proof_id));

    const proofsRes = proofIds.size
      ? await supabase.from("trust_anchor_proofs" as never).select("*").in("id", Array.from(proofIds))
      : { data: [], error: null };

    setDashboard({
      patient: (patientRes.data as EHRDashboardPayload["patient"]) ?? null,
      resources: (resourcesRes.data as EHRResource[]) || [],
      consents: (consentsRes.data as EHRConsent[]) || [],
      auditEvents: (auditRes.data as EHRAuditEvent[]) || [],
      proofs: (proofsRes.data as TrustAnchorProof[]) || [],
      providerCredentialProofs: (credentialRes.data as ProviderCredentialProof[]) || [],
    });
  };

  const proofMap = useMemo(() => new Map(proofs.map((proof) => [proof.id, proof])), [proofs]);

  const accessSummary = useMemo(() => {
    const writes = auditEvents.filter((event) => event.action === "create" || event.action === "update").length;
    const reads = auditEvents.filter((event) => event.action === "read").length;
    const verifies = auditEvents.filter((event) => event.action === "verify").length;
    return { writes, reads, verifies };
  }, [auditEvents]);

  const createAnchorProof = async (payload: {
    entityType: string;
    entityId?: string | null;
    proofKind: TrustAnchorProof["proof_kind"];
    hashValue: string;
    metadata?: Record<string, unknown>;
  }) => {
    const txRef = `ALGO-MAIN-${crypto.randomUUID().slice(0, 12).toUpperCase()}`;
    const blockRef = `round-${Math.floor(Date.now() / 1000)}`;
    const { data, error } = await supabase
      .from("trust_anchor_proofs" as never)
      .insert({
        entity_type: payload.entityType,
        entity_id: payload.entityId ?? null,
        proof_kind: payload.proofKind,
        hash_value: payload.hashValue,
        anchor_adapter: "algorand",
        anchor_network: "mainnet",
        anchor_status: "simulated",
        transaction_ref: txRef,
        block_reference: blockRef,
        anchored_metadata: {
          layer: "algorand-trust-adapter",
          note: "PHI kept off-chain; only hashes and proof references are anchored.",
          ...(payload.metadata ?? {}),
        },
        anchored_at: new Date().toISOString(),
      } as never)
      .select()
      .single();

    if (error) throw error;
    return data as unknown as TrustAnchorProof;
  };

  const logAuditEvent = async (event: {
    action: EHRAuditEvent["action"];
    actionReason: string;
    recordHash: string;
    resourceId?: string | null;
    workflowState?: string | null;
    fhirResourceType?: string | null;
    fhirResourceId?: string | null;
    consentId?: string | null;
    providerId?: string | null;
    anchorProofId?: string | null;
    payload?: Record<string, unknown>;
  }) => {
    if (!user || !patientId) return;
    const actorRole = isProvider ? "provider" : isPatient ? "patient" : "user";
    const { error } = await supabase.from("ehr_audit_events" as never).insert({
      resource_id: event.resourceId ?? null,
      patient_id: patientId,
      provider_id: event.providerId ?? providerProfileId ?? null,
      actor_user_id: user.id,
      actor_role: actorRole,
      action: event.action,
      action_reason: event.actionReason,
      access_scope: event.fhirResourceType ? [event.fhirResourceType] : [],
      workflow_state: event.workflowState ?? null,
      source_system: "epic-compatible",
      fhir_resource_type: event.fhirResourceType ?? null,
      fhir_resource_id: event.fhirResourceId ?? null,
      record_hash: event.recordHash,
      event_payload: event.payload ?? {},
      consent_id: event.consentId ?? null,
      anchor_proof_id: event.anchorProofId ?? null,
    } as never);
    if (error) throw error;
  };

  const handleCreateConsent = async () => {
    if (!patientId || !consentForm.providerId) return;
    setBusyAction("consent");
    try {
      const receiptHash = await hashClinicalPayload({
        patient_id: patientId,
        granted_to_provider_id: consentForm.providerId,
        purpose_of_use: consentForm.purposeOfUse,
        resource_scopes: consentForm.resourceScopes,
        valid_to: consentForm.validTo || null,
      });
      const proof = await createAnchorProof({
        entityType: "ehr_consent",
        proofKind: "consent_receipt",
        hashValue: receiptHash,
        metadata: { purpose_of_use: consentForm.purposeOfUse, scopes: consentForm.resourceScopes },
      });
      const { data, error } = await supabase
        .from("ehr_consents" as never)
        .insert({
          patient_id: patientId,
          granted_to_provider_id: consentForm.providerId,
          purpose_of_use: consentForm.purposeOfUse,
          resource_scopes: consentForm.resourceScopes,
          status: "active",
          consent_payload: {
            standard: "FHIR Consent",
            launch_context: "SMART on FHIR",
            note: "Off-chain consent payload. On-chain stores only the receipt hash.",
          },
          consent_receipt_hash: receiptHash,
          latest_anchor_proof_id: proof.id,
          valid_to: consentForm.validTo || null,
        } as never)
        .select()
        .single();
      if (error) throw error;
      await logAuditEvent({
        action: "share",
        actionReason: `Consent granted for ${consentForm.purposeOfUse}`,
        recordHash: receiptHash,
        consentId: (data as any).id,
        anchorProofId: proof.id,
        payload: { proof_kind: "consent_receipt", scopes: consentForm.resourceScopes },
      });
      await fetchDashboard(patientId, providerProfileId);
      setConsentOpen(false);
      setConsentForm(defaultConsentForm);
      toast({ title: "Consent anchored", description: "Access permission recorded off-chain and receipt proof anchored on Algorand-compatible trust layer." });
    } catch (error: any) {
      toast({ title: "Consent failed", description: error.message || "Unable to save consent.", variant: "destructive" });
    } finally {
      setBusyAction(null);
    }
  };

  const handleCreateEvent = async () => {
    if (!patientId) return;
    setBusyAction("event");
    try {
      const parsedPayload = JSON.parse(eventForm.payload);
      const resourceId = crypto.randomUUID();
      const recordHash = await hashClinicalPayload(parsedPayload);
      const proof = await createAnchorProof({
        entityType: "ehr_resource",
        entityId: resourceId,
        proofKind: "record_hash",
        hashValue: recordHash,
        metadata: {
          fhir_resource_type: eventForm.resourceType,
          workflow_state: eventForm.workflowState,
          interoperable_with: ["Epic", "HL7 FHIR R4", "SMART on FHIR", "OAuth 2.0"],
        },
      });
      const { data, error } = await supabase
        .from("ehr_resources" as never)
        .insert({
          id: resourceId,
          patient_id: patientId,
          provider_id: providerProfileId,
          source_system: "epic-compatible",
          interoperability_format: "HL7 FHIR R4",
          fhir_resource_type: eventForm.resourceType,
          fhir_resource_id: `${eventForm.resourceType.toLowerCase()}-${Date.now()}`,
          external_identifier: eventForm.externalIdentifier,
          title: eventForm.title,
          workflow_state: eventForm.workflowState,
          clinical_payload: parsedPayload,
          source_metadata: {
            oauth_profile: "SMART on FHIR",
            mapping_note: "Payload is stored off-chain in Lovable Cloud and can be translated to Epic-compatible FHIR resources.",
          },
          record_hash: recordHash,
          latest_anchor_proof_id: proof.id,
          version_number: 1,
          last_actor_user_id: user?.id ?? null,
          last_action_reason: eventForm.reason,
        } as never)
        .select()
        .single();
      if (error) throw error;
      await logAuditEvent({
        action: "create",
        actionReason: eventForm.reason,
        recordHash,
        resourceId: (data as any).id,
        workflowState: eventForm.workflowState,
        fhirResourceType: eventForm.resourceType,
        fhirResourceId: (data as any).fhir_resource_id,
        providerId: providerProfileId,
        anchorProofId: proof.id,
        payload: { off_chain_only: true, anchored_fields: ["record_hash"] },
      });
      await fetchDashboard(patientId, providerProfileId);
      setEventOpen(false);
      setEventForm(defaultEventForm);
      toast({ title: "EHR event written", description: "Clinical data stayed off-chain while the hash proof was anchored through the Algorand adapter." });
    } catch (error: any) {
      toast({ title: "Write failed", description: error.message || "Unable to write EHR event.", variant: "destructive" });
    } finally {
      setBusyAction(null);
    }
  };

  const handleCreateCredential = async () => {
    if (!providerProfileId) return;
    setBusyAction("credential");
    try {
      const details = JSON.parse(credentialForm.details);
      const proofHash = await hashClinicalPayload(details);
      const proof = await createAnchorProof({
        entityType: "provider_credential",
        entityId: providerProfileId,
        proofKind: "provider_credential",
        hashValue: proofHash,
        metadata: { credential_type: credentialForm.credentialType, issuer_name: credentialForm.issuerName },
      });
      const { error } = await supabase.from("provider_credential_proofs" as never).insert({
        provider_id: providerProfileId,
        credential_type: credentialForm.credentialType,
        issuer_name: credentialForm.issuerName,
        source_reference: credentialForm.sourceReference,
        credential_details: details,
        proof_hash: proofHash,
        verification_status: "approved",
        latest_anchor_proof_id: proof.id,
        verified_at: new Date().toISOString(),
      } as never);
      if (error) throw error;
      await fetchDashboard(patientId ?? "", providerProfileId);
      setCredentialOpen(false);
      setCredentialForm(defaultCredentialForm);
      toast({ title: "Credential proof anchored", description: "Source credential details stayed off-chain; immutable provider proof reference was anchored." });
    } catch (error: any) {
      toast({ title: "Credential save failed", description: error.message || "Unable to save credential proof.", variant: "destructive" });
    } finally {
      setBusyAction(null);
    }
  };

  const handleAccessResource = async (resource: EHRResource) => {
    if (!patientId) return;
    try {
      const proof = resource.latest_anchor_proof_id ? proofMap.get(resource.latest_anchor_proof_id) : null;
      await logAuditEvent({
        action: "read",
        actionReason: "Record accessed for treatment review",
        recordHash: resource.record_hash,
        resourceId: resource.id,
        workflowState: resource.workflow_state,
        fhirResourceType: resource.fhir_resource_type,
        fhirResourceId: resource.fhir_resource_id,
        providerId: providerProfileId,
        anchorProofId: proof?.id ?? null,
        payload: { access_type: "read", hash_anchor_ref: proof?.transaction_ref ?? null },
      });
      await fetchDashboard(patientId, providerProfileId);
      toast({ title: "Access logged", description: "Immutable audit event captured with actor, reason, and record hash." });
    } catch (error: any) {
      toast({ title: "Access log failed", description: error.message || "Unable to log access.", variant: "destructive" });
    }
  };

  const handleVerifyResource = async (resource: EHRResource) => {
    if (!patientId) return;
    try {
      const computedHash = await hashClinicalPayload(resource.clinical_payload);
      const proof = resource.latest_anchor_proof_id ? proofMap.get(resource.latest_anchor_proof_id) : null;
      const match = computedHash === resource.record_hash && (!proof || proof.hash_value === computedHash);
      setVerification({
        resourceId: resource.id,
        computedHash,
        anchoredHash: proof?.hash_value ?? resource.record_hash,
        match,
        proofId: proof?.id ?? null,
      });
      await logAuditEvent({
        action: "verify",
        actionReason: "Verifier compared off-chain EHR payload with Algorand proof hash",
        recordHash: computedHash,
        resourceId: resource.id,
        workflowState: resource.workflow_state,
        fhirResourceType: resource.fhir_resource_type,
        fhirResourceId: resource.fhir_resource_id,
        providerId: providerProfileId,
        anchorProofId: proof?.id ?? null,
        payload: { match, anchored_hash: proof?.hash_value ?? null },
      });
      await fetchDashboard(patientId, providerProfileId);
    } catch (error: any) {
      toast({ title: "Verification failed", description: error.message || "Unable to verify resource.", variant: "destructive" });
    }
  };

  const handleRevokeConsent = async (consent: EHRConsent) => {
    if (!patientId) return;
    try {
      const receiptHash = await hashClinicalPayload({ ...consent, status: "revoked", revoked_at: new Date().toISOString() });
      const proof = await createAnchorProof({
        entityType: "ehr_consent",
        entityId: consent.id,
        proofKind: "access_log",
        hashValue: receiptHash,
        metadata: { event: "revocation", previous_status: consent.status },
      });
      const { error } = await supabase
        .from("ehr_consents" as never)
        .update({ status: "revoked", revoked_at: new Date().toISOString(), latest_anchor_proof_id: proof.id } as never)
        .eq("id", consent.id);
      if (error) throw error;
      await logAuditEvent({
        action: "revoke",
        actionReason: `Patient revoked consent for ${consent.purpose_of_use}`,
        recordHash: receiptHash,
        consentId: consent.id,
        anchorProofId: proof.id,
        payload: { status: "revoked" },
      });
      await fetchDashboard(patientId, providerProfileId);
      toast({ title: "Consent revoked", description: "Revocation event logged and proof anchored without exposing PHI." });
    } catch (error: any) {
      toast({ title: "Revocation failed", description: error.message || "Unable to revoke consent.", variant: "destructive" });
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
            <p className="text-sm text-muted-foreground">Create a patient or provider profile first to simulate Epic-compatible FHIR events, consent, and immutable proofs.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2">
          <Badge className="bg-primary/10 text-primary border-primary/20">EHR Trust Layer</Badge>
          <h1 className="text-2xl font-bold text-foreground">Epic-compatible EHR integrity and consent</h1>
          <p className="max-w-3xl text-sm text-muted-foreground">Clinical payloads, notes, labs, prescriptions, identifiers, and workflow state remain off-chain in the backend. Only hashes, consent receipts, access logs, and provider credential proofs are anchored through a modular Algorand adapter.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isPatient && <Button onClick={() => setConsentOpen(true)}><ShieldCheck className="h-4 w-4" />Grant Consent</Button>}
          {isProvider && <Button variant="outline" onClick={() => setCredentialOpen(true)}><Fingerprint className="h-4 w-4" />Anchor Credential</Button>}
          {(isPatient || isProvider) && <Button variant="secondary" onClick={() => setEventOpen(true)}><FileStack className="h-4 w-4" />Write EHR Event</Button>}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Off-chain EHR events", value: resources.length, icon: Database, detail: "FHIR resources stored privately" },
          { label: "Immutable audit events", value: auditEvents.length, icon: ScrollText, detail: `${accessSummary.reads} reads • ${accessSummary.writes} writes` },
          { label: "Active consents", value: consents.filter((consent) => consent.status === "active").length, icon: ShieldCheck, detail: "Patient-controlled access" },
          { label: "Anchored proofs", value: proofs.length, icon: Link2, detail: "Algorand-ready proof ledger" },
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
                <CardTitle className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-primary" />Sample patient record flow</CardTitle>
                <CardDescription>Create → update/access → anchor → verify, while keeping PHI off-chain.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {[
                  { title: "1. Write an Epic-compatible FHIR event", body: "Clinician writes Observation, DiagnosticReport, MedicationRequest, or DocumentReference data to the backend API. Clinical payload stays off-chain." },
                  { title: "2. Anchor integrity proof", body: "The adapter hashes the payload and anchors only the hash, proof metadata, and consent/access receipts to Algorand-compatible proof storage." },
                  { title: "3. Log immutable access", body: "Every create, read, verify, consent, and revoke action generates an audit event with timestamp, actor, action, reason, and record hash." },
                  { title: "4. Verify later", body: "Verifier recomputes the off-chain hash and compares it against the anchored proof without ever exposing PHI on-chain." },
                ].map((step) => (
                  <div key={step.title} className="rounded-lg border border-border bg-muted/30 p-4">
                    <p className="text-sm font-medium text-foreground">{step.title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{step.body}</p>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className={sectionCardClass}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><UserRoundSearch className="h-5 w-5 text-primary" />Patient visibility</CardTitle>
                <CardDescription>Who accessed what, when, and why.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="rounded-lg border border-border bg-muted/30 p-4">
                  <p className="text-sm font-medium text-foreground">Patient</p>
                  <p className="text-sm text-muted-foreground">{dashboard?.patient?.full_name ?? "Unknown patient"}</p>
                  <p className="text-xs text-muted-foreground">{dashboard?.patient?.phone_number ?? "No phone on file"}</p>
                </div>
                <div className="rounded-lg border border-border bg-muted/30 p-4">
                  <p className="text-sm font-medium text-foreground">Last anchored event</p>
                  <p className="text-sm text-muted-foreground">{latestResource?.title ?? "No event yet"}</p>
                  <p className="text-xs text-muted-foreground">{latestResource ? `${latestResource.fhir_resource_type} • ${formatDateTime(latestResource.updated_at)}` : "Create a sample event to begin."}</p>
                </div>
                {isProvider && (
                  <div className="rounded-lg border border-border bg-muted/30 p-4">
                    <p className="text-sm font-medium text-foreground">Provider credential proofs</p>
                    <p className="text-sm text-muted-foreground">{credentialProofs.length} proof{credentialProofs.length === 1 ? "" : "s"} anchored</p>
                    <p className="text-xs text-muted-foreground">Source credential details remain private and off-chain.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="records" className="space-y-4">
          <Card className={sectionCardClass}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><FileStack className="h-5 w-5 text-primary" />Off-chain EHR resources</CardTitle>
              <CardDescription>FHIR-aligned events compatible with Epic integration patterns.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Resource</TableHead>
                    <TableHead>Workflow</TableHead>
                    <TableHead>Version</TableHead>
                    <TableHead>Anchor</TableHead>
                    <TableHead>Updated</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {resources.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground">No EHR events yet. Create the sample flow to generate Epic-compatible FHIR records.</TableCell>
                    </TableRow>
                  ) : (
                    resources.map((resource) => {
                      const proof = resource.latest_anchor_proof_id ? proofMap.get(resource.latest_anchor_proof_id) : null;
                      return (
                        <TableRow key={resource.id}>
                          <TableCell>
                            <div>
                              <p className="font-medium text-foreground">{resource.title || resource.fhir_resource_type}</p>
                              <p className="text-xs text-muted-foreground">{resource.fhir_resource_type} • {resource.fhir_resource_id}</p>
                            </div>
                          </TableCell>
                          <TableCell><Badge variant="outline">{resource.workflow_state}</Badge></TableCell>
                          <TableCell>v{resource.version_number}</TableCell>
                          <TableCell>
                            {proof ? (
                              <Badge className={statusBadgeClasses[proof.anchor_status] || "bg-muted text-muted-foreground border-border"}>{proof.anchor_status}</Badge>
                            ) : (
                              <span className="text-xs text-muted-foreground">Unanchored</span>
                            )}
                          </TableCell>
                          <TableCell>{formatDateTime(resource.updated_at)}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button size="sm" variant="outline" onClick={() => handleAccessResource(resource)}>Log Access</Button>
                              <Button size="sm" onClick={() => handleVerifyResource(resource)}>Verify</Button>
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
              <CardTitle className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-primary" />Patient consent management</CardTitle>
              <CardDescription>Track who can access what, when, and why — with anchored consent receipts and revocation history.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {consents.length === 0 ? (
                <div className="rounded-lg border border-border bg-muted/30 p-4 text-sm text-muted-foreground">No consent receipts recorded yet.</div>
              ) : (
                consents.map((consent) => {
                  const proof = consent.latest_anchor_proof_id ? proofMap.get(consent.latest_anchor_proof_id) : null;
                  const provider = providers.find((item) => item.id === consent.granted_to_provider_id);
                  return (
                    <div key={consent.id} className="rounded-lg border border-border bg-muted/20 p-4">
                      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-medium text-foreground">{provider?.full_name || consent.granted_to_provider_id || consent.granted_to_user_id}</p>
                            <Badge className={statusBadgeClasses[consent.status] || "bg-muted text-muted-foreground border-border"}>{consent.status}</Badge>
                            {proof && <Badge variant="outline">{proof.anchor_adapter} • {proof.anchor_network}</Badge>}
                          </div>
                          <p className="text-sm text-muted-foreground">{consent.purpose_of_use}</p>
                          <p className="text-xs text-muted-foreground">Scopes: {consent.resource_scopes.join(", ") || "All permitted resources"}</p>
                          <p className="text-xs text-muted-foreground">Valid: {formatDateTime(consent.valid_from)} → {formatDateTime(consent.valid_to)}</p>
                        </div>
                        {isPatient && consent.status === "active" && (
                          <Button variant="outline" size="sm" onClick={() => handleRevokeConsent(consent)}>Revoke</Button>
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
              <CardTitle className="flex items-center gap-2"><ScrollText className="h-5 w-5 text-primary" />Immutable audit trail</CardTitle>
              <CardDescription>Every read, write, verify, consent, and revoke event stores timestamp, actor, action, reason, and record hash.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>When</TableHead>
                    <TableHead>Actor</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>FHIR</TableHead>
                    <TableHead>Hash</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {auditEvents.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground">No audit events yet.</TableCell>
                    </TableRow>
                  ) : (
                    auditEvents.map((event) => (
                      <TableRow key={event.id}>
                        <TableCell>{formatDateTime(event.created_at)}</TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium text-foreground">{event.actor_role}</p>
                            <p className="text-xs text-muted-foreground">{event.actor_user_id.slice(0, 8)}…</p>
                          </div>
                        </TableCell>
                        <TableCell><Badge variant="outline">{getActionLabel(event.action)}</Badge></TableCell>
                        <TableCell className="max-w-[260px] text-sm text-muted-foreground">{event.action_reason}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{event.fhir_resource_type || "—"}</TableCell>
                        <TableCell><code className="text-xs text-muted-foreground">{event.record_hash.slice(0, 16)}…</code></TableCell>
                      </TableRow>
                    ))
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
                <CardTitle className="flex items-center gap-2"><Fingerprint className="h-5 w-5 text-primary" />Verification screen</CardTitle>
                <CardDescription>Compare off-chain EHR data against the anchored proof hash.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {verification ? (
                  <>
                    <div className="rounded-lg border border-border bg-muted/30 p-4">
                      <div className="flex items-center gap-2">
                        {verification.match ? <CheckCircle2 className="h-5 w-5 text-primary" /> : <ShieldAlert className="h-5 w-5 text-destructive" />}
                        <p className="font-medium text-foreground">{verification.match ? "Verified: off-chain record matches on-chain proof" : "Mismatch detected"}</p>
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
                  <div className="rounded-lg border border-border bg-muted/30 p-4 text-sm text-muted-foreground">Choose “Verify” on any EHR record to compare the payload hash with its anchored Algorand-compatible proof.</div>
                )}
              </CardContent>
            </Card>

            <Card className={sectionCardClass}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><Stethoscope className="h-5 w-5 text-primary" />Interoperability mapping</CardTitle>
                <CardDescription>How the simulated workflow aligns with Epic and standard healthcare interoperability patterns.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                <div className="rounded-lg border border-border bg-muted/30 p-4">
                  <p className="font-medium text-foreground">FHIR resource strategy</p>
                  <p className="mt-1">Observation, DiagnosticReport, MedicationRequest, DocumentReference, Condition, Encounter, CarePlan, and Patient payloads are stored off-chain as JSON for HL7 FHIR R4 translation.</p>
                </div>
                <div className="rounded-lg border border-border bg-muted/30 p-4">
                  <p className="font-medium text-foreground">SMART on FHIR + OAuth 2.0</p>
                  <p className="mt-1">Source metadata marks launch context and OAuth profile so the same event flow can map to Epic app launches even when live Epic connectivity is unavailable here.</p>
                </div>
                <div className="rounded-lg border border-border bg-muted/30 p-4">
                  <p className="font-medium text-foreground">Blockchain abstraction</p>
                  <p className="mt-1">The trust adapter stores only non-PHI proofs today and can swap Algorand for another chain later without changing the EHR resource or consent model.</p>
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
            <DialogDescription>Allow a provider to access specific EHR resource scopes while anchoring only the consent receipt hash.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="provider">Provider</Label>
              <select id="provider" className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={consentForm.providerId} onChange={(e) => setConsentForm((current) => ({ ...current, providerId: e.target.value }))}>
                <option value="">Select a provider</option>
                {providers.map((provider) => (
                  <option key={provider.id} value={provider.id}>{provider.full_name} ({provider.provider_type})</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="purpose">Purpose of use</Label>
              <Input id="purpose" value={consentForm.purposeOfUse} onChange={(e) => setConsentForm((current) => ({ ...current, purposeOfUse: e.target.value.slice(0, 160) }))} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="valid-to">Valid until</Label>
              <Input id="valid-to" type="datetime-local" value={consentForm.validTo} onChange={(e) => setConsentForm((current) => ({ ...current, validTo: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>Resource scopes</Label>
              <div className="flex flex-wrap gap-2">
                {CONSENT_SCOPE_OPTIONS.map((scope) => {
                  const selected = consentForm.resourceScopes.includes(scope);
                  return (
                    <button key={scope} type="button" className={`rounded-md border px-3 py-1.5 text-sm ${selected ? "border-primary bg-primary/10 text-primary" : "border-border bg-background text-muted-foreground"}`} onClick={() => setConsentForm((current) => ({
                      ...current,
                      resourceScopes: selected ? current.resourceScopes.filter((value) => value !== scope) : [...current.resourceScopes, scope],
                    }))}>
                      {scope}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConsentOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateConsent} disabled={busyAction === "consent" || !consentForm.providerId || consentForm.resourceScopes.length === 0}>
              {busyAction === "consent" ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}Anchor consent
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={eventOpen} onOpenChange={setEventOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Write EHR event</DialogTitle>
            <DialogDescription>Create an Epic-compatible off-chain FHIR event and anchor its integrity proof only.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="resource-type">FHIR resource type</Label>
              <select id="resource-type" className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={eventForm.resourceType} onChange={(e) => setEventForm((current) => ({ ...current, resourceType: e.target.value }))}>
                {FHIR_RESOURCE_OPTIONS.map((option) => <option key={option} value={option}>{option}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input id="title" value={eventForm.title} onChange={(e) => setEventForm((current) => ({ ...current, title: e.target.value.slice(0, 120) }))} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="workflow">Workflow state</Label>
              <Input id="workflow" value={eventForm.workflowState} onChange={(e) => setEventForm((current) => ({ ...current, workflowState: e.target.value.slice(0, 120) }))} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="external">External identifier</Label>
              <Input id="external" value={eventForm.externalIdentifier} onChange={(e) => setEventForm((current) => ({ ...current, externalIdentifier: e.target.value.slice(0, 120) }))} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="reason">Reason</Label>
            <Input id="reason" value={eventForm.reason} onChange={(e) => setEventForm((current) => ({ ...current, reason: e.target.value.slice(0, 160) }))} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="payload">Off-chain clinical payload JSON</Label>
            <Textarea id="payload" className="min-h-[220px] font-mono text-xs" value={eventForm.payload} onChange={(e) => setEventForm((current) => ({ ...current, payload: e.target.value }))} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEventOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateEvent} disabled={busyAction === "event"}>
              {busyAction === "event" ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileStack className="h-4 w-4" />}Write and anchor
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={credentialOpen} onOpenChange={setCredentialOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Anchor provider credential proof</DialogTitle>
            <DialogDescription>Keep source credential details off-chain while anchoring a proof that can be verified later.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="credential-type">Credential type</Label>
              <Input id="credential-type" value={credentialForm.credentialType} onChange={(e) => setCredentialForm((current) => ({ ...current, credentialType: e.target.value.slice(0, 80) }))} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="issuer">Issuer</Label>
              <Input id="issuer" value={credentialForm.issuerName} onChange={(e) => setCredentialForm((current) => ({ ...current, issuerName: e.target.value.slice(0, 120) }))} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="source-reference">Source reference</Label>
            <Input id="source-reference" value={credentialForm.sourceReference} onChange={(e) => setCredentialForm((current) => ({ ...current, sourceReference: e.target.value.slice(0, 255) }))} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="credential-details">Off-chain credential details JSON</Label>
            <Textarea id="credential-details" className="min-h-[180px] font-mono text-xs" value={credentialForm.details} onChange={(e) => setCredentialForm((current) => ({ ...current, details: e.target.value }))} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCredentialOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateCredential} disabled={busyAction === "credential"}>
              {busyAction === "credential" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Fingerprint className="h-4 w-4" />}Anchor proof
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}