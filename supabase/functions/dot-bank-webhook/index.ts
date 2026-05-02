// DOT MFB webhook: receives credit notifications for the company account 1006790022.
// Matches by reference embedded in narration (e.g. "IMS-APPOIN-xxxx") and triggers fulfillment.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-dot-signature",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const DOT_WEBHOOK_SECRET = Deno.env.get("DOT_WEBHOOK_SECRET") ?? "";
const COMPANY_ACCOUNT = "1006790022";

function jsonRes(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}

function extractReference(narration: string): string | null {
  const m = narration.match(/IMS-[A-Z0-9]+-[A-Za-z0-9]+/);
  return m ? m[0] : null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonRes({ error: "POST only" }, 405);

  try {
    // Optional shared-secret check
    if (DOT_WEBHOOK_SECRET) {
      const sig = req.headers.get("x-dot-signature");
      if (sig !== DOT_WEBHOOK_SECRET) return jsonRes({ error: "invalid signature" }, 401);
    }

    const body = await req.json();
    // Accept both flat and nested formats. Required: account_number, amount, narration, type=credit
    const accountNo = body.account_number ?? body.accountNumber ?? body.creditAccountNumber;
    const narration = body.narration ?? body.description ?? body.remark ?? "";
    const amount = Number(body.amount ?? body.creditAmount ?? 0);
    const type = (body.type ?? body.transactionType ?? "credit").toString().toLowerCase();

    if (accountNo !== COMPANY_ACCOUNT) return jsonRes({ ignored: "wrong account" });
    if (type !== "credit" && type !== "c") return jsonRes({ ignored: "not a credit" });

    const reference = extractReference(narration);
    if (!reference) return jsonRes({ ignored: "no reference in narration" });

    const admin = createClient(SUPABASE_URL, SERVICE_KEY);
    const { data: payment } = await admin.from("payments").select("*").eq("reference", reference).maybeSingle();
    if (!payment) return jsonRes({ ignored: "reference not found", reference });

    // Sanity: amount within 1% tolerance
    if (Math.abs(amount - Number(payment.amount)) > Number(payment.amount) * 0.01 && amount < Number(payment.amount)) {
      await admin.from("payments").update({
        metadata: { ...(payment.metadata ?? {}), bank_amount_mismatch: true, received_amount: amount },
      }).eq("id", payment.id);
      return jsonRes({ status: "amount_mismatch", reference });
    }

    // Update method to bank, then fulfill
    await admin.from("payments").update({ method: "bank", provider: "dot_bank" }).eq("id", payment.id);
    await fetch(`${SUPABASE_URL}/functions/v1/fulfill-payment`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${SERVICE_KEY}` },
      body: JSON.stringify({ reference, note: "DOT bank webhook auto-confirmed" }),
    });
    return jsonRes({ status: "fulfilled", reference });
  } catch (e) {
    return jsonRes({ error: (e as Error).message }, 500);
  }
});
