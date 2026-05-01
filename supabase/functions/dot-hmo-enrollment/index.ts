import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { z } from "https://esm.sh/zod@3.23.8";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const EnrollSchema = z.object({
  surname: z.string().trim().min(1).max(80),
  first_name: z.string().trim().min(1).max(80),
  other_name: z.string().trim().max(80).optional().nullable(),
  gender: z.enum(["male", "female", "other"]),
  date_of_birth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  nin: z.string().trim().regex(/^\d{11}$/, "NIN must be 11 digits"),
  phone_number: z.string().trim().min(7).max(20),
  email: z.string().trim().email().max(255),
  address: z.string().trim().min(3).max(255),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  plan: z.enum(["coral", "emerald", "beryl", "diamond"]),
  coverage: z.enum(["individual", "family"]),
  amount_naira: z.number().int().positive(),
});

const PLAN_NAMES: Record<string, string> = {
  coral: "DOT Coral",
  emerald: "DOT Emerald",
  beryl: "DOT Beryl",
  diamond: "DOT Diamond",
};

function formatNaira(n: number) {
  return `₦${n.toLocaleString()}`;
}

async function sendWelcomeEmail(enrollment: any) {
  const planName = PLAN_NAMES[enrollment.plan] ?? enrollment.plan;
  const fullName = [enrollment.surname, enrollment.first_name].filter(Boolean).join(" ");
  const html = `
  <div style="font-family: Arial, sans-serif; background:#ffffff; padding:24px; color:#0f172a; max-width:600px; margin:0 auto;">
    <div style="background:linear-gradient(135deg,#000ec3,#19006C); color:#fff; padding:24px; border-radius:14px;">
      <h1 style="margin:0; font-size:22px;">Welcome to ${planName} 🎉</h1>
      <p style="margin:8px 0 0; font-size:14px; opacity:0.9;">Powered by DOT HMO · via imisi Health</p>
    </div>
    <div style="padding:24px 4px;">
      <p>Hi ${fullName},</p>
      <p>Your payment has been received and your <strong>${planName}</strong> (${enrollment.coverage}) plan is now active.</p>
      <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:16px; margin:16px 0;">
        <p style="margin:0 0 6px;"><strong>Plan:</strong> ${planName}</p>
        <p style="margin:0 0 6px;"><strong>Coverage:</strong> ${enrollment.coverage === "family" ? "Family of 6" : "Individual"}</p>
        <p style="margin:0 0 6px;"><strong>Amount paid:</strong> ${formatNaira(enrollment.amount_naira)}</p>
        <p style="margin:0;"><strong>Reference:</strong> ${enrollment.payment_reference || enrollment.id}</p>
      </div>
      <p><strong>What's next?</strong></p>
      <ul>
        <li>Our team will reach out within 24 hours to complete onboarding.</li>
        <li>You'll receive your DOT HMO ID and access to 1000+ hospitals nationwide.</li>
        <li>24/7 telemedicine via the imisi Health app.</li>
      </ul>
      <p>Need help? Chat with us on WhatsApp: <a href="https://wa.me/2348000000000">+234 800 000 0000</a></p>
      <p style="color:#64748b; font-size:12px; margin-top:24px;">— The imisi Health Team</p>
    </div>
  </div>`;

  return await resend.emails.send({
    from: "imisi Health <onboarding@resend.dev>",
    to: [enrollment.email],
    subject: `Welcome to ${planName} — Your imisi + DOT HMO plan is active`,
    html,
  });
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, serviceKey);

  try {
    const url = new URL(req.url);
    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const action = url.searchParams.get("action") || body.action || "submit";

    if (action === "submit") {
      const parsed = EnrollSchema.safeParse(body);
      if (!parsed.success) {
        return new Response(
          JSON.stringify({ ok: false, error: "Invalid data", details: parsed.error.flatten().fieldErrors }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Try to attach user_id if a JWT is present
      let userId: string | null = null;
      const authHeader = req.headers.get("authorization");
      if (authHeader) {
        const token = authHeader.replace("Bearer ", "");
        const { data: u } = await supabase.auth.getUser(token);
        userId = u?.user?.id ?? null;
      }

      const { data, error } = await supabase
        .from("dot_hmo_enrollments")
        .insert({
          ...parsed.data,
          other_name: parsed.data.other_name || null,
          user_id: userId,
        })
        .select("id, plan, coverage, amount_naira, surname, first_name, email, phone_number")
        .single();

      if (error) {
        console.error("Enrollment insert error:", error);
        return new Response(
          JSON.stringify({ ok: false, error: "Failed to create enrollment" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      return new Response(
        JSON.stringify({
          ok: true,
          enrollment: data,
          payment_instructions: {
            bank_name: "imisi Health (Confam Microfinance Bank)",
            account_name: "imisi Health Limited",
            account_number: "0123456789",
            reference: data.id,
            amount: data.amount_naira,
          },
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (action === "confirm-payment") {
      // Admin confirms payment received → send welcome email + log WA notification
      const authHeader = req.headers.get("authorization");
      if (!authHeader) {
        return new Response(JSON.stringify({ ok: false, error: "Unauthorized" }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const token = authHeader.replace("Bearer ", "");
      const { data: userData } = await supabase.auth.getUser(token);
      const uid = userData?.user?.id;
      if (!uid) {
        return new Response(JSON.stringify({ ok: false, error: "Unauthorized" }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const { data: isAdmin } = await supabase.rpc("has_role", { _user_id: uid, _role: "admin" });
      if (!isAdmin) {
        return new Response(JSON.stringify({ ok: false, error: "Admins only" }), {
          status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { enrollment_id, payment_reference } = body as { enrollment_id?: string; payment_reference?: string };
      if (!enrollment_id) {
        return new Response(JSON.stringify({ ok: false, error: "enrollment_id required" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: enrollment, error: updErr } = await supabase
        .from("dot_hmo_enrollments")
        .update({
          payment_status: "paid",
          paid_at: new Date().toISOString(),
          payment_reference: payment_reference || null,
        })
        .eq("id", enrollment_id)
        .select("*")
        .single();

      if (updErr || !enrollment) {
        console.error("Update error:", updErr);
        return new Response(JSON.stringify({ ok: false, error: "Failed to update enrollment" }), {
          status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Send welcome email
      let emailOk = false;
      try {
        const result = await sendWelcomeEmail(enrollment);
        emailOk = !result.error;
        if (result.error) console.error("Resend error:", result.error);
      } catch (e) {
        console.error("Email send failed:", e);
      }

      // Build WhatsApp click-to-chat link (Nigeria format)
      const phone = (enrollment.phone_number || "").replace(/\D/g, "");
      const normalized = phone.startsWith("0") ? `234${phone.slice(1)}` : phone.startsWith("234") ? phone : `234${phone}`;
      const planName = PLAN_NAMES[enrollment.plan] ?? enrollment.plan;
      const waMessage = encodeURIComponent(
        `Hello ${enrollment.first_name}! 🎉 Welcome to ${planName} (${enrollment.coverage}) via imisi Health. Your payment of ₦${enrollment.amount_naira.toLocaleString()} has been received and your plan is now active. Our team will contact you within 24 hours to complete onboarding. — imisi Health Team`
      );
      const waLink = `https://wa.me/${normalized}?text=${waMessage}`;

      if (emailOk) {
        await supabase
          .from("dot_hmo_enrollments")
          .update({ welcome_sent_at: new Date().toISOString() })
          .eq("id", enrollment_id);
      }

      return new Response(
        JSON.stringify({ ok: true, email_sent: emailOk, whatsapp_link: waLink }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(JSON.stringify({ ok: false, error: "Unknown action" }), {
      status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("dot-hmo-enrollment error:", err);
    return new Response(JSON.stringify({ ok: false, error: "Internal server error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
