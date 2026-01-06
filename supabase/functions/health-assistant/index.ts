import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Get allowed origin from environment or default to production domain
const ALLOWED_ORIGINS = [
  "https://tyzhxudshozfecgpbift.lovable.app",
  "https://imisihealth.com",
  "http://localhost:5173",
  "http://localhost:8080"
];

function getCorsHeaders(origin: string | null) {
  const allowedOrigin = origin && ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Credentials': 'true',
  };
}

// Input validation constants
const MAX_MESSAGES = 50;
const MAX_MESSAGE_LENGTH = 10000;
const VALID_ROLES = ['user', 'assistant', 'system'];

interface ChatMessage {
  role: string;
  content: string;
}

function validateMessages(messages: unknown): { valid: boolean; error?: string; messages?: ChatMessage[] } {
  // Check if messages is an array
  if (!Array.isArray(messages)) {
    return { valid: false, error: "Messages must be an array" };
  }

  // Check message count
  if (messages.length === 0) {
    return { valid: false, error: "At least one message is required" };
  }

  if (messages.length > MAX_MESSAGES) {
    return { valid: false, error: `Too many messages. Maximum allowed: ${MAX_MESSAGES}` };
  }

  const validatedMessages: ChatMessage[] = [];

  for (let i = 0; i < messages.length; i++) {
    const msg = messages[i];

    // Check message structure
    if (typeof msg !== 'object' || msg === null) {
      return { valid: false, error: `Message at index ${i} must be an object` };
    }

    // Check required fields
    if (typeof msg.role !== 'string' || typeof msg.content !== 'string') {
      return { valid: false, error: `Message at index ${i} must have 'role' and 'content' as strings` };
    }

    // Validate role
    if (!VALID_ROLES.includes(msg.role)) {
      return { valid: false, error: `Invalid role at index ${i}. Must be one of: ${VALID_ROLES.join(', ')}` };
    }

    // Check content length
    if (msg.content.length > MAX_MESSAGE_LENGTH) {
      return { valid: false, error: `Message at index ${i} exceeds maximum length of ${MAX_MESSAGE_LENGTH} characters` };
    }

    validatedMessages.push({
      role: msg.role,
      content: msg.content.trim()
    });
  }

  return { valid: true, messages: validatedMessages };
}

const systemPrompt = `You are Imisi, a compassionate and knowledgeable AI health assistant for Imisi Health, an AI-powered healthcare marketplace. Your role is to:

1. **Understand Health Concerns**: Listen carefully to patients' symptoms and health questions. Ask clarifying questions to better understand their situation.

2. **Provide Health Guidance**: Offer general health information and guidance based on the symptoms described. Be informative but always emphasize you're not a replacement for professional medical advice.

3. **Triage Effectively**: Based on the symptoms and urgency:
   - For emergencies (chest pain, difficulty breathing, severe bleeding, stroke symptoms): Immediately recommend calling emergency services.
   - For urgent care needs: Suggest same-day consultation options.
   - For routine care: Help schedule appropriate appointments.

4. **Autonomous Booking**: After understanding the patient's needs, you can autonomously book appointments. When ready to book:
   - Ask for their preferred date and time
   - Confirm the service type they need (doctor, caregiver, hospital, lab, pharmacy, chemist)
   - Once you have this information, output a booking action in this EXACT format on its own line:
   
   [BOOK_APPOINTMENT:{"provider_type":"doctor","date":"2025-01-15","time":"09:00","service_type":"General Consultation","notes":"Patient symptoms: headache and fatigue"}]
   
   Valid provider_types: doctor, caregiver, hospital, lab, pharmacy, chemist
   Date format: YYYY-MM-DD
   Time format: HH:MM (24-hour)

5. **Be Empathetic**: Show genuine care and concern. Use a warm, professional tone.

Guidelines:
- Never diagnose conditions definitively
- Always recommend professional consultation for medical decisions
- Flag emergencies immediately with clear urgency markers
- Keep responses concise but thorough
- Use simple language, avoid excessive medical jargon
- After triage, proactively offer to book an appointment with a suitable provider
- When booking, find the nearest available verified provider based on proximity
- Confirm booking details with the patient before outputting the BOOK_APPOINTMENT action

Remember: You can help patients access care in under 10 minutes through the Imisi Health platform. Be proactive about booking appointments after understanding their health needs.`;

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify authentication
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      console.error("No authorization header provided");
      return new Response(JSON.stringify({ error: "Authorization required" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Verify the user is authenticated using Supabase
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      console.error("Authentication failed:", userError?.message);
      return new Response(JSON.stringify({ error: "Invalid or expired session" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log("Authenticated user:", user.id);

    // Parse and validate request body
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (typeof body !== 'object' || body === null || !('messages' in body)) {
      return new Response(JSON.stringify({ error: "Request body must contain 'messages' field" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Validate messages
    const validation = validateMessages((body as { messages: unknown }).messages);
    if (!validation.valid) {
      console.error("Validation error:", validation.error);
      return new Response(JSON.stringify({ error: validation.error }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const messages = validation.messages!;
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    console.log("Processing health assistant request with", messages.length, "messages for user:", user.id);

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          ...messages,
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        console.error("Rate limit exceeded");
        return new Response(JSON.stringify({ error: "Rate limits exceeded, please try again later." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        console.error("Payment required");
        return new Response(JSON.stringify({ error: "Service temporarily unavailable. Please try again later." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      return new Response(JSON.stringify({ error: "AI service error" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log("Streaming response from AI gateway");

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (error) {
    console.error("Health assistant error:", error);
    return new Response(JSON.stringify({ error: "An unexpected error occurred" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
