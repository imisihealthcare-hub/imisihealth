import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { z } from "https://esm.sh/zod@3.23.8";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

const DashboardSchema = z.object({
  patient_id: z.string().uuid(),
  facility_id: z.string().uuid().nullable().optional(),
});

const WriteEventSchema = z.object({
  patient_id: z.string().uuid(),
  provider_id: z.string().uuid().nullable().optional(),
  facility_id: z.string().uuid().nullable().optional(),
  fhir_resource_type: z.string().min(1).max(80),
  title: z.string().min(1).max(120),
  workflow_state: z.string().min(1).max(120),
  external_identifier: z.string().max(120).nullable().optional(),
  identifier_system: z.string().max(160).nullable().optional(),
  identifier_value: z.string().max(160).nullable().optional(),
  action_reason: z.string().min(1).max(200),
  clinical_payload: z.record(z.any()),
});

const UpdateEventSchema = WriteEventSchema.extend({
  resource_id: z.string().uuid(),
});

const ConsentSchema = z.object({
  patient_id: z.string().uuid(),
  granted_to_provider_id: z.string().uuid().nullable().optional(),
  granted_to_facility_id: z.string().uuid().nullable().optional(),
  purpose_of_use: z.string().min(1).max(160),
  resource_scopes: z.array(z.string().min(1).max(80)).min(1),
  valid_to: z.string().datetime().nullable().optional(),
  consent_scope_metadata: z.record(z.any()).optional(),
}).refine((value) => Boolean(value.granted_to_provider_id || value.granted_to_facility_id), {
  message: "A provider or facility must be selected",
  path: ["granted_to_provider_id"],
});

const RevokeConsentSchema = z.object({
  patient_id: z.string().uuid(),
  consent_id: z.string().uuid(),
  reason: z.string().min(1).max(200),
});

const CredentialSchema = z.object({
  provider_id: z.string().uuid(),
  credential_type: z.string().min(1).max(80),
  issuer_name: z.string().min(1).max(120),
  source_reference: z.string().max(255).nullable().optional(),
  credential_details: z.record(z.any()),
});

const AccessSchema = z.object({
  patient_id: z.string().uuid(),
  resource_id: z.string().uuid(),
  facility_id: z.string().uuid().nullable().optional(),
  action_reason: z.string().min(1).max(200),
  break_glass_reason: z.string().max(200).nullable().optional(),
});

const VerifySchema = z.object({
  patient_id: z.string().uuid(),
  resource_id: z.string().uuid(),
});

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function sha256Hex(input: string) {
  const encoded = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function hashJson(value: unknown) {
  return sha256Hex(JSON.stringify(value));
}

async function getAuthedContext(req: Request) {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) throw new Error("Missing authorization header");

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl) throw new Error("SUPABASE_URL is not configured");
  if (!anonKey) throw new Error("SUPABASE_ANON_KEY is not configured");
  if (!serviceRoleKey) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not configured");

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const adminClient = createClient(supabaseUrl, serviceRoleKey);

  const { data: userResult, error: userError } = await userClient.auth.getUser();
  if (userError || !userResult.user) throw new Error("Unauthorized");

  const [patientRes, providerRes] = await Promise.all([
    adminClient.from("patients").select("id, full_name, phone_number").eq("user_id", userResult.user.id).maybeSingle(),
    adminClient.from("providers").select("id, full_name, provider_type, verification_status").eq("user_id", userResult.user.id).maybeSingle(),
  ]);

  return {
    adminClient,
    user: userResult.user,
    patient: patientRes.data,
    provider: providerRes.data,
  };
}

async function createAnchorProof(
  adminClient: ReturnType<typeof createClient>,
  proof: {
    entity_type: string;
    entity_id?: string | null;
    proof_kind: "record_hash" | "consent_receipt" | "access_log" | "provider_credential";
    hash_value: string;
    anchored_metadata?: Record<string, unknown>;
  },
) {
  const transaction_ref = `ALGO-MAIN-${crypto.randomUUID().slice(0, 12).toUpperCase()}`;
  const block_reference = `round-${Math.floor(Date.now() / 1000)}`;

  const { data, error } = await adminClient
    .from("trust_anchor_proofs")
    .insert({
      ...proof,
      anchor_adapter: "algorand",
      anchor_network: "mainnet",
      anchor_status: "simulated",
      transaction_ref,
      block_reference,
      anchored_metadata: {
        adapter_mode: "simulation",
        privacy: "No PHI is written on-chain. Only hashes and proof metadata are anchored.",
        ...(proof.anchored_metadata ?? {}),
      },
      anchored_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

async function logAuditEvent(
  adminClient: ReturnType<typeof createClient>,
  event: {
    patient_id: string;
    provider_id?: string | null;
    facility_id?: string | null;
    actor_user_id: string;
    actor_role: string;
    action: "create" | "update" | "read" | "verify" | "share" | "revoke" | "anchor" | "break_glass";
    action_reason: string;
    record_hash: string;
    resource_id?: string | null;
    workflow_state?: string | null;
    fhir_resource_type?: string | null;
    fhir_resource_id?: string | null;
    consent_id?: string | null;
    anchor_proof_id?: string | null;
    event_payload?: Record<string, unknown>;
    access_context?: string;
    break_glass_reason?: string | null;
  },
) {
  const { error } = await adminClient.from("ehr_audit_events").insert({
    resource_id: event.resource_id ?? null,
    patient_id: event.patient_id,
    provider_id: event.provider_id ?? null,
    facility_id: event.facility_id ?? null,
    actor_user_id: event.actor_user_id,
    actor_role: event.actor_role,
    action: event.action,
    action_reason: event.action_reason,
    access_scope: event.fhir_resource_type ? [event.fhir_resource_type] : [],
    access_context: event.access_context ?? "standard",
    break_glass_reason: event.break_glass_reason ?? null,
    workflow_state: event.workflow_state ?? null,
    source_system: "epic-compatible",
    fhir_resource_type: event.fhir_resource_type ?? null,
    fhir_resource_id: event.fhir_resource_id ?? null,
    record_hash: event.record_hash,
    event_payload: event.event_payload ?? {},
    consent_id: event.consent_id ?? null,
    anchor_proof_id: event.anchor_proof_id ?? null,
  });
  if (error) throw error;
}

async function ensurePatientOwner(context: Awaited<ReturnType<typeof getAuthedContext>>, patientId: string) {
  if (context.patient?.id !== patientId) throw new Error("Only the patient consent owner can perform this action");
}

async function ensureProviderAccess(
  adminClient: ReturnType<typeof createClient>,
  providerUserId: string,
  patientId: string,
  resourceType?: string | null,
  facilityId?: string | null,
) {
  const { data: appointmentAllowed, error: appointmentError } = await adminClient.rpc("provider_has_appointment_with_patient", {
    _provider_user_id: providerUserId,
    _patient_id: patientId,
  });
  if (appointmentError) throw appointmentError;
  if (!appointmentAllowed) throw new Error("Provider has no care relationship with this patient");

  const { data: consentAllowed, error: consentError } = await adminClient.rpc("has_active_ehr_consent", {
    _patient_id: patientId,
    _provider_user_id: providerUserId,
    _resource_type: resourceType ?? null,
    _facility_id: facilityId ?? null,
  });
  if (consentError) throw consentError;
  if (!consentAllowed) throw new Error("Active patient consent is required before record access");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const context = await getAuthedContext(req);
    const body = req.method === "GET" ? {} : await req.json().catch(() => ({}));
    const url = new URL(req.url);
    const action = body.action || url.searchParams.get("action") || "dashboard";

    if (action === "dashboard") {
      const parsed = DashboardSchema.safeParse({
        patient_id: body.patient_id ?? url.searchParams.get("patient_id"),
        facility_id: body.facility_id ?? url.searchParams.get("facility_id"),
      });
      if (!parsed.success) return json({ ok: false, error: parsed.error.flatten().fieldErrors }, 400);
      const payload = parsed.data;

      if (context.provider) {
        const { data: appointmentAllowed, error: appointmentError } = await context.adminClient.rpc("provider_has_appointment_with_patient", {
          _provider_user_id: context.user.id,
          _patient_id: payload.patient_id,
        });
        if (appointmentError) throw appointmentError;
        if (!appointmentAllowed) throw new Error("Provider has no relationship with this patient");
      } else if (context.patient?.id !== payload.patient_id) {
        throw new Error("Unauthorized patient context");
      }

      const [patient, resources, consents, auditEvents, facilities, affiliations, credentialProofs] = await Promise.all([
        context.adminClient.from("patients").select("id, full_name, phone_number").eq("id", payload.patient_id).maybeSingle(),
        context.adminClient.from("ehr_resources").select("*").eq("patient_id", payload.patient_id).order("updated_at", { ascending: false }),
        context.adminClient.from("ehr_consents").select("*").eq("patient_id", payload.patient_id).order("created_at", { ascending: false }),
        context.adminClient.from("ehr_audit_events").select("*").eq("patient_id", payload.patient_id).order("created_at", { ascending: false }).limit(100),
        context.adminClient.from("healthcare_facilities").select("*").eq("status", "active").order("facility_name"),
        context.provider
          ? context.adminClient.from("provider_facility_affiliations").select("*").eq("provider_user_id", context.user.id).eq("trust_status", "active")
          : Promise.resolve({ data: [], error: null }),
        context.provider
          ? context.adminClient.from("provider_credential_proofs").select("*").eq("provider_id", context.provider.id).order("created_at", { ascending: false })
          : Promise.resolve({ data: [], error: null }),
      ]);

      const proofIds = new Set<string>();
      (resources.data ?? []).forEach((item: any) => item.latest_anchor_proof_id && proofIds.add(item.latest_anchor_proof_id));
      (consents.data ?? []).forEach((item: any) => item.latest_anchor_proof_id && proofIds.add(item.latest_anchor_proof_id));
      (auditEvents.data ?? []).forEach((item: any) => item.anchor_proof_id && proofIds.add(item.anchor_proof_id));
      (credentialProofs.data ?? []).forEach((item: any) => item.latest_anchor_proof_id && proofIds.add(item.latest_anchor_proof_id));

      const proofs = proofIds.size
        ? await context.adminClient.from("trust_anchor_proofs").select("*").in("id", Array.from(proofIds))
        : { data: [], error: null };

      let canAccessRecords = Boolean(context.patient?.id === payload.patient_id);
      let requiresBreakGlass = false;
      if (context.provider) {
        const { data: consentAllowed } = await context.adminClient.rpc("has_active_ehr_consent", {
          _patient_id: payload.patient_id,
          _provider_user_id: context.user.id,
          _resource_type: null,
          _facility_id: payload.facility_id ?? null,
        });
        canAccessRecords = Boolean(consentAllowed);
        requiresBreakGlass = !canAccessRecords;
      }

      return json({
        ok: true,
        patient: patient.data,
        resources: resources.data ?? [],
        consents: consents.data ?? [],
        auditEvents: auditEvents.data ?? [],
        proofs: proofs.data ?? [],
        providerCredentialProofs: credentialProofs.data ?? [],
        facilities: facilities.data ?? [],
        affiliations: affiliations.data ?? [],
        accessPolicy: {
          canAccessRecords,
          accessContext: requiresBreakGlass ? "break_glass" : "standard",
          requiresBreakGlass,
        },
      });
    }

    if (action === "write-event") {
      const parsed = WriteEventSchema.safeParse(body);
      if (!parsed.success) return json({ ok: false, error: parsed.error.flatten().fieldErrors }, 400);
      const payload = parsed.data;

      if (context.provider) {
        await ensureProviderAccess(context.adminClient, context.user.id, payload.patient_id, payload.fhir_resource_type, payload.facility_id ?? null);
      } else {
        await ensurePatientOwner(context, payload.patient_id);
      }

      const recordHash = await hashJson(payload.clinical_payload);
      const proof = await createAnchorProof(context.adminClient, {
        entity_type: "ehr_resource",
        proof_kind: "record_hash",
        hash_value: recordHash,
        anchored_metadata: {
          fhir_resource_type: payload.fhir_resource_type,
          interoperability_format: "HL7 FHIR R4",
          oauth_profile: "SMART on FHIR",
          facility_id: payload.facility_id ?? null,
        },
      });

      const resourceId = crypto.randomUUID();
      const fhirId = `${payload.fhir_resource_type.toLowerCase()}-${Date.now()}`;
      const { data, error } = await context.adminClient.from("ehr_resources").insert({
        id: resourceId,
        patient_id: payload.patient_id,
        provider_id: payload.provider_id ?? context.provider?.id ?? null,
        facility_id: payload.facility_id ?? null,
        source_system: "epic-compatible",
        interoperability_format: "HL7 FHIR R4",
        fhir_resource_type: payload.fhir_resource_type,
        fhir_resource_id: fhirId,
        external_identifier: payload.external_identifier ?? null,
        identifier_system: payload.identifier_system ?? null,
        identifier_value: payload.identifier_value ?? null,
        title: payload.title,
        workflow_state: payload.workflow_state,
        clinical_payload: payload.clinical_payload,
        source_metadata: {
          launch_context: "SMART on FHIR",
          note: "Clinical payload is stored off-chain only.",
        },
        portability_metadata: {
          portable: true,
          epic_compatible: true,
          oauth_profile: "SMART on FHIR",
        },
        record_hash: recordHash,
        latest_anchor_proof_id: proof.id,
        last_actor_user_id: context.user.id,
        last_action_reason: payload.action_reason,
      }).select().single();
      if (error) throw error;

      await logAuditEvent(context.adminClient, {
        patient_id: payload.patient_id,
        provider_id: payload.provider_id ?? context.provider?.id ?? null,
        facility_id: payload.facility_id ?? null,
        actor_user_id: context.user.id,
        actor_role: context.provider ? "provider" : "patient",
        action: "create",
        action_reason: payload.action_reason,
        record_hash: recordHash,
        resource_id: resourceId,
        workflow_state: payload.workflow_state,
        fhir_resource_type: payload.fhir_resource_type,
        fhir_resource_id: fhirId,
        anchor_proof_id: proof.id,
        event_payload: {
          off_chain_only: true,
          anchored_fields: ["record_hash"],
          facility_id: payload.facility_id ?? null,
        },
      });

      return json({ ok: true, resource: data, anchor_proof: proof });
    }

    if (action === "update-event") {
      const parsed = UpdateEventSchema.safeParse(body);
      if (!parsed.success) return json({ ok: false, error: parsed.error.flatten().fieldErrors }, 400);
      const payload = parsed.data;

      const { data: existing, error: existingError } = await context.adminClient.from("ehr_resources").select("*").eq("id", payload.resource_id).single();
      if (existingError || !existing) return json({ ok: false, error: "Resource not found" }, 404);

      if (context.provider) {
        await ensureProviderAccess(context.adminClient, context.user.id, payload.patient_id, payload.fhir_resource_type, payload.facility_id ?? null);
      } else {
        await ensurePatientOwner(context, payload.patient_id);
      }

      const recordHash = await hashJson(payload.clinical_payload);
      const proof = await createAnchorProof(context.adminClient, {
        entity_type: "ehr_resource",
        entity_id: payload.resource_id,
        proof_kind: "record_hash",
        hash_value: recordHash,
        anchored_metadata: {
          previous_hash: existing.record_hash,
          fhir_resource_type: payload.fhir_resource_type,
          facility_id: payload.facility_id ?? existing.facility_id ?? null,
        },
      });

      const { data, error } = await context.adminClient.from("ehr_resources").update({
        provider_id: payload.provider_id ?? context.provider?.id ?? existing.provider_id,
        facility_id: payload.facility_id ?? existing.facility_id,
        fhir_resource_type: payload.fhir_resource_type,
        external_identifier: payload.external_identifier ?? null,
        identifier_system: payload.identifier_system ?? null,
        identifier_value: payload.identifier_value ?? null,
        title: payload.title,
        workflow_state: payload.workflow_state,
        clinical_payload: payload.clinical_payload,
        source_metadata: {
          ...(existing.source_metadata ?? {}),
          launch_context: "SMART on FHIR",
        },
        portability_metadata: {
          ...(existing.portability_metadata ?? {}),
          portable: true,
          epic_compatible: true,
        },
        record_hash: recordHash,
        latest_anchor_proof_id: proof.id,
        version_number: (existing.version_number ?? 1) + 1,
        last_actor_user_id: context.user.id,
        last_action_reason: payload.action_reason,
      }).eq("id", payload.resource_id).select().single();
      if (error) throw error;

      await logAuditEvent(context.adminClient, {
        patient_id: payload.patient_id,
        provider_id: data.provider_id,
        facility_id: data.facility_id,
        actor_user_id: context.user.id,
        actor_role: context.provider ? "provider" : "patient",
        action: "update",
        action_reason: payload.action_reason,
        record_hash: recordHash,
        resource_id: payload.resource_id,
        workflow_state: payload.workflow_state,
        fhir_resource_type: payload.fhir_resource_type,
        fhir_resource_id: data.fhir_resource_id,
        anchor_proof_id: proof.id,
        event_payload: { previous_version: existing.version_number ?? 1, next_version: data.version_number },
      });

      return json({ ok: true, resource: data, anchor_proof: proof });
    }

    if (action === "grant-consent") {
      const parsed = ConsentSchema.safeParse(body);
      if (!parsed.success) return json({ ok: false, error: parsed.error.flatten().fieldErrors }, 400);
      const payload = parsed.data;
      await ensurePatientOwner(context, payload.patient_id);

      const receiptHash = await hashJson(payload);
      const proof = await createAnchorProof(context.adminClient, {
        entity_type: "ehr_consent",
        proof_kind: "consent_receipt",
        hash_value: receiptHash,
        anchored_metadata: {
          purpose_of_use: payload.purpose_of_use,
          resource_scopes: payload.resource_scopes,
          granted_to_facility_id: payload.granted_to_facility_id ?? null,
        },
      });

      const { data, error } = await context.adminClient.from("ehr_consents").insert({
        patient_id: payload.patient_id,
        granted_to_provider_id: payload.granted_to_provider_id ?? null,
        granted_to_facility_id: payload.granted_to_facility_id ?? null,
        purpose_of_use: payload.purpose_of_use,
        resource_scopes: payload.resource_scopes,
        consent_scope_metadata: payload.consent_scope_metadata ?? {},
        consent_payload: {
          standard: "FHIR Consent",
          oauth_profile: "SMART on FHIR",
          owner: "patient",
        },
        consent_receipt_hash: receiptHash,
        latest_anchor_proof_id: proof.id,
        valid_to: payload.valid_to ?? null,
      }).select().single();
      if (error) throw error;

      await logAuditEvent(context.adminClient, {
        patient_id: payload.patient_id,
        actor_user_id: context.user.id,
        actor_role: "patient",
        action: "share",
        action_reason: `Consent granted for ${payload.purpose_of_use}`,
        record_hash: receiptHash,
        consent_id: data.id,
        anchor_proof_id: proof.id,
        event_payload: {
          granted_to_provider_id: payload.granted_to_provider_id ?? null,
          granted_to_facility_id: payload.granted_to_facility_id ?? null,
        },
      });

      return json({ ok: true, consent: data, anchor_proof: proof });
    }

    if (action === "revoke-consent") {
      const parsed = RevokeConsentSchema.safeParse(body);
      if (!parsed.success) return json({ ok: false, error: parsed.error.flatten().fieldErrors }, 400);
      const payload = parsed.data;
      await ensurePatientOwner(context, payload.patient_id);

      const { data: consent, error: consentError } = await context.adminClient.from("ehr_consents").select("*").eq("id", payload.consent_id).single();
      if (consentError || !consent) return json({ ok: false, error: "Consent not found" }, 404);

      const revocationHash = await hashJson({ consent_id: consent.id, status: "revoked", reason: payload.reason, revoked_at: new Date().toISOString() });
      const proof = await createAnchorProof(context.adminClient, {
        entity_type: "ehr_consent",
        entity_id: consent.id,
        proof_kind: "access_log",
        hash_value: revocationHash,
        anchored_metadata: { event: "revocation", previous_status: consent.status },
      });

      const { data, error } = await context.adminClient.from("ehr_consents").update({
        status: "revoked",
        revoked_at: new Date().toISOString(),
        latest_anchor_proof_id: proof.id,
      }).eq("id", payload.consent_id).select().single();
      if (error) throw error;

      await logAuditEvent(context.adminClient, {
        patient_id: payload.patient_id,
        actor_user_id: context.user.id,
        actor_role: "patient",
        action: "revoke",
        action_reason: payload.reason,
        record_hash: revocationHash,
        consent_id: data.id,
        anchor_proof_id: proof.id,
        event_payload: { status: "revoked" },
      });

      return json({ ok: true, consent: data, anchor_proof: proof });
    }

    if (action === "anchor-credential") {
      const parsed = CredentialSchema.safeParse(body);
      if (!parsed.success) return json({ ok: false, error: parsed.error.flatten().fieldErrors }, 400);
      const payload = parsed.data;
      if (context.provider?.id !== payload.provider_id) throw new Error("Only the provider can anchor this credential");

      const proofHash = await hashJson(payload.credential_details);
      const proof = await createAnchorProof(context.adminClient, {
        entity_type: "provider_credential",
        entity_id: payload.provider_id,
        proof_kind: "provider_credential",
        hash_value: proofHash,
        anchored_metadata: { credential_type: payload.credential_type, issuer_name: payload.issuer_name },
      });

      const { data, error } = await context.adminClient.from("provider_credential_proofs").insert({
        provider_id: payload.provider_id,
        credential_type: payload.credential_type,
        issuer_name: payload.issuer_name,
        source_reference: payload.source_reference ?? null,
        credential_details: payload.credential_details,
        proof_hash: proofHash,
        verification_status: "approved",
        latest_anchor_proof_id: proof.id,
        verified_at: new Date().toISOString(),
      }).select().single();
      if (error) throw error;

      return json({ ok: true, credential_proof: data, anchor_proof: proof });
    }

    if (action === "log-access" || action === "break-glass-access") {
      const parsed = AccessSchema.safeParse(body);
      if (!parsed.success) return json({ ok: false, error: parsed.error.flatten().fieldErrors }, 400);
      const payload = parsed.data;
      const isBreakGlass = action === "break-glass-access";

      const { data: resource, error } = await context.adminClient.from("ehr_resources").select("*").eq("id", payload.resource_id).single();
      if (error || !resource) return json({ ok: false, error: "Resource not found" }, 404);
      if (!context.provider) throw new Error("Only providers can access patient records through this flow");

      if (!isBreakGlass) {
        await ensureProviderAccess(context.adminClient, context.user.id, payload.patient_id, resource.fhir_resource_type, payload.facility_id ?? resource.facility_id ?? null);
      } else {
        const { data: appointmentAllowed, error: appointmentError } = await context.adminClient.rpc("provider_has_appointment_with_patient", {
          _provider_user_id: context.user.id,
          _patient_id: payload.patient_id,
        });
        if (appointmentError) throw appointmentError;
        if (!appointmentAllowed) throw new Error("Break-glass requires an existing care relationship");
      }

      const proof = await createAnchorProof(context.adminClient, {
        entity_type: isBreakGlass ? "ehr_break_glass_event" : "ehr_access_event",
        entity_id: payload.resource_id,
        proof_kind: "access_log",
        hash_value: resource.record_hash,
        anchored_metadata: {
          reason: payload.action_reason,
          event: isBreakGlass ? "break_glass" : "read",
          facility_id: payload.facility_id ?? resource.facility_id ?? null,
        },
      });

      await logAuditEvent(context.adminClient, {
        patient_id: payload.patient_id,
        provider_id: resource.provider_id,
        facility_id: payload.facility_id ?? resource.facility_id ?? null,
        actor_user_id: context.user.id,
        actor_role: "provider",
        action: isBreakGlass ? "break_glass" : "read",
        action_reason: payload.action_reason,
        record_hash: resource.record_hash,
        resource_id: resource.id,
        workflow_state: resource.workflow_state,
        fhir_resource_type: resource.fhir_resource_type,
        fhir_resource_id: resource.fhir_resource_id,
        anchor_proof_id: proof.id,
        access_context: isBreakGlass ? "break_glass" : "standard",
        break_glass_reason: isBreakGlass ? payload.break_glass_reason ?? payload.action_reason : null,
      });

      return json({ ok: true, anchor_proof: proof });
    }

    if (action === "verify") {
      const parsed = VerifySchema.safeParse(body);
      if (!parsed.success) return json({ ok: false, error: parsed.error.flatten().fieldErrors }, 400);
      const payload = parsed.data;
      const { data: resource, error } = await context.adminClient.from("ehr_resources").select("*").eq("id", payload.resource_id).single();
      if (error || !resource) return json({ ok: false, error: "Resource not found" }, 404);

      if (context.provider) {
        await ensureProviderAccess(context.adminClient, context.user.id, payload.patient_id, resource.fhir_resource_type, resource.facility_id ?? null);
      } else {
        await ensurePatientOwner(context, payload.patient_id);
      }

      const computedHash = await hashJson(resource.clinical_payload);
      const { data: proof } = resource.latest_anchor_proof_id
        ? await context.adminClient.from("trust_anchor_proofs").select("*").eq("id", resource.latest_anchor_proof_id).maybeSingle()
        : { data: null };
      const match = computedHash === resource.record_hash && (!proof || proof.hash_value === computedHash);

      await logAuditEvent(context.adminClient, {
        patient_id: payload.patient_id,
        provider_id: resource.provider_id,
        facility_id: resource.facility_id,
        actor_user_id: context.user.id,
        actor_role: context.provider ? "provider" : "patient",
        action: "verify",
        action_reason: "Verified off-chain payload against anchored proof",
        record_hash: computedHash,
        resource_id: resource.id,
        workflow_state: resource.workflow_state,
        fhir_resource_type: resource.fhir_resource_type,
        fhir_resource_id: resource.fhir_resource_id,
        anchor_proof_id: proof?.id ?? null,
        event_payload: { match },
      });

      return json({ ok: true, match, computed_hash: computedHash, anchored_hash: proof?.hash_value ?? resource.record_hash, proof });
    }

    return json({ ok: false, error: "Unsupported action" }, 400);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return json({ ok: false, error: message }, message === "Unauthorized" ? 401 : 500);
  }
});
