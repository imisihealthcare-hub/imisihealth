import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "https://esm.sh/resend@2.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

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

const emailStyles = {
  base: `font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; line-height: 1.6; color: #333;`,
  header: `background: linear-gradient(135deg, #059669 0%, #10b981 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;`,
  content: `background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;`,
  highlight: `background: #ecfdf5; border-radius: 8px; padding: 20px; margin: 20px 0; border-left: 4px solid #059669;`,
};

function buildPayerEmail(payerName: string, patientName: string, planLabel: string, amount: number) {
  return `
    <div style="${emailStyles.base}">
      <div style="${emailStyles.header}">
        <h1 style="color: #fff; margin: 0; font-size: 22px;">💚 Thank You for Your Generosity!</h1>
        <p style="color: #d1fae5; margin: 8px 0 0;">imisi Health — Confam Health</p>
      </div>
      <div style="${emailStyles.content}">
        <p>Hello <strong>${payerName}</strong>,</p>
        <p>Your payment has been received and <strong>${patientName}</strong>'s Confam Health insurance has been activated. You've made a real difference!</p>
        <div style="${emailStyles.highlight}">
          <h3 style="margin: 0 0 10px; color: #059669;">Payment Summary</h3>
          <p style="margin: 6px 0;"><strong>Plan:</strong> ${planLabel}</p>
          <p style="margin: 6px 0;"><strong>Amount:</strong> ₦${amount.toLocaleString()}</p>
          <p style="margin: 6px 0;"><strong>Beneficiary:</strong> ${patientName}</p>
          <p style="margin: 6px 0;"><strong>Status:</strong> ✅ Settled</p>
        </div>
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 25px 0;" />
        <p style="color: #888; font-size: 12px; text-align: center;">This email was sent by imisi Health.</p>
      </div>
    </div>
  `;
}

function buildPatientEmail(patientName: string, payerName: string, planLabel: string, amount: number) {
  return `
    <div style="${emailStyles.base}">
      <div style="${emailStyles.header}">
        <h1 style="color: #fff; margin: 0; font-size: 22px;">🎉 Your Insurance Has Been Paid!</h1>
        <p style="color: #d1fae5; margin: 8px 0 0;">imisi Health — Confam Health</p>
      </div>
      <div style="${emailStyles.content}">
        <p>Hello <strong>${patientName}</strong>,</p>
        <p>Great news! <strong>${payerName}</strong> has paid for your Confam Health insurance. Your plan is now active!</p>
        <div style="${emailStyles.highlight}">
          <h3 style="margin: 0 0 10px; color: #059669;">Coverage Details</h3>
          <p style="margin: 6px 0;"><strong>Plan:</strong> ${planLabel}</p>
          <p style="margin: 6px 0;"><strong>Amount Paid:</strong> ₦${amount.toLocaleString()}</p>
          <p style="margin: 6px 0;"><strong>Paid By:</strong> ${payerName}</p>
          <p style="margin: 6px 0;"><strong>Status:</strong> ✅ Active</p>
        </div>
        <div style="text-align: center; margin-top: 25px;">
          <a href="https://imisihealth.lovable.app/dashboard/confamhealth" style="background: #059669; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; display: inline-block;">View My Coverage</a>
        </div>
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 25px 0;" />
        <p style="color: #888; font-size: 12px; text-align: center;">This email was sent by imisi Health.</p>
      </div>
    </div>
  `;
}

const PLAN_LABELS: Record<string, string> = {
  monthly: "Monthly",
  quarterly: "Quarterly",
  biannual: "Biannual",
  annual: "Annual",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Missing authorization");

    const supabaseUser = getSupabaseClient(authHeader);
    const { data: { user }, error: authError } = await supabaseUser.auth.getUser();
    if (authError || !user) throw new Error("Unauthorized");

    const { requestId, payerName, payerEmail } = await req.json();
    if (!requestId) throw new Error("Request ID is required");

    const supabaseAdmin = getSupabaseAdmin();

    // Fetch the payment request
    const { data: request, error: reqError } = await supabaseAdmin
      .from("confam_payment_requests")
      .select("*")
      .eq("id", requestId)
      .single();

    if (reqError || !request) throw new Error("Payment request not found");
    if (request.status === "paid") throw new Error("This request has already been paid");
    if (request.patient_user_id === user.id) throw new Error("You cannot pay your own request");

    const amount = request.amount;

    // Get payer's wallet
    const { data: payerWallet } = await supabaseAdmin
      .from("wallets")
      .select("*")
      .eq("user_id", user.id)
      .single();

    if (!payerWallet) throw new Error("You need an imisiPay wallet to pay");
    if (payerWallet.balance < amount) throw new Error("Insufficient wallet balance");

    // Get patient's wallet
    const { data: patientWallet } = await supabaseAdmin
      .from("wallets")
      .select("*")
      .eq("user_id", request.patient_user_id)
      .single();

    if (!patientWallet) throw new Error("Patient wallet not found");

    // 1. Deduct from payer's wallet
    const payerNewBalance = payerWallet.balance - amount;
    await supabaseAdmin
      .from("wallets")
      .update({ balance: payerNewBalance })
      .eq("id", payerWallet.id);

    const payerRef = `confam-gift-${requestId.substring(0, 8)}-${Date.now()}`;
    await supabaseAdmin.from("wallet_transactions").insert({
      wallet_id: payerWallet.id,
      type: "confam_gift_payment",
      amount: -amount,
      balance_after: payerNewBalance,
      description: `Confam Health gift payment for ${request.plan_type} plan`,
      reference: payerRef,
      status: "completed",
      metadata: { requestId, patientUserId: request.patient_user_id },
    });

    // 2. Credit patient's wallet
    const patientCreditBalance = patientWallet.balance + amount;
    await supabaseAdmin
      .from("wallets")
      .update({ balance: patientCreditBalance })
      .eq("id", patientWallet.id);

    await supabaseAdmin.from("wallet_transactions").insert({
      wallet_id: patientWallet.id,
      type: "confam_gift_received",
      amount: amount,
      balance_after: patientCreditBalance,
      description: `Confam Health gift received from ${payerName || "someone"}`,
      reference: `confam-recv-${requestId.substring(0, 8)}-${Date.now()}`,
      status: "completed",
      metadata: { requestId, payerUserId: user.id, payerName },
    });

    // 3. Auto-settle: deduct insurance from patient's wallet
    const patientFinalBalance = patientCreditBalance - amount;
    await supabaseAdmin
      .from("wallets")
      .update({ balance: patientFinalBalance })
      .eq("id", patientWallet.id);

    await supabaseAdmin.from("wallet_transactions").insert({
      wallet_id: patientWallet.id,
      type: "insurance_payment",
      amount: -amount,
      balance_after: patientFinalBalance,
      description: `Confam Health ${request.plan_type} plan (auto-settled from gift)`,
      reference: `ins-confam-${request.plan_type}-${Date.now()}`,
      status: "completed",
      metadata: { requestId, planType: request.plan_type, giftPayment: true },
    });

    // 4. Mark request as paid
    await supabaseAdmin
      .from("confam_payment_requests")
      .update({
        status: "paid",
        payer_name: payerName || user.email?.split("@")[0] || "Anonymous",
        payer_email: payerEmail || user.email || null,
        payer_user_id: user.id,
        settled_at: new Date().toISOString(),
      })
      .eq("id", requestId);

    // 5. Send notifications
    const resendKey = Deno.env.get("RESEND_API_KEY");
    if (resendKey) {
      const resend = new Resend(resendKey);
      const planLabel = PLAN_LABELS[request.plan_type] || request.plan_type;

      // Get patient name + email
      const { data: patient } = await supabaseAdmin
        .from("patients")
        .select("full_name")
        .eq("user_id", request.patient_user_id)
        .maybeSingle();
      const patientName = patient?.full_name || "Patient";

      const { data: patientAuth } = await supabaseAdmin.auth.admin.getUserById(request.patient_user_id);
      const patientEmail = patientAuth?.user?.email;

      const finalPayerName = payerName || user.email?.split("@")[0] || "Someone";
      const finalPayerEmail = payerEmail || user.email;

      // Email to payer
      if (finalPayerEmail) {
        try {
          await resend.emails.send({
            from: "imisi Health <contact@imisihealth.com>",
            to: [finalPayerEmail],
            subject: `Thank you! You've helped ${patientName} get covered 💚`,
            html: buildPayerEmail(finalPayerName, patientName, planLabel, amount),
          });
        } catch (e) {
          console.error("Failed to send payer email:", e);
        }
      }

      // Email to patient
      if (patientEmail) {
        try {
          await resend.emails.send({
            from: "imisi Health <contact@imisihealth.com>",
            to: [patientEmail],
            subject: `🎉 ${finalPayerName} paid for your Confam Health insurance!`,
            html: buildPatientEmail(patientName, finalPayerName, planLabel, amount),
          });
        } catch (e) {
          console.error("Failed to send patient email:", e);
        }
      }
    }

    return new Response(
      JSON.stringify({ success: true, message: "Payment settled successfully" }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Confam payment error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: message }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
