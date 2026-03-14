import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "https://esm.sh/resend@2.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

function getSupabaseAdmin() {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );
}

function jsonResponse(data: any, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function formatCurrency(amount: number): string {
  return `₦${amount.toLocaleString("en-NG")}`;
}

function buildMaturityEmail(
  name: string,
  title: string,
  principal: number,
  interest: number,
  duration: string,
  maturityDate: string
): string {
  const total = principal + interest;
  const durationLabels: Record<string, string> = {
    monthly: "1 Month",
    quarterly: "3 Months",
    biannually: "6 Months",
    annually: "12 Months",
  };

  return `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f7fa;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;">
  <div style="max-width:520px;margin:0 auto;padding:24px;">
    <div style="background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,0.06);">
      <!-- Header -->
      <div style="background:linear-gradient(135deg,#0077B6,#00A8CC);padding:28px 24px;text-align:center;">
        <img src="https://imisihealth.lovable.app/email-logo.jpg" alt="imisi Health" style="height:36px;margin-bottom:12px;" />
        <h1 style="color:#fff;font-size:22px;margin:0;">🎉 Your Fixed Deposit Has Matured!</h1>
      </div>
      <!-- Body -->
      <div style="padding:28px 24px;">
        <p style="color:#333;font-size:15px;line-height:1.6;margin:0 0 20px;">
          Hi <strong>${name}</strong>,
        </p>
        <p style="color:#333;font-size:15px;line-height:1.6;margin:0 0 20px;">
          Great news! Your fixed deposit <strong>"${title}"</strong> has reached maturity and is now ready for withdrawal.
        </p>
        
        <!-- Summary Card -->
        <div style="background:#f0f9ff;border:1px solid #bae6fd;border-radius:12px;padding:20px;margin:0 0 20px;">
          <table style="width:100%;border-collapse:collapse;">
            <tr>
              <td style="padding:6px 0;color:#666;font-size:13px;">Duration</td>
              <td style="padding:6px 0;color:#333;font-size:13px;font-weight:600;text-align:right;">${durationLabels[duration] || duration}</td>
            </tr>
            <tr>
              <td style="padding:6px 0;color:#666;font-size:13px;">Maturity Date</td>
              <td style="padding:6px 0;color:#333;font-size:13px;font-weight:600;text-align:right;">${maturityDate}</td>
            </tr>
            <tr>
              <td style="padding:6px 0;color:#666;font-size:13px;">Principal</td>
              <td style="padding:6px 0;color:#333;font-size:13px;font-weight:600;text-align:right;">${formatCurrency(principal)}</td>
            </tr>
            <tr>
              <td style="padding:6px 0;color:#0077B6;font-size:13px;">Interest Earned</td>
              <td style="padding:6px 0;color:#0077B6;font-size:13px;font-weight:600;text-align:right;">+${formatCurrency(interest)}</td>
            </tr>
            <tr>
              <td colspan="2" style="padding:4px 0;"><hr style="border:none;border-top:1px solid #bae6fd;" /></td>
            </tr>
            <tr>
              <td style="padding:6px 0;color:#333;font-size:15px;font-weight:700;">Total Available</td>
              <td style="padding:6px 0;color:#0077B6;font-size:18px;font-weight:700;text-align:right;">${formatCurrency(total)}</td>
            </tr>
          </table>
        </div>

        <p style="color:#333;font-size:15px;line-height:1.6;margin:0 0 20px;">
          Log in to your <strong>imisiPay</strong> dashboard to withdraw your funds.
        </p>

        <div style="text-align:center;margin:24px 0;">
          <a href="https://imisihealth.lovable.app/dashboard" style="display:inline-block;background:linear-gradient(135deg,#0077B6,#00A8CC);color:#fff;text-decoration:none;padding:12px 32px;border-radius:8px;font-size:14px;font-weight:600;">
            Withdraw Funds →
          </a>
        </div>
      </div>
      <!-- Footer -->
      <div style="padding:16px 24px;background:#f8fafc;text-align:center;border-top:1px solid #e2e8f0;">
        <p style="color:#94a3b8;font-size:11px;margin:0;">
          imisi Health • Your trusted healthcare partner<br/>
          This is an automated notification from imisiPay.
        </p>
      </div>
    </div>
  </div>
</body>
</html>`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabase = getSupabaseAdmin();
  const resendKey = Deno.env.get("RESEND_API_KEY");

  if (!resendKey) {
    console.error("RESEND_API_KEY not configured");
    return jsonResponse({ error: "Email service not configured" }, 500);
  }

  const resend = new Resend(resendKey);

  try {
    // Find matured, active deposits that haven't been notified
    const now = new Date().toISOString();
    const { data: maturedDeposits, error: fetchError } = await supabase
      .from("fixed_savings")
      .select("*")
      .eq("status", "active")
      .eq("maturity_notified", false)
      .lte("maturity_date", now);

    if (fetchError) {
      console.error("Error fetching matured deposits:", fetchError);
      return jsonResponse({ error: fetchError.message }, 500);
    }

    if (!maturedDeposits || maturedDeposits.length === 0) {
      return jsonResponse({ message: "No matured deposits to notify", processed: 0 });
    }

    let notified = 0;

    for (const deposit of maturedDeposits) {
      try {
        // Get user email
        const { data: authUser } = await supabase.auth.admin.getUserById(deposit.user_id);
        if (!authUser?.user?.email) {
          console.warn(`No email for user ${deposit.user_id}`);
          continue;
        }

        // Get patient name
        const { data: patient } = await supabase
          .from("patients")
          .select("full_name")
          .eq("user_id", deposit.user_id)
          .maybeSingle();

        const name = patient?.full_name || authUser.user.email.split("@")[0];
        const interest = deposit.amount * (deposit.interest_rate / 100);
        const maturityDate = new Date(deposit.maturity_date).toLocaleDateString("en-NG", {
          year: "numeric",
          month: "long",
          day: "numeric",
        });

        const html = buildMaturityEmail(
          name,
          deposit.title,
          deposit.amount,
          interest,
          deposit.duration,
          maturityDate
        );

        await resend.emails.send({
          from: "imisi Health <no-reply@imisihealth.com>",
          to: [authUser.user.email],
          subject: `🎉 Your fixed deposit "${deposit.title}" has matured!`,
          html,
        });

        // Mark as notified
        await supabase
          .from("fixed_savings")
          .update({ maturity_notified: true })
          .eq("id", deposit.id);

        notified++;
        console.log(`Maturity notification sent for deposit ${deposit.id} to ${authUser.user.email}`);
      } catch (err) {
        console.error(`Error processing deposit ${deposit.id}:`, err);
      }
    }

    return jsonResponse({
      message: `Processed ${maturedDeposits.length} matured deposits`,
      notified,
    });
  } catch (err) {
    console.error("Unexpected error:", err);
    return jsonResponse({ error: "Internal server error" }, 500);
  }
});
