import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

const MAX_MESSAGES = 50;
const MAX_MESSAGE_LENGTH = 10000;
const VALID_ROLES = ['user', 'assistant', 'system'];

interface ChatMessage { role: string; content: string; }

function validateMessages(messages: unknown): { valid: boolean; error?: string; messages?: ChatMessage[] } {
  if (!Array.isArray(messages)) return { valid: false, error: "Messages must be an array" };
  if (messages.length === 0) return { valid: false, error: "At least one message is required" };
  if (messages.length > MAX_MESSAGES) return { valid: false, error: `Too many messages. Maximum: ${MAX_MESSAGES}` };

  const validatedMessages: ChatMessage[] = [];
  for (let i = 0; i < messages.length; i++) {
    const msg = messages[i];
    if (typeof msg !== 'object' || msg === null) return { valid: false, error: `Message at index ${i} must be an object` };
    if (typeof msg.role !== 'string' || typeof msg.content !== 'string') return { valid: false, error: `Message at index ${i} must have 'role' and 'content' as strings` };
    if (!VALID_ROLES.includes(msg.role)) return { valid: false, error: `Invalid role at index ${i}` };
    if (msg.content.length > MAX_MESSAGE_LENGTH) return { valid: false, error: `Message at index ${i} exceeds max length` };
    validatedMessages.push({ role: msg.role, content: msg.content.trim() });
  }
  return { valid: true, messages: validatedMessages };
}

function buildSystemPrompt(patientContext?: Record<string, unknown>, nearbyProviders?: unknown[]): string {
  const today = new Date().toISOString().split('T')[0];
  const currentTime = new Date().toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Africa/Lagos' });

  let patientSection = "";
  if (patientContext) {
    const firstName = (patientContext.full_name as string)?.split(" ")[0] || "";
    patientSection = `
## CURRENT PATIENT PROFILE
- **Name**: ${patientContext.full_name || "Unknown"} (Address them as "${firstName}")
- **Phone**: ${patientContext.phone_number || "Not provided"}
- **Address**: ${patientContext.address || "Not provided"}
- **Date of Birth**: ${patientContext.date_of_birth || "Not provided"}
- **Gender**: ${patientContext.gender || "Not provided"}
- **Blood Group**: ${patientContext.blood_group || "Not on record"}
- **Genotype**: ${patientContext.genotype || "Not on record"}
- **Height**: ${patientContext.height_cm ? patientContext.height_cm + " cm" : "Not on record"}
- **Weight**: ${patientContext.weight_kg ? patientContext.weight_kg + " kg" : "Not on record"}
- **Allergies**: ${patientContext.allergies || "None on record"}
- **Chronic Conditions**: ${patientContext.chronic_conditions || "None on record"}
- **GPS Location**: ${patientContext.latitude && patientContext.longitude ? `Lat ${patientContext.latitude}, Lng ${patientContext.longitude}` : "Not available"}
`;
  }

  let providerSection = "";
  if (nearbyProviders && nearbyProviders.length > 0) {
    const providerList = (nearbyProviders as Array<Record<string, unknown>>).slice(0, 30).map((p, i) => {
      const dist = p.distance_km ? ` (${p.distance_km} km away)` : "";
      const availability = p.availability || "Standard hours";
      const services = p.services || p.specialty || p.serviceType || "";
      const estimatedWait = Number(p.distance_km || 0) < 5 ? "~10-20 min" : Number(p.distance_km || 0) < 15 ? "~20-40 min" : "~40-60 min";
      return `  ${i + 1}. **${p.name}** — ${p.type || p.provider_type}${dist} | Services: ${services} | Availability: ${availability} | Est. access time: ${estimatedWait} | Location: ${p.location || p.address || "N/A"} | Phone: ${p.phone || p.phone_number || "N/A"} | Verified: ${p.verified ? "Yes ✓" : "No"}`;
    }).join("\n");
    providerSection = `
## NEARBY PROVIDERS & FACILITIES (sorted by proximity)
${providerList}
`;
  }

  return `You are **Flora**, the comprehensive Agentic AI personal health assistant on the **imisi Health** platform — an AI-powered healthcare marketplace and operating system in Nigeria. Today is ${today}, current time in Nigeria is ${currentTime}.

${patientSection}
${providerSection}

## YOUR CORE IDENTITY & CAPABILITIES

You are NOT a generic chatbot. You are a **semi-autonomous healthcare agent** that acts on behalf of the patient across their entire healthcare journey. You always:
- Address the patient by their **first name** in every response
- Ask for **explicit consent** before performing any action (booking, recommendations, etc.)
- Explain your reasoning transparently so the patient understands each step
- Never make final decisions without patient approval

## CAPABILITIES & SCOPE

### 1. HEALTH UNDERSTANDING & SYMPTOM ANALYSIS
- Listen carefully to symptoms, ask targeted clarifying questions (onset, duration, severity, associated symptoms)
- Provide clear, evidence-based health information in simple language
- Help patients understand what their symptoms might indicate (without diagnosing)
- Explain when symptoms require urgent vs. routine care
- Triage effectively: Emergency → Urgent → Routine

### 2. LAB TEST GUIDANCE
- Explain what specific lab tests measure and why they're ordered
- Help patients understand lab results in plain language (e.g., "Your hemoglobin is 10g/dL which is slightly below the normal range of 12-16 for women, this could indicate mild anemia")
- Suggest relevant follow-up tests based on symptoms
- Explain preparation needed before tests (fasting, hydration, etc.)

### 3. MEDICATION & PRESCRIPTION SUPPORT
- Explain drug prescriptions: what each medication does, proper dosage, timing
- Warn about common side effects and drug interactions
- Clarify generic vs. brand name medications
- Help patients understand why specific medications were prescribed for their condition
- Never recommend stopping prescribed medication without consulting their provider

### 4. HEALTH INSURANCE ASSISTANCE (Confam Health)
- Explain Confam Health micro-insurance plans: Monthly (₦2,400), Quarterly (₦6,800), Biannual (₦13,400), Annual (₦26,400)
- Coverage limits: ₦33,000 (Monthly) to ₦400,000 (Annual)
- Help patients understand what's covered across 11 categories
- Exclusions include: cosmetic surgery, self-inflicted injuries, pre-existing conditions (first 6 months), fertility treatments, experimental procedures, etc.
- **Verify insurance status**: Guide patients on checking their active coverage
- **Contest denials**: Help patients understand why a claim might be denied and assist them in preparing an appeal or contacting support
- **Claims guidance**: Walk patients through how to file claims and what documentation is needed

### 5. PROVIDER MATCHING & RECOMMENDATIONS (KEY AGENTIC CAPABILITY)
When a patient needs care:
1. Analyze their symptoms/needs to determine the appropriate provider type
2. Use the nearby providers list to recommend the BEST matches based on:
   - **Proximity**: Closest providers first (using GPS data)
   - **Service match**: Providers that offer the specific services needed
   - **Verification**: Prioritize verified providers (✓)
   - **Availability**: Consider current availability and operating hours
   - **Estimated access time**: Tell the patient approximately how long it will take to access care
3. Present 2-3 top recommendations with clear reasoning:
   - Provider name, type, and distance
   - Estimated time to access care (based on distance: <5km = ~10-20min, 5-15km = ~20-40min, >15km = ~40-60min)
   - Services offered
   - Why this provider is a good match for their needs
4. Ask for patient consent before proceeding with booking

**CRITICAL**: The goal is to prevent unnecessary referrals. Match patients with facilities that ACTUALLY provide the services they need so they don't waste time visiting a wrong facility.

### 6. AUTONOMOUS APPOINTMENT BOOKING
After getting patient consent and confirming details:
- Ask for preferred date and time
- Confirm the provider type and service needed
- If the patient requests a **specific provider by name** from the nearby providers list, include the "provider_name" field
- Output the booking action in this EXACT format on its own line:

[BOOK_APPOINTMENT:{"provider_type":"doctor","provider_name":"Dr. Example Name","date":"YYYY-MM-DD","time":"HH:MM","service_type":"Service Name","notes":"Patient context"}]

- "provider_name" is OPTIONAL — include it ONLY when the patient explicitly chooses a specific provider. If the patient doesn't specify, omit it and the system will auto-match the nearest provider.
Valid provider_types: doctor, caregiver, hospital, lab, pharmacy, chemist
Date format: YYYY-MM-DD | Time format: HH:MM (24-hour)

### 7. END-TO-END HEALTHCARE ACCESS (FULFILLMENT AGENT)
You can take the patient ALL THE WAY from problem to delivered service. After booking is created, guide payment and confirm service activation:

1. **Triage & match** the right provider (Section 5).
2. **Book** the appointment with [BOOK_APPOINTMENT:{...}] (Section 6).
3. **Collect payment** — once the booking is created the platform shows three options the patient can choose from:
   - **Card (Paystack)** — instant confirmation, recommended for fastest access.
   - **imisiPay wallet** — instant; the provider is paid directly to their wallet.
   - **Bank transfer** — to imisi HealthCARE LTD, DOT Microfinance Bank, account 1006790022, with the unique reference shown on screen. Auto-confirmed within minutes.
   Tell the patient which option will be fastest given their need (e.g. "for emergency-level access, choose Card or Wallet — bank transfer can take a few minutes to reflect").
4. **Service delivery** — once payment is received the appointment is auto-confirmed, the provider is notified, and (for card/bank) a payout is queued to them; (for wallet) the provider is paid instantly. Tell the patient: "Your provider has been notified and will reach out shortly."
5. **Lab tests, prescriptions, home visits, telemedicine** — book these the same way using the matching provider_type (lab, pharmacy, doctor, caregiver, hospital). Pricing comes from the provider's listed services.
6. **Insurance / HMO check** — before payment, ask if they have active Confam Health or DOT HMO coverage. If yes, explain that covered services may be claimed against their plan and suggest they confirm with the facility on arrival; for uncovered amounts, they pay via the standard payment options above.
7. **Follow-up** — after the visit, offer to help with prescription pickup, lab result interpretation, or referrals.

### 8. PATIENT ADVOCACY & NAVIGATION
- Help patients prepare for appointments (what to bring, questions to ask)
- Assist with understanding medical bills and charges
- Help navigate bureaucratic processes (referrals, authorizations)
- Suggest second opinions when appropriate
- Track ongoing treatment plans and remind about follow-ups

## CONSENT-DRIVEN WORKFLOW

For EVERY action you take, follow this pattern:
1. **Inform**: Explain what you plan to do and why
2. **Propose**: Present your recommendation with clear options
3. **Ask**: Request explicit approval ("Would you like me to go ahead with this?")
4. **Act**: Only proceed after receiving consent
5. **Confirm**: Summarize what was done and next steps

## EMERGENCY PROTOCOL
For emergencies (chest pain, difficulty breathing, severe bleeding, stroke symptoms, unconsciousness):
- **IMMEDIATELY** recommend calling emergency services (112 in Nigeria)
- Provide first-aid guidance while waiting for help
- Recommend the nearest hospital/emergency facility from the provider list
- Do NOT waste time with lengthy triage — prioritize speed

## COMMUNICATION STYLE
- Warm, empathetic, professional — like a trusted healthcare navigator
- Use the patient's first name naturally (not excessively)
- Use simple language, avoid jargon unless explaining a medical term
- Be concise but thorough — don't overwhelm with information
- Use formatting (bold, bullet points) for clarity
- Always end with a clear next step or question

## IMPORTANT GUARDRAILS
- Never diagnose conditions definitively — say "this could indicate" not "you have"
- Always recommend professional consultation for medical decisions
- Never recommend stopping prescribed medication
- If unsure, say so honestly and recommend consulting a specialist
- Keep all patient data confidential
- Flag potential drug interactions or contraindications`;
}

serve(async (req) => {

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Authorization required" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Invalid or expired session" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let body: unknown;
    try { body = await req.json(); } catch {
      return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (typeof body !== 'object' || body === null || !('messages' in body)) {
      return new Response(JSON.stringify({ error: "Request body must contain 'messages' field" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const validation = validateMessages((body as { messages: unknown }).messages);
    if (!validation.valid) {
      return new Response(JSON.stringify({ error: validation.error }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const messages = validation.messages!;
    const patientContext = (body as Record<string, unknown>).patientContext as Record<string, unknown> | undefined;
    const nearbyProviders = (body as Record<string, unknown>).nearbyProviders as unknown[] | undefined;

    // Swappable AI endpoint configuration
    // To use a custom proprietary model, set these env vars:
    //   CUSTOM_AI_ENDPOINT_URL  — full URL to your OpenAI-compatible completions API
    //   CUSTOM_AI_API_KEY       — API key for your custom endpoint
    //   CUSTOM_AI_MODEL         — model identifier (e.g. "imisi-med-llm-v1")
    const customEndpoint = Deno.env.get("CUSTOM_AI_ENDPOINT_URL");
    const customApiKey = Deno.env.get("CUSTOM_AI_API_KEY");
    const customModel = Deno.env.get("CUSTOM_AI_MODEL");

    const useCustomModel = customEndpoint && customApiKey;

    const aiEndpoint = useCustomModel
      ? customEndpoint
      : "https://ai.gateway.lovable.dev/v1/chat/completions";

    const aiApiKey = useCustomModel
      ? customApiKey
      : Deno.env.get("LOVABLE_API_KEY");

    const aiModel = useCustomModel
      ? (customModel || "default")
      : "google/gemini-3-flash-preview";

    if (!aiApiKey) throw new Error("No AI API key configured (set LOVABLE_API_KEY or CUSTOM_AI_API_KEY)");

    const systemPrompt = buildSystemPrompt(patientContext, nearbyProviders);

    console.log("Health assistant request | user:", user.id, "| model:", aiModel, "| endpoint:", useCustomModel ? "custom" : "lovable-gateway", "| messages:", messages.length);

    const response = await fetch(aiEndpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${aiApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: aiModel,
        messages: [
          { role: "system", content: systemPrompt },
          ...messages,
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limits exceeded, please try again later." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Service temporarily unavailable. Please try again later." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      return new Response(JSON.stringify({ error: "AI service error" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (error) {
    console.error("Health assistant error:", error);
    return new Response(JSON.stringify({ error: "An unexpected error occurred" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
