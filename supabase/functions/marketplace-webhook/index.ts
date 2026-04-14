import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// HMAC-SHA256 signature for webhook verification
async function signPayload(secret: string, payload: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function deliverWebhook(
  supabase: any,
  partnerId: string,
  webhookUrl: string,
  webhookSecret: string,
  appointmentId: string,
  eventType: string,
  payload: Record<string, unknown>
) {
  const body = JSON.stringify({
    event: eventType,
    timestamp: new Date().toISOString(),
    data: payload,
  });

  const signature = await signPayload(webhookSecret, body);

  let responseStatus = 0;
  let responseBody = "";
  let deliveryStatus = "failed";

  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Webhook-Signature": signature,
        "X-Webhook-Event": eventType,
        "User-Agent": "imisiHealth-Webhook/1.0",
      },
      body,
      signal: AbortSignal.timeout(10_000),
    });

    responseStatus = res.status;
    responseBody = (await res.text()).slice(0, 500);
    deliveryStatus = res.ok ? "delivered" : "failed";
  } catch (err: any) {
    responseBody = err.message?.slice(0, 500) || "Network error";
  }

  // Log delivery
  await supabase.from("webhook_delivery_log").insert({
    partner_id: partnerId,
    appointment_id: appointmentId,
    event_type: eventType,
    payload,
    delivery_status: deliveryStatus,
    response_status: responseStatus || null,
    response_body: responseBody,
    delivered_at: deliveryStatus === "delivered" ? new Date().toISOString() : null,
  });

  return deliveryStatus;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { appointment_id, old_status, new_status } = await req.json();

    if (!appointment_id || !new_status || old_status === new_status) {
      return new Response(JSON.stringify({ ok: true, skipped: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Get the appointment and check if it's a B2B booking
    const { data: appointment, error: aptErr } = await supabase
      .from("appointments")
      .select("id, notes, status, appointment_date, appointment_time, provider_id, service_type")
      .eq("id", appointment_id)
      .single();

    if (aptErr || !appointment) {
      console.log("Appointment not found or error:", aptErr);
      return new Response(JSON.stringify({ ok: true, skipped: true, reason: "not_found" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Parse notes to check for B2B source
    let bookingMeta: any = null;
    try {
      bookingMeta = typeof appointment.notes === "string" ? JSON.parse(appointment.notes) : appointment.notes;
    } catch {
      // Not a JSON notes field — not a B2B booking
    }

    if (!bookingMeta || bookingMeta.source !== "b2b_api" || !bookingMeta.partner_id) {
      return new Response(JSON.stringify({ ok: true, skipped: true, reason: "not_b2b" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get partner with webhook URL
    const { data: partner } = await supabase
      .from("api_partners")
      .select("id, webhook_url, webhook_secret, is_active, company_name")
      .eq("id", bookingMeta.partner_id)
      .single();

    if (!partner || !partner.is_active || !partner.webhook_url) {
      return new Response(JSON.stringify({ ok: true, skipped: true, reason: "no_webhook" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get provider name
    const { data: provider } = await supabase
      .from("providers")
      .select("full_name")
      .eq("id", appointment.provider_id)
      .single();

    // Build webhook payload
    const eventType = `booking.${new_status}`;
    const payload = {
      booking_id: appointment.id,
      status: new_status,
      previous_status: old_status,
      appointment_date: appointment.appointment_date,
      appointment_time: appointment.appointment_time,
      service_type: appointment.service_type,
      provider_name: provider?.full_name || "Unknown",
      patient_name: bookingMeta.patient_name,
      patient_phone: bookingMeta.patient_phone,
      partner_reference: bookingMeta.partner_reference || null,
    };

    const result = await deliverWebhook(
      supabase,
      partner.id,
      partner.webhook_url,
      partner.webhook_secret,
      appointment.id,
      eventType,
      payload
    );

    console.log(`Webhook ${eventType} to ${partner.company_name}: ${result}`);

    return new Response(JSON.stringify({ ok: true, delivery: result }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Webhook delivery error:", err);
    return new Response(JSON.stringify({ ok: false, error: "Internal error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
