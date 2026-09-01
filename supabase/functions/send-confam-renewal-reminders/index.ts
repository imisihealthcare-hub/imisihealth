import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "https://esm.sh/resend@2.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const BRAND = "#19006C";
const SITE = "https://www.imisihealth.com";

type Stage = "t_minus_30" | "t_minus_7" | "t_minus_1" | "expired";

interface Enrollment {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  phone_number: string;
  billing_cycle: string;
  amount_naira: number;
  status: string;
  expires_at: string | null;
}

const CYCLE_LABEL: Record<string, string> = {
  monthly: "Monthly",
  quarterly: "Quarterly",
  bi_annual: "Bi-Annual",
  annual: "Annual",
};

const naira = (n: number) => `₦${(n ?? 0).toLocaleString("en-NG")}`;

const fmtDate = (d: string) =>
  new Date(d).toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" });

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function stageFor(expiresAt: string): Stage | null {
  const days = Math.floor((new Date(expiresAt).getTime() - Date.now()) / 86400000);
  if (days < 0) return "expired";
  if (days <= 1) return "t_minus_1";
  if (days <= 7) return "t_minus_7";
  if (days <= 30) return "t_minus_30";
  return null;
}

function copyFor(stage: Stage, expiresAt: string) {
  switch (stage) {
    case "expired":
      return {
        subject: "Your Confam Health cover has expired — renew to stay covered",
        heading: "Your cover has expired",
        line: `Your Confam Health cover ended on <strong>${fmtDate(expiresAt)}</strong>. Renew now to restore your benefits immediately — there is no waiting period when you renew.`,
      };
    case "t_minus_1":
      return {
        subject: "Last day: your Confam Health cover expires tomorrow",
        heading: "Your cover expires tomorrow",
        line: `Your Confam Health cover expires on <strong>${fmtDate(expiresAt)}</strong>. Renew today so you never have a gap in care.`,
      };
    case "t_minus_7":
      return {
        subject: "7 days left on your Confam Health cover",
        heading: "7 days to renewal",
        line: `Your Confam Health cover expires on <strong>${fmtDate(expiresAt)}</strong>. Renew now and keep your consultations, medications and lab cover running.`,
      };
    default:
      return {
        subject: "Your Confam Health cover renews in 30 days",
        heading: "Renewal coming up",
        line: `Your Confam Health cover runs until <strong>${fmtDate(expiresAt)}</strong>. Renew early to lock in your plan and stay covered 24/7.`,
      };
  }
}

function buildEmail(e: Enrollment, stage: Stage) {
  const { heading, line } = copyFor(stage, e.expires_at!);
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f7fa;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;">
  <div style="max-width:520px;margin:0 auto;padding:24px;">
    <div style="background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,0.06);">
      <div style="background:${BRAND};padding:28px 24px;text-align:center;">
        <img src="${SITE}/email-logo.jpg" alt="imisi Health" style="height:36px;margin-bottom:12px;" />
        <h1 style="color:#FFC94A;font-size:22px;margin:0;">${heading}</h1>
      </div>
      <div style="padding:28px 24px;">
        <p style="color:#333;font-size:15px;line-height:1.6;margin:0 0 16px;">Hi <strong>${e.full_name}</strong>,</p>
        <p style="color:#333;font-size:15px;line-height:1.6;margin:0 0 20px;">${line}</p>
        <div style="background:#f5f3ff;border:1px solid #ddd6fe;border-radius:12px;padding:20px;margin:0 0 20px;">
          <table style="width:100%;border-collapse:collapse;">
            <tr><td style="padding:6px 0;color:#666;font-size:13px;">Plan</td><td style="padding:6px 0;color:#333;font-size:13px;font-weight:600;text-align:right;">Confam Health — ${CYCLE_LABEL[e.billing_cycle] ?? e.billing_cycle}</td></tr>
            <tr><td style="padding:6px 0;color:#666;font-size:13px;">Renewal amount</td><td style="padding:6px 0;color:#333;font-size:13px;font-weight:600;text-align:right;">${naira(e.amount_naira)}</td></tr>
            <tr><td style="padding:6px 0;color:#666;font-size:13px;">Cover ends</td><td style="padding:6px 0;color:#333;font-size:13px;font-weight:600;text-align:right;">${fmtDate(e.expires_at!)}</td></tr>
          </table>
        </div>
        <div style="text-align:center;margin:24px 0;">
          <a href="${SITE}/confam-health" style="display:inline-block;background:${BRAND};color:#fff;text-decoration:none;padding:12px 32px;border-radius:8px;font-size:14px;font-weight:600;">Renew my cover →</a>
        </div>
        <p style="color:#666;font-size:13px;line-height:1.6;margin:0;">Questions? Just reply to this email and our team will help.</p>
      </div>
      <div style="padding:16px 24px;background:#f8fafc;text-align:center;border-top:1px solid #e2e8f0;">
        <p style="color:#94a3b8;font-size:11px;margin:0;">imisi Health • NHIA-compliant micro-health cover<br/>This is an automated renewal reminder for Confam Health.</p>
      </div>
    </div>
  </div>
</body></html>`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const resendKey = Deno.env.get("RESEND_API_KEY");
  if (!resendKey) {
    console.error("RESEND_API_KEY not configured");
    return json({ error: "Email service not configured" }, 500);
  }
  const resend = new Resend(resendKey);

  try {
    const horizon = new Date(Date.now() + 31 * 86400000).toISOString();

    const { data, error } = await admin
      .from("confam_enrollments")
      .select("id,user_id,full_name,email,phone_number,billing_cycle,amount_naira,status,expires_at")
      .eq("status", "active")
      .not("expires_at", "is", null)
      .lte("expires_at", horizon);

    if (error) {
      console.error("Error fetching enrollments:", error);
      return json({ error: error.message }, 500);
    }

    const enrollments = (data ?? []) as Enrollment[];
    let sent = 0;
    let skipped = 0;

    for (const e of enrollments) {
      const stage = stageFor(e.expires_at!);
      if (!stage) continue;

      const { data: already } = await admin
        .from("confam_renewal_reminders")
        .select("id")
        .eq("enrollment_id", e.id)
        .eq("reminder_type", stage)
        .maybeSingle();

      if (already) {
        skipped++;
        continue;
      }

      try {
        const { subject } = copyFor(stage, e.expires_at!);
        await resend.emails.send({
          from: "imisi Health <no-reply@imisihealth.com>",
          to: [e.email],
          subject,
          html: buildEmail(e, stage),
        });

        await admin.from("confam_renewal_reminders").insert({
          enrollment_id: e.id,
          reminder_type: stage,
          channel: "email",
        });

        if (stage === "expired") {
          await admin.from("confam_enrollments").update({ status: "expired" }).eq("id", e.id);
        }

        sent++;
        console.log(`Confam renewal reminder (${stage}) sent for enrollment ${e.id}`);
      } catch (err) {
        console.error(`Failed reminder for enrollment ${e.id}:`, err);
      }
    }

    return json({ checked: enrollments.length, sent, skipped });
  } catch (err) {
    console.error("Unexpected error:", err);
    return json({ error: "Internal server error" }, 500);
  }
});
