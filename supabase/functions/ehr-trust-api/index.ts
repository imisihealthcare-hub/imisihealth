import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { z } from "https://esm.sh/zod@3.23.8";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

const WriteEventSchema = z.object({
  patient_id: z.string().uuid(),
  provider_id: z.string().uuid().nullable().optional(),
  fhir_resource_type: z.string().min(1).max(80),
  title: z.string().min(1).max(120),
  workflow_state: z.string().min(1).max(120),
  external_identifier: z.string().max(120).nullable().optional(),
  action_reason: z.string().min(1).max(160),
  clinical_payload: z.record(z.any()),
});

const ConsentSchema = z.object({
  patient_id: z.string().uuid(),
  granted_to_provider_id: z.string().uuid(),
  purpose_of_use: z.string().min(1).max(160),
  resource_scopes: z.array(z.string().min(1).max(80)).min(1),
  valid_to: z.string().datetime().nullable().optional(),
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
  action_reason: z.string().min(1).max(160),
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

  return { adminClient, user: userResult.user };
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
    actor_user_id: string;
    actor_role: string;
    action: "create" | "update" | "read" | "verify" | "share" | "revoke" | "anchor";
    action_reason: string;
    record_hash: string;
    resource_id?: string | null;
    workflow_state?: string | null;
    fhir_resource_type?: string | null;
    fhir_resource_id?: string | null;
    consent_id?: string | null;
    anchor_proof_id?: string | null;
    event_payload?: Record<string, unknown>;
  },
) {
  const { error } = await adminClient.from("ehr_audit_events").insert({
    resource_id: event.resource_id ?? null,
    patient_id: event.patient_id,
    provider_id: event.provider_id ?? null,
    actor_user_id: event.actor_user_id,
    actor_role: event.actor_role,
    action: event.action,
    action_reason: event.action_reason,
    access_scope: event.fhir_resource_type ? [event.fhir_resource_type] : [],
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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const { adminClient, user } = await getAuthedContext(req);
    const url = new URL(req.url);
    const action = url.searchParams.get("action") || "dashboard";

    if (req.method === "GET" && action === "dashboard") {
      const patientId = url.searchParams.get("patient_id");
      if (!patientId) return json({ ok: false, error: "patient_id is required" }, 400);

      const [patient, resources, consents, auditEvents] = await Promise.all([
        adminClient.from("patients").select("id, full_name, phone_number").eq("id", patientId).maybeSingle(),
        adminClient.from("ehr_resources").select("*").eq("patient_id", patientId).order("updated_at", { ascending: false }),
        adminClient.from("ehr_consents").select("*").eq("patient_id", patientId).order("created_at", { ascending: false }),
        adminClient.from("ehr_audit_events").select("*").eq("patient_id", patientId).order("created_at", { ascending: false }).limit(100),
      ]);

      return json({
        ok: true,
        patient: patient.data,
        resources: resources.data ?? [],
        consents: consents.data ?? [],
        audit_events: auditEvents.data ?? [],
      });
    }

    const body = await req.json();

    if (req.method === "POST" && action === "write-event") {
      const parsed = WriteEventSchema.safeParse(body);
      if (!parsed.success) return json({ ok: false, error: parsed.error.flatten().fieldErrors }, 400);
      const payload = parsed.data;

      const recordHash = await hashJson(payload.clinical_payload);
      const proof = await createAnchorProof(adminClient, {
        entity_type: "ehr_resource",
        proof_kind: "record_hash",
        hash_value: recordHash,
        anchored_metadata: {
          fhir_resource_type: payload.fhir_resource_type,
          interoperability_format: "HL7 FHIR R4",
          oauth_profile: "SMART on FHIR",
        },
      });

      const resourceId = crypto.randomUUID();
      const fhirId = `${payload.fhir_resource_type.toLowerCase()}-${Date.now()}`;
      const { data, error } = await adminClient.from("ehr_resources").insert({
        id: resourceId,
        patient_id: payload.patient_id,
        provider_id: payload.provider_id ?? null,
        source_system: "epic-compatible",
        interoperability_format: "HL7 FHIR R4",
        fhir_resource_type: payload.fhir_resource_type,
        fhir_resource_id: fhirId,
        external_identifier: payload.external_identifier ?? null,
        title: payload.title,
        workflow_state: payload.workflow_state,
        clinical_payload: payload.clinical_payload,
        source_metadata: {
          launch_context: "SMART on FHIR",
          note: "Clinical payload is stored off-chain only.",
        },
        record_hash: recordHash,
        latest_anchor_proof_id: proof.id,
        last_actor_user_id: user.id,
        last_action_reason: payload.action_reason,
      }).select().single();
      if (error) throw error;

      await logAuditEvent(adminClient, {
        patient_id: payload.patient_id,
        provider_id: payload.provider_id ?? null,
        actor_user_id: user.id,
        actor_role: payload.provider_id ? "provider" : "patient",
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
        },
      });

      return json({ ok: true, resource: data, anchor_proof: proof });
    }

    if (req.method === "POST" && action === "grant-consent") {
      const parsed = ConsentSchema.safeParse(body);
      if (!parsed.success) return json({ ok: false, error: parsed.error.flatten().fieldErrors }, 400);
      const payload = parsed.data;
      const receiptHash = await hashJson(payload);
      const proof = await createAnchorProof(adminClient, {
        entity_type: "ehr_consent",
        proof_kind: "consent_receipt",
        hash_value: receiptHash,
        anchored_metadata: { purpose_of_use: payload.purpose_of_use, resource_scopes: payload.resource_scopes },
      });

      const { data, error } = await adminClient.from("ehr_consents").insert({
        patient_id: payload.patient_id,
        granted_to_provider_id: payload.granted_to_provider_id,
        purpose_of_use: payload.purpose_of_use,
        resource_scopes: payload.resource_scopes,
        consent_payload: {
          standard: "FHIR Consent",
          oauth_profile: "SMART on FHIR",
        },
        consent_receipt_hash: receiptHash,
        latest_anchor_proof_id: proof.id,
        valid_to: payload.valid_to ?? null,
      }).select().single();
      if (error) throw error;

      await logAuditEvent(adminClient, {
        patient_id: payload.patient_id,
        actor_user_id: user.id,
        actor_role: "patient",
        action: "share",
        action_reason: `Consent granted for ${payload.purpose_of_use}`,
        record_hash: receiptHash,
        consent_id: data.id,
        anchor_proof_id: proof.id,
        event_payload: { granted_to_provider_id: payload.granted_to_provider_id },
      });

      return json({ ok: true, consent: data, anchor_proof: proof });
    }

    if (req.method === "POST" && action === "anchor-credential") {
      const parsed = CredentialSchema.safeParse(body);
      if (!parsed.success) return json({ ok: false, error: parsed.error.flatten().fieldErrors }, 400);
      const payload = parsed.data;
      const proofHash = await hashJson(payload.credential_details);
      const proof = await createAnchorProof(adminClient, {
        entity_type: "provider_credential",
        entity_id: payload.provider_id,
        proof_kind: "provider_credential",
        hash_value: proofHash,
        anchored_metadata: { credential_type: payload.credential_type, issuer_name: payload.issuer_name },
      });

      const { data, error } = await adminClient.from("provider_credential_proofs").insert({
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

    if (req.method === "POST" && action === "log-access") {
      const parsed = AccessSchema.safeParse(body);
      if (!parsed.success) return json({ ok: false, error: parsed.error.flatten().fieldErrors }, 400);
      const payload = parsed.data;
      const { data: resource, error } = await adminClient.from("ehr_resources").select("*").eq("id", payload.resource_id).single();
      if (error || !resource) return json({ ok: false, error: "Resource not found" }, 404);

      const proof = await createAnchorProof(adminClient, {
        entity_type: "ehr_access_event",
        entity_id: payload.resource_id,
        proof_kind: "access_log",
        hash_value: resource.record_hash,
        anchored_metadata: { reason: payload.action_reason, event: "read" },
      });

      await logAuditEvent(adminClient, {
        patient_id: payload.patient_id,
        provider_id: resource.provider_id,
        actor_user_id: user.id,
        actor_role: "provider",
        action: "read",
        action_reason: payload.action_reason,
        record_hash: resource.record_hash,
        resource_id: resource.id,
        workflow_state: resource.workflow_state,
        fhir_resource_type: resource.fhir_resource_type,
        fhir_resource_id: resource.fhir_resource_id,
        anchor_proof_id: proof.id,
      });

      return json({ ok: true, anchor_proof: proof });
    }

    if (req.method === "POST" && action === "verify") {
      const parsed = VerifySchema.safeParse(body);
      if (!parsed.success) return json({ ok: false, error: parsed.error.flatten().fieldErrors }, 400);
      const payload = parsed.data;
      const { data: resource, error } = await adminClient.from("ehr_resources").select("*").eq("id", payload.resource_id).single();
      if (error || !resource) return json({ ok: false, error: "Resource not found" }, 404);

      const computedHash = await hashJson(resource.clinical_payload);
      const { data: proof } = resource.latest_anchor_proof_id
        ? await adminClient.from("trust_anchor_proofs").select("*").eq("id", resource.latest_anchor_proof_id).maybeSingle()
        : { data: null };
      const match = computedHash === resource.record_hash && (!proof || proof.hash_value === computedHash);

      await logAuditEvent(adminClient, {
        patient_id: payload.patient_id,
        provider_id: resource.provider_id,
        actor_user_id: user.id,
        actor_role: resource.provider_id ? "provider" : "patient",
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