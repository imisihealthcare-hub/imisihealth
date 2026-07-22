import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: codes, error: codesErr } = await supabase
      .from("referral_codes")
      .select("id, code, user_id")
      .eq("is_active", true);

    if (codesErr) {
      console.error("leaderboard codes error:", codesErr);
      return new Response(JSON.stringify({ ok: false, error: "Lookup failed" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!codes || codes.length === 0) {
      return new Response(JSON.stringify({ ok: true, leaders: [] }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const codeIds = codes.map((c) => c.id);
    const userIds = codes.map((c) => c.user_id);

    const [signupsRes, profilesRes] = await Promise.all([
      supabase.from("referral_signups").select("referral_code_id, is_fully_paid").in("referral_code_id", codeIds),
      supabase.from("profiles").select("user_id, full_name").in("user_id", userIds),
    ]);

    const signups = signupsRes.data ?? [];
    const profiles = profilesRes.data ?? [];
    const profileMap = new Map(profiles.map((p: any) => [p.user_id, p.full_name]));

    const leaders = codes
      .map((c) => {
        const mine = signups.filter((s: any) => s.referral_code_id === c.id);
        const fullPaid = mine.filter((s: any) => s.is_fully_paid).length;
        return {
          code: c.code,
          referral_count: mine.length,
          full_paid_count: fullPaid,
          display_name: profileMap.get(c.user_id) || "Anonymous",
        };
      })
      .filter((e) => e.referral_count > 0)
      .sort((a, b) => b.full_paid_count - a.full_paid_count || b.referral_count - a.referral_count);

    return new Response(JSON.stringify({ ok: true, leaders }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("referral-leaderboard error:", e);
    return new Response(JSON.stringify({ ok: false, error: "Unexpected error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
