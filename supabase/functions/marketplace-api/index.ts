import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { z } from "https://esm.sh/zod@3.23.8";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-api-key",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// --- In-memory rate limiter ---
const rateLimitStore = new Map<string, { count: number; windowStart: number }>();

function checkRateLimit(partnerId: string, limitPerMinute: number): { allowed: boolean; remaining: number; resetIn: number } {
  const now = Date.now();
  const windowMs = 60_000;
  const entry = rateLimitStore.get(partnerId);

  if (!entry || now - entry.windowStart >= windowMs) {
    rateLimitStore.set(partnerId, { count: 1, windowStart: now });
    return { allowed: true, remaining: limitPerMinute - 1, resetIn: 60 };
  }

  if (entry.count >= limitPerMinute) {
    const resetIn = Math.ceil((entry.windowStart + windowMs - now) / 1000);
    return { allowed: false, remaining: 0, resetIn };
  }

  entry.count++;
  const resetIn = Math.ceil((entry.windowStart + windowMs - now) / 1000);
  return { allowed: true, remaining: limitPerMinute - entry.count, resetIn };
}

// Validate API key and return partner
async function authenticatePartner(req: Request) {
  const apiKey = req.headers.get("x-api-key");
  if (!apiKey) return { error: "Missing x-api-key header", status: 401 };

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const { data: partner, error } = await supabase
    .from("api_partners")
    .select("*")
    .eq("api_key", apiKey)
    .eq("is_active", true)
    .single();

  if (error || !partner) return { error: "Invalid or inactive API key", status: 403 };

  return { partner, supabase };
}

// Log API usage
async function logUsage(
  supabase: any,
  partnerId: string,
  endpoint: string,
  method: string,
  params: any,
  status: number,
  startTime: number,
  ip: string | null
) {
  await supabase.from("api_usage_logs").insert({
    partner_id: partnerId,
    endpoint,
    method,
    request_params: params,
    response_status: status,
    response_time_ms: Date.now() - startTime,
    ip_address: ip,
  });
}

// --- Schemas ---
const SearchSchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radius_km: z.coerce.number().min(1).max(500).default(50),
  type: z.string().optional(),
  limit: z.coerce.number().min(1).max(100).default(20),
  offset: z.coerce.number().min(0).default(0),
});

const DetailsSchema = z.object({
  provider_id: z.string().uuid(),
});

const BookingSchema = z.object({
  provider_id: z.string().uuid(),
  patient_name: z.string().min(1).max(255),
  patient_phone: z.string().min(7).max(20),
  appointment_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  appointment_time: z.string().regex(/^\d{2}:\d{2}$/),
  service_type: z.string().max(100).optional(),
  notes: z.string().max(1000).optional(),
  partner_reference: z.string().max(255).optional(),
});

// --- Handlers ---
async function handleSearch(supabase: any, params: z.infer<typeof SearchSchema>) {
  const { data: dbProviders } = await supabase.rpc("find_nearby_providers", {
    patient_lat: params.lat,
    patient_lng: params.lng,
    max_distance_km: params.radius_km,
    provider_type_filter: params.type || null,
  });

  const results = (dbProviders || []).map((p: any) => ({
    id: p.id,
    source: "verified_db",
    name: p.full_name,
    type: p.provider_type,
    address: p.address,
    phone: p.phone_number,
    distance_km: p.distance_km,
  }));

  const paginated = results.slice(params.offset, params.offset + params.limit);

  return {
    ok: true,
    total: results.length,
    limit: params.limit,
    offset: params.offset,
    providers: paginated,
  };
}

async function handleDetails(supabase: any, params: z.infer<typeof DetailsSchema>) {
  const { data: provider, error } = await supabase
    .from("providers")
    .select("id, full_name, provider_type, address, phone_number, latitude, longitude, available_hours, verification_status")
    .eq("id", params.provider_id)
    .eq("verification_status", "approved")
    .single();

  if (error || !provider) {
    return { ok: false, error: "Provider not found or not verified" };
  }

  const { data: services } = await supabase
    .from("provider_services")
    .select("id, service_name, description, price, currency, duration_minutes")
    .eq("provider_id", params.provider_id)
    .eq("is_active", true);

  const { data: ratings } = await supabase
    .from("provider_ratings")
    .select("rating")
    .eq("provider_identifier", `db-${params.provider_id}`);

  const avgRating = ratings?.length
    ? Math.round((ratings.reduce((s: number, r: any) => s + r.rating, 0) / ratings.length) * 10) / 10
    : null;

  return {
    ok: true,
    provider: {
      id: provider.id,
      name: provider.full_name,
      type: provider.provider_type,
      address: provider.address,
      phone: provider.phone_number,
      coordinates: provider.latitude && provider.longitude
        ? { lat: Number(provider.latitude), lng: Number(provider.longitude) }
        : null,
      available_hours: provider.available_hours,
      rating: avgRating,
      review_count: ratings?.length || 0,
      services: services || [],
    },
  };
}

async function handleBooking(supabase: any, params: z.infer<typeof BookingSchema>, partnerId: string) {
  const { data: provider, error: provErr } = await supabase
    .from("providers")
    .select("id, full_name, verification_status")
    .eq("id", params.provider_id)
    .eq("verification_status", "approved")
    .single();

  if (provErr || !provider) {
    return { ok: false, error: "Provider not found or not verified" };
  }

  const { data: appointment, error: aptErr } = await supabase
    .from("appointments")
    .insert({
      provider_id: params.provider_id,
      patient_id: provider.id,
      appointment_date: params.appointment_date,
      appointment_time: params.appointment_time,
      service_type: params.service_type || null,
      status: "pending",
      notes: JSON.stringify({
        source: "b2b_api",
        partner_id: partnerId,
        patient_name: params.patient_name,
        patient_phone: params.patient_phone,
        partner_reference: params.partner_reference || null,
        original_notes: params.notes || null,
      }),
    })
    .select("id, status, appointment_date, appointment_time")
    .single();

  if (aptErr) {
    console.error("Booking error:", aptErr);
    return { ok: false, error: "Failed to create booking" };
  }

  return {
    ok: true,
    booking: {
      id: appointment.id,
      status: appointment.status,
      date: appointment.appointment_date,
      time: appointment.appointment_time,
      provider_name: provider.full_name,
      patient_name: params.patient_name,
    },
  };
}

// --- Main Handler ---
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const startTime = Date.now();
  const url = new URL(req.url);
  const pathParts = url.pathname.split("/").filter(Boolean);
  const lastSegment = pathParts[pathParts.length - 1];
  const endpoint = ["search", "details", "booking"].includes(lastSegment)
    ? lastSegment
    : url.searchParams.get("endpoint") || "";
  const ip = req.headers.get("x-forwarded-for") || req.headers.get("cf-connecting-ip");

  // Authenticate
  const auth = await authenticatePartner(req);
  if ("error" in auth) {
    return json({ ok: false, error: auth.error }, auth.status);
  }
  const { partner, supabase } = auth;

  // Rate limiting
  const rateCheck = checkRateLimit(partner.id, partner.rate_limit_per_minute);
  if (!rateCheck.allowed) {
    await logUsage(supabase, partner.id, endpoint, req.method, {}, 429, startTime, ip);
    return new Response(JSON.stringify({
      ok: false,
      error: "Rate limit exceeded",
      retry_after_seconds: rateCheck.resetIn,
    }), {
      status: 429,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
        "Retry-After": String(rateCheck.resetIn),
        "X-RateLimit-Limit": String(partner.rate_limit_per_minute),
        "X-RateLimit-Remaining": "0",
        "X-RateLimit-Reset": String(rateCheck.resetIn),
      },
    });
  }

  // Add rate limit headers to all responses
  const rateLimitHeaders = {
    "X-RateLimit-Limit": String(partner.rate_limit_per_minute),
    "X-RateLimit-Remaining": String(rateCheck.remaining),
    "X-RateLimit-Reset": String(rateCheck.resetIn),
  };

  // Check endpoint access
  if (!["search", "details", "booking"].includes(endpoint)) {
    await logUsage(supabase, partner.id, endpoint, req.method, {}, 404, startTime, ip);
    return new Response(JSON.stringify({ ok: false, error: "Unknown endpoint. Available: /search, /details, /booking" }), {
      status: 404,
      headers: { ...corsHeaders, ...rateLimitHeaders, "Content-Type": "application/json" },
    });
  }

  if (!partner.allowed_endpoints.includes(endpoint)) {
    await logUsage(supabase, partner.id, endpoint, req.method, {}, 403, startTime, ip);
    return new Response(JSON.stringify({ ok: false, error: "Endpoint not allowed for this API key" }), {
      status: 403,
      headers: { ...corsHeaders, ...rateLimitHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    let result: any;
    let params: any;

    if (endpoint === "search") {
      const searchParams = Object.fromEntries(url.searchParams);
      const parsed = SearchSchema.safeParse(searchParams);
      if (!parsed.success) {
        await logUsage(supabase, partner.id, endpoint, req.method, searchParams, 400, startTime, ip);
        return new Response(JSON.stringify({ ok: false, error: "Invalid parameters", details: parsed.error.flatten().fieldErrors }), {
          status: 400, headers: { ...corsHeaders, ...rateLimitHeaders, "Content-Type": "application/json" },
        });
      }
      params = parsed.data;
      result = await handleSearch(supabase, params);
    } else if (endpoint === "details") {
      const detailsParams = Object.fromEntries(url.searchParams);
      const parsed = DetailsSchema.safeParse(detailsParams);
      if (!parsed.success) {
        await logUsage(supabase, partner.id, endpoint, req.method, detailsParams, 400, startTime, ip);
        return new Response(JSON.stringify({ ok: false, error: "Invalid parameters", details: parsed.error.flatten().fieldErrors }), {
          status: 400, headers: { ...corsHeaders, ...rateLimitHeaders, "Content-Type": "application/json" },
        });
      }
      params = parsed.data;
      result = await handleDetails(supabase, params);
    } else if (endpoint === "booking") {
      if (req.method !== "POST") {
        await logUsage(supabase, partner.id, endpoint, req.method, {}, 405, startTime, ip);
        return new Response(JSON.stringify({ ok: false, error: "Booking endpoint requires POST" }), {
          status: 405, headers: { ...corsHeaders, ...rateLimitHeaders, "Content-Type": "application/json" },
        });
      }
      const body = await req.json();
      const parsed = BookingSchema.safeParse(body);
      if (!parsed.success) {
        await logUsage(supabase, partner.id, endpoint, req.method, body, 400, startTime, ip);
        return new Response(JSON.stringify({ ok: false, error: "Invalid parameters", details: parsed.error.flatten().fieldErrors }), {
          status: 400, headers: { ...corsHeaders, ...rateLimitHeaders, "Content-Type": "application/json" },
        });
      }
      params = parsed.data;
      result = await handleBooking(supabase, params, partner.id);
    }

    const status = result.ok ? 200 : 400;
    await logUsage(supabase, partner.id, endpoint, req.method, params, status, startTime, ip);
    return new Response(JSON.stringify(result), {
      status,
      headers: { ...corsHeaders, ...rateLimitHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("API error:", err);
    await logUsage(supabase, partner.id, endpoint, req.method, {}, 500, startTime, ip);
    return new Response(JSON.stringify({ ok: false, error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, ...rateLimitHeaders, "Content-Type": "application/json" },
    });
  }
});
