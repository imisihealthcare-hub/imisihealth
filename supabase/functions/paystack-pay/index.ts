// Paystack integration: initialize transaction, verify, and webhook handler.
// Test mode by default (uses PAYSTACK_SECRET_KEY).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-paystack-signature",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const PAYSTACK_SECRET = Deno.env.get("PAYSTACK_SECRET_KEY") ?? "";

function jsonRes(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}

async function callFulfill(reference: string) {
  await fetch(`${SUPABASE_URL}/functions/v1/fulfill-payment`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${SERVICE_KEY}` },
    body: JSON.stringify({ reference }),
  }).catch((e) => console.error("fulfill call failed", e));
}

async function verifySignature(req: Request, raw: string): Promise<boolean> {
  const sig = req.headers.get("x-paystack-signature");
  if (!sig || !PAYSTACK_SECRET) return false;
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(PAYSTACK_SECRET),
    { name: "HMAC", hash: "SHA-512" }, false, ["sign"],
  );
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(raw));
  const hex = Array.from(new Uint8Array(mac)).map((b) => b.toString(16).padStart(2, "0")).join("");
  return hex === sig;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const url = new URL(req.url);
  const action = url.searchParams.get("action") ?? "";
  const admin = createClient(SUPABASE_URL, SERVICE_KEY);

  try {
    // ---- Webhook (Paystack -> us) ----
    if (action === "webhook") {
      const raw = await req.text();
      const valid = await verifySignature(req, raw);
      if (!valid) return jsonRes({ error: "invalid signature" }, 401);
      const evt = JSON.parse(raw);
      if (evt.event === "charge.success" && evt.data?.reference) {
        await callFulfill(evt.data.reference);
      }
      return jsonRes({ received: true });
    }

    if (!PAYSTACK_SECRET) {
      return jsonRes({ error: "Paystack not configured. Add PAYSTACK_SECRET_KEY in project secrets." }, 503);
    }

    // ---- Initialize ----
    if (action === "initialize") {
      const body = await req.json();
      const { email, amount, purpose, related_entity_id, provider_id, metadata, callback_url } = body;
      if (!email || !amount || !purpose) return jsonRes({ error: "email, amount, purpose required" }, 400);

      const reference = `IMS-${String(purpose).toUpperCase().slice(0, 6)}-${crypto.randomUUID().split("-")[0]}${Date.now().toString(36)}`;

      // Get auth user (optional)
      const authHeader = req.headers.get("Authorization");
      let userId: string | null = null;
      if (authHeader) {
        const userClient = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_ANON_KEY")!, {
          global: { headers: { Authorization: authHeader } },
        });
        const { data: u } = await userClient.auth.getUser();
        userId = u.user?.id ?? null;
      }

      // Insert payment row first
      await admin.from("payments").insert({
        user_id: userId,
        reference,
        purpose,
        amount,
        method: "card",
        provider: "paystack",
        status: "pending",
        related_entity_type: purpose,
        related_entity_id: related_entity_id ?? null,
        provider_id: provider_id ?? null,
        metadata: metadata ?? {},
      });

      const psRes = await fetch("https://api.paystack.co/transaction/initialize", {
        method: "POST",
        headers: { Authorization: `Bearer ${PAYSTACK_SECRET}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          amount: Math.round(Number(amount) * 100), // kobo
          reference,
          callback_url,
          metadata: { ...(metadata ?? {}), purpose, related_entity_id, provider_id },
        }),
      });
      const psData = await psRes.json();
      if (!psData.status) return jsonRes({ error: psData.message ?? "Paystack init failed" }, 502);
      return jsonRes({ reference, authorization_url: psData.data.authorization_url, access_code: psData.data.access_code });
    }

    // ---- Verify ----
    if (action === "verify") {
      const { reference } = await req.json();
      if (!reference) return jsonRes({ error: "reference required" }, 400);
      const psRes = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
        headers: { Authorization: `Bearer ${PAYSTACK_SECRET}` },
      });
      const psData = await psRes.json();
      if (psData?.data?.status === "success") {
        await callFulfill(reference);
        return jsonRes({ status: "success", reference });
      }
      return jsonRes({ status: psData?.data?.status ?? "failed", reference });
    }

    return jsonRes({ error: "unknown action" }, 400);
  } catch (e) {
    return jsonRes({ error: (e as Error).message }, 500);
  }
});
