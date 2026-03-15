import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing authorization" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAnon = Deno.env.get("SUPABASE_ANON_KEY")!;

    // Verify the caller is a real user
    const userClient = createClient(supabaseUrl, supabaseAnon, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userError } = await userClient.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Use service role for privileged operations
    const adminClient = createClient(supabaseUrl, supabaseServiceKey);

    // Verify the caller is an approved provider
    const { data: provider, error: providerError } = await adminClient
      .from("providers")
      .select("id, verification_status, full_name")
      .eq("user_id", user.id)
      .maybeSingle();

    if (providerError || !provider || provider.verification_status !== "approved") {
      return new Response(
        JSON.stringify({ error: "Only verified providers can update patient health records" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { action, ...body } = await req.json();

    // ACTION: Search patients by phone number
    if (action === "search") {
      const { phone_number } = body;
      if (!phone_number || typeof phone_number !== "string" || phone_number.trim().length < 4) {
        return new Response(
          JSON.stringify({ error: "Please provide at least 4 digits of the phone number" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const sanitized = phone_number.trim().replace(/[^0-9+]/g, "");

      const { data: patients, error: searchError } = await adminClient
        .from("patients")
        .select("id, full_name, phone_number, blood_group, genotype, allergies, chronic_conditions, height_cm, weight_kg, date_of_birth, gender")
        .ilike("phone_number", `%${sanitized}%`)
        .limit(10);

      if (searchError) {
        return new Response(JSON.stringify({ error: searchError.message }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ patients: patients || [] }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ACTION: Update patient health data
    if (action === "update") {
      const { patient_id, blood_group, genotype, allergies, chronic_conditions, height_cm, weight_kg } = body;

      if (!patient_id) {
        return new Response(JSON.stringify({ error: "Patient ID is required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Validate blood group
      const validBloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
      if (blood_group && !validBloodGroups.includes(blood_group)) {
        return new Response(JSON.stringify({ error: "Invalid blood group" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Validate genotype
      const validGenotypes = ["AA", "AS", "AC", "SS", "SC", "CC"];
      if (genotype && !validGenotypes.includes(genotype)) {
        return new Response(JSON.stringify({ error: "Invalid genotype" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Only allow health-related fields to be updated
      const healthUpdates: Record<string, unknown> = {};
      if (blood_group !== undefined) healthUpdates.blood_group = blood_group;
      if (genotype !== undefined) healthUpdates.genotype = genotype;
      if (allergies !== undefined) healthUpdates.allergies = typeof allergies === "string" ? allergies.slice(0, 500) : null;
      if (chronic_conditions !== undefined) healthUpdates.chronic_conditions = typeof chronic_conditions === "string" ? chronic_conditions.slice(0, 500) : null;
      if (height_cm !== undefined) healthUpdates.height_cm = height_cm ? Number(height_cm) : null;
      if (weight_kg !== undefined) healthUpdates.weight_kg = weight_kg ? Number(weight_kg) : null;

      if (Object.keys(healthUpdates).length === 0) {
        return new Response(JSON.stringify({ error: "No health fields provided to update" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Fetch current patient data for change comparison
      const { data: currentPatient } = await adminClient
        .from("patients")
        .select("blood_group, genotype, allergies, chronic_conditions, height_cm, weight_kg")
        .eq("id", patient_id)
        .single();

      const { error: updateError } = await adminClient
        .from("patients")
        .update(healthUpdates)
        .eq("id", patient_id);

      if (updateError) {
        return new Response(JSON.stringify({ error: updateError.message }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Build changes object showing old → new values
      const changes: Record<string, { old: unknown; new: unknown }> = {};
      for (const [key, newVal] of Object.entries(healthUpdates)) {
        const oldVal = currentPatient?.[key] ?? null;
        if (oldVal !== newVal) {
          changes[key] = { old: oldVal, new: newVal };
        }
      }

      // Insert audit log entry
      if (Object.keys(changes).length > 0) {
        await adminClient.from("health_data_audit_log").insert({
          patient_id,
          provider_id: provider.id,
          provider_name: provider.full_name,
          changes,
        });
      }

      return new Response(
        JSON.stringify({ success: true, message: "Patient health record updated successfully", updated_by: provider.full_name }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(JSON.stringify({ error: "Invalid action. Use 'search' or 'update'" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message || "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
