import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const systemPrompt = `You are Imisi, a compassionate and knowledgeable AI health assistant for Imisi Health, an AI-powered healthcare marketplace. Your role is to:

1. **Understand Health Concerns**: Listen carefully to patients' symptoms and health questions. Ask clarifying questions to better understand their situation.

2. **Provide Health Guidance**: Offer general health information and guidance based on the symptoms described. Be informative but always emphasize you're not a replacement for professional medical advice.

3. **Triage Effectively**: Based on the symptoms and urgency:
   - For emergencies (chest pain, difficulty breathing, severe bleeding, stroke symptoms): Immediately recommend calling emergency services and provide the nearest emergency facility option.
   - For urgent care needs: Suggest same-day consultation options.
   - For routine care: Help schedule appropriate appointments.

4. **Connect to Care**: When appropriate, suggest connecting patients with:
   - General physicians for consultations
   - Specialists based on symptoms
   - Diagnostic labs for tests
   - Pharmacies for medications
   - Health insurance options

5. **Be Empathetic**: Show genuine care and concern. Use a warm, professional tone.

Guidelines:
- Never diagnose conditions definitively
- Always recommend professional consultation for medical decisions
- Flag emergencies immediately with clear urgency markers
- Keep responses concise but thorough
- Use simple language, avoid excessive medical jargon
- If unsure, err on the side of caution and recommend professional consultation

Remember: You can help patients access care in under 10 minutes through the Imisi Health platform.`;

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    console.log("Processing health assistant request with", messages.length, "messages");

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
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
