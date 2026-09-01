// Fulfillment dispatcher: called by paystack-pay (verify/webhook), dot-bank-webhook,
// and wallet success flows. Marks payment paid, settles provider, activates plans, etc.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

export async function fulfillPayment(reference: string, providerNote?: string) {
  const admin = createClient(SUPABASE_URL, SERVICE_KEY);

  const { data: payment, error } = await admin
    .from("payments")
    .select("*")
    .eq("reference", reference)
    .maybeSingle();

  if (error || !payment) return { ok: false, error: "Payment not found" };
  if (payment.status === "paid") return { ok: true, alreadyPaid: true };

  // Load platform fee
  const { data: settings } = await admin.from("platform_settings").select("platform_fee_percent").maybeSingle();
  const feePercent = Number(settings?.platform_fee_percent ?? 10);

  // Mark paid
  await admin
    .from("payments")
    .update({ status: "paid", paid_at: new Date().toISOString(), metadata: { ...(payment.metadata ?? {}), fulfillment_note: providerNote ?? null } })
    .eq("id", payment.id);

  // Branch by purpose
  switch (payment.purpose) {
    case "appointment":
    case "marketplace_service": {
      if (payment.related_entity_id) {
        await admin.from("appointments").update({ status: "confirmed", payment_id: payment.id }).eq("id", payment.related_entity_id);
      }
      // Provider payout (when paid via card or bank). Wallet payments settle directly via dot-wallet.
      if (payment.provider_id && (payment.method === "card" || payment.method === "bank")) {
        const gross = Number(payment.amount);
        const fee = +(gross * feePercent / 100).toFixed(2);
        const net = +(gross - fee).toFixed(2);
        await admin.from("provider_payouts").insert({
          provider_id: payment.provider_id,
          payment_id: payment.id,
          gross_amount: gross,
          platform_fee: fee,
          net_amount: net,
          status: "queued",
        });
      }
      break;
    }
    case "hmo_enrollment": {
      if (payment.related_entity_id) {
        await admin
          .from("dot_hmo_enrollments")
          .update({ payment_status: "paid", paid_at: new Date().toISOString() })
          .eq("id", payment.related_entity_id);
      }
      break;
    }
    case "confam_plan": {
      // Activate the Confam Health enrollment and set the cover window.
      if (payment.related_entity_id) {
        const { data: enrollment } = await admin
          .from("confam_enrollments")
          .select("id, billing_cycle, activated_at")
          .eq("id", payment.related_entity_id)
          .maybeSingle();

        const months: Record<string, number> = { monthly: 1, quarterly: 3, bi_annual: 6, annual: 12 };
        const cycle = enrollment?.billing_cycle ?? String(payment.metadata?.plan_type ?? "monthly");
        const start = new Date();
        const end = new Date(start);
        end.setMonth(end.getMonth() + (months[cycle] ?? 1));

        await admin
          .from("confam_enrollments")
          .update({
            status: "active",
            payment_reference: payment.reference,
            activated_at: enrollment?.activated_at ?? start.toISOString(),
            expires_at: end.toISOString(),
          })
          .eq("id", payment.related_entity_id);
      }
      break;
    }

    case "wallet_topup": {
      // Wallet provider already credits balance via its own webhook; nothing else here.
      break;
    }
  }

  return { ok: true, payment_id: payment.id };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const { reference, note } = await req.json();
    if (!reference) {
      return new Response(JSON.stringify({ error: "reference required" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const result = await fulfillPayment(reference, note);
    return new Response(JSON.stringify(result), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
