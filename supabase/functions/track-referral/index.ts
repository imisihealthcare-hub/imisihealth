import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const token = typeof body?.token === "string" ? body.token.trim() : "";
    if (!token || token.length < 8 || token.length > 128) {
      return new Response(JSON.stringify({ ok: false, error: "Invalid token" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: referral, error: refErr } = await supabase
      .from("provider_referrals")
      .select("*")
      .eq("tracking_token", token)
      .maybeSingle();

    if (refErr) {
      console.error("track-referral referral error:", refErr);
      return new Response(JSON.stringify({ ok: false, error: "Lookup failed" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!referral) {
      return new Response(JSON.stringify({ ok: false, error: "Not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const [historyRes, referringRes, receivingRes] = await Promise.all([
      supabase
        .from("referral_status_history")
        .select("id, status, notes, created_at")
        .eq("referral_id", referral.id)
        .order("created_at", { ascending: true }),
      supabase
        .from("providers")
        .select("full_name, provider_type, address")
        .eq("id", referral.referring_provider_id)
        .maybeSingle(),
      supabase
        .from("providers")
        .select("full_name, provider_type, address")
        .eq("id", referral.receiving_provider_id)
        .maybeSingle(),
    ]);

    return new Response(
      JSON.stringify({
        ok: true,
        referral,
        history: historyRes.data ?? [],
        referring_provider: referringRes.data ?? null,
        receiving_provider: receivingRes.data ?? null,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    console.error("track-referral error:", e);
    return new Response(JSON.stringify({ ok: false, error: "Unexpected error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
