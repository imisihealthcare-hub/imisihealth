import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const FLW_BASE = "https://api.flutterwave.com/v3";

function getFlwSecret(): string {
  const key = Deno.env.get("FLUTTERWAVE_SECRET_KEY");
  if (!key) throw new Error("Flutterwave secret key not configured");
  return key;
}

function getSupabaseAdmin() {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );
}

function getSupabaseClient(authHeader: string) {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } } }
  );
}

async function getUserFromRequest(req: Request) {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) throw new Error("Missing authorization header");
  const supabase = getSupabaseClient(authHeader);
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new Error("Unauthorized");
  return user;
}

const PLAN_MAP: Record<string, { amount: number; label: string; interval?: string }> = {
  monthly: { amount: 2400, label: "Confam Health Monthly", interval: "monthly" },
  quarterly: { amount: 6700, label: "Confam Health Quarterly", interval: "quarterly" },
  biannual: { amount: 13250, label: "Confam Health Biannual" },
  annual: { amount: 26400, label: "Confam Health Annual" },
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const action = url.searchParams.get("action");

    switch (action) {
      case "initialize":
        return await handleInitialize(req);
      case "webhook":
        return await handleWebhook(req);
      case "verify":
        return await handleVerify(req);
      default:
        return json({ error: "Invalid action" }, 400);
    }
  } catch (error: unknown) {
    console.error("Flutterwave error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return json({ error: message }, 500);
  }
});

async function handleInitialize(req: Request) {
  const user = await getUserFromRequest(req);
  const body = await req.json();
  const { planId, paymentType } = body;

  const plan = PLAN_MAP[planId];
  if (!plan) return json({ error: "Invalid plan" }, 400);

  const txRef = `confam-${planId}-${user.id.substring(0, 8)}-${Date.now()}`;
  const redirectUrl = `${Deno.env.get("SUPABASE_URL")}/functions/v1/flutterwave-pay?action=verify&tx_ref=${txRef}`;

  const payload: Record<string, unknown> = {
    tx_ref: txRef,
    amount: plan.amount,
    currency: "NGN",
    redirect_url: redirectUrl,
    customer: {
      email: user.email,
      name: user.user_metadata?.full_name || user.email,
    },
    customizations: {
      title: plan.label,
      description: `${plan.label} subscription`,
      logo: "https://imisihealth.lovable.app/favicon.jpg",
    },
    meta: {
      user_id: user.id,
      plan_id: planId,
      plan_label: plan.label,
    },
  };

  // For card vs crypto
  if (paymentType === "crypto") {
    payload.payment_options = "crypto";
  } else {
    payload.payment_options = "card";
  }

  // Create a payment plan for recurring (monthly/quarterly)
  if (plan.interval) {
    // Create or reuse a Flutterwave payment plan for auto-debit
    const planRes = await flwFetch("/payment-plans", {
      method: "POST",
      body: JSON.stringify({
        amount: plan.amount,
        name: plan.label,
        interval: plan.interval,
        currency: "NGN",
      }),
    });
    if (planRes.status === "success" && planRes.data?.id) {
      payload.payment_plan = planRes.data.id;
    }
  }

  const result = await flwFetch("/payments", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  if (result.status !== "success") {
    throw new Error(result.message || "Failed to initialize payment");
  }

  // Store pending transaction reference
  const supabaseAdmin = getSupabaseAdmin();
  const { data: wallet } = await supabaseAdmin
    .from("wallets")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (wallet) {
    await supabaseAdmin.from("wallet_transactions").insert({
      wallet_id: wallet.id,
      type: "insurance_payment",
      amount: -plan.amount,
      balance_after: 0,
      description: `${plan.label} (pending)`,
      reference: txRef,
      status: "pending",
      metadata: { planId, paymentType, flw_link: result.data?.link },
    });
  }

  return json({ paymentLink: result.data?.link, txRef });
}

async function handleVerify(req: Request) {
  const url = new URL(req.url);
  const txRef = url.searchParams.get("tx_ref");
  const transactionId = url.searchParams.get("transaction_id");
  const status = url.searchParams.get("status");

  // Redirect user back to the Confam Health page
  const appUrl = "https://imisihealth.lovable.app/confam-health";

  if (status !== "successful" || !transactionId) {
    return Response.redirect(`${appUrl}?payment=failed`, 302);
  }

  // Verify with Flutterwave
  const result = await flwFetch(`/transactions/${transactionId}/verify`);
  if (result.status !== "success" || result.data?.status !== "successful") {
    return Response.redirect(`${appUrl}?payment=failed`, 302);
  }

  const meta = result.data.meta;
  const userId = meta?.user_id;

  if (userId) {
    const supabaseAdmin = getSupabaseAdmin();

    // Update pending transaction to completed
    if (txRef) {
      await supabaseAdmin
        .from("wallet_transactions")
        .update({ status: "completed", dot_reference: String(transactionId) })
        .eq("reference", txRef);
    }
  }

  return Response.redirect(`${appUrl}?payment=success`, 302);
}

async function handleWebhook(req: Request) {
  // Verify webhook hash
  const secretHash = Deno.env.get("FLUTTERWAVE_WEBHOOK_HASH");
  const signature = req.headers.get("verif-hash");
  if (secretHash && signature !== secretHash) {
    return json({ error: "Invalid signature" }, 401);
  }

  const body = await req.json();
  console.log("Flutterwave webhook:", JSON.stringify(body));

  if (body.event === "charge.completed" && body.data?.status === "successful") {
    const meta = body.data.meta;
    const userId = meta?.user_id;
    const txRef = body.data.tx_ref;

    if (userId && txRef) {
      const supabaseAdmin = getSupabaseAdmin();
      await supabaseAdmin
        .from("wallet_transactions")
        .update({ status: "completed", dot_reference: String(body.data.id) })
        .eq("reference", txRef);
    }
  }

  return json({ status: "ok" });
}

async function flwFetch(path: string, options?: RequestInit) {
  const res = await fetch(`${FLW_BASE}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${getFlwSecret()}`,
      "Content-Type": "application/json",
      ...(options?.headers || {}),
    },
  });
  return res.json();
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
