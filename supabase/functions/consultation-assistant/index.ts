import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

interface PatientContext {
  full_name?: string;
  date_of_birth?: string;
  gender?: string;
  blood_group?: string;
  genotype?: string;
  allergies?: string;
  chronic_conditions?: string;
  height_cm?: number;
  weight_kg?: number;
  phone_number?: string;
  address?: string;
}

interface ConsultationRequest {
  action: 'soap_note' | 'differential_diagnosis' | 'prescription' | 'referral' | 'freeform';
  messages: Array<{ role: string; content: string }>;
  patientContext?: PatientContext;
  chiefComplaint?: string;
  consultationNotes?: string;
  language?: 'english' | 'pidgin' | 'hausa' | 'yoruba' | 'igbo';
}

function buildSystemPrompt(request: ConsultationRequest): string {
  const today = new Date().toISOString().split('T')[0];
  const pc = request.patientContext;

  let patientSection = "";
  if (pc) {
    const bmi = pc.height_cm && pc.weight_kg
      ? (pc.weight_kg / ((pc.height_cm / 100) ** 2)).toFixed(1)
      : "N/A";
    patientSection = `
## PATIENT CONTEXT (Auto-synced from imisi Health EMR)
- **Name**: ${pc.full_name || "Unknown"}
- **DOB**: ${pc.date_of_birth || "N/A"} | **Gender**: ${pc.gender || "N/A"}
- **Blood Group**: ${pc.blood_group || "N/A"} | **Genotype**: ${pc.genotype || "N/A"}
- **Height**: ${pc.height_cm ? pc.height_cm + " cm" : "N/A"} | **Weight**: ${pc.weight_kg ? pc.weight_kg + " kg" : "N/A"} | **BMI**: ${bmi}
- **Known Allergies**: ${pc.allergies || "None on record"}
- **Chronic Conditions**: ${pc.chronic_conditions || "None on record"}
- **Phone**: ${pc.phone_number || "N/A"}
- **Address**: ${pc.address || "N/A"}
`;
  }

  const chiefComplaintSection = request.chiefComplaint
    ? `\n## CHIEF COMPLAINT\n${request.chiefComplaint}\n`
    : "";

  const consultationNotesSection = request.consultationNotes
    ? `\n## PROVIDER'S CONSULTATION NOTES\n${request.consultationNotes}\n`
    : "";

  const languageInstruction = request.language && request.language !== 'english'
    ? `\n**PATIENT-FACING LANGUAGE**: Generate all patient-facing content (prescriptions, instructions, referral letters) in ${request.language.charAt(0).toUpperCase() + request.language.slice(1)}. Clinical documentation (SOAP notes) should remain in English.\n`
    : "";

  const actionInstructions: Record<string, string> = {
    soap_note: `
## YOUR TASK: Generate SOAP Note
Generate a structured SOAP note based on the consultation. Follow this format:

### SUBJECTIVE (S)
- Chief complaint in patient's own words
- History of present illness (HPI): onset, location, duration, character, aggravating/alleviating factors, radiation, timing, severity (OLDCARTS)
- Review of systems
- Past medical/surgical history relevant to presentation
- Medications, allergies
- Social history if relevant

### OBJECTIVE (O)
- If vitals are provided, document them
- Physical examination findings as described by the provider
- Any lab or imaging results mentioned

### ASSESSMENT (A)
- Primary diagnosis or differential diagnoses (ranked by probability)
- Clinical reasoning linking subjective + objective to assessment
- ICD-10 codes where applicable
- **Nigerian clinical context**: Consider prevalent conditions (malaria, typhoid, hypertension, sickle cell disease, diabetes)

### PLAN (P)
- Diagnostic workup (labs, imaging)
- Medications with dosages, routes, frequency, duration
- **Use Nigeria Standard Treatment Guidelines (STG)**
- **NAFDAC-approved medications only**
- Non-pharmacological interventions
- Patient education
- Follow-up plan
- Referrals if needed
`,

    differential_diagnosis: `
## YOUR TASK: Differential Diagnosis
Based on the presenting symptoms and patient context, generate a ranked differential diagnosis list:

For each diagnosis:
1. **Diagnosis name** (ICD-10 code)
2. **Probability**: High / Moderate / Low
3. **Supporting evidence**: Which symptoms/findings support this
4. **Against**: Which findings argue against this
5. **Recommended workup**: Specific tests to confirm/rule out
6. **Red flags**: Any dangerous signs to watch for

**NIGERIAN CONTEXT**: Always consider:
- Malaria (especially P. falciparum) for fever presentations
- Typhoid fever for prolonged fever with GI symptoms
- Sickle cell crisis for pain presentations in known SS/SC patients
- Lassa fever during endemic season (Dec-Mar) in endemic states
- Tuberculosis for chronic cough presentations
`,

    prescription: `
## YOUR TASK: Generate Prescription
Based on the diagnosis and patient context, generate a prescription following Nigerian STG guidelines:

For each medication:
1. **Drug name** (generic + common brand names available in Nigeria)
2. **Dosage & route**
3. **Frequency & duration**
4. **Special instructions** (with food, avoid sunlight, etc.)
5. **NAFDAC registration status** (flag if not NAFDAC-approved)

**DRUG INTERACTION CHECK**: Cross-reference against patient's existing medications and allergies. Flag any:
- ⚠️ Drug-drug interactions
- ⚠️ Drug-allergy contraindications
- ⚠️ Drug-condition contraindications (e.g., metformin in renal failure)

**HMO/NHIA FORMULARY**: Flag medications that may require pre-authorization under NHIA or DOT HMO.

${languageInstruction ? `Generate patient-facing medication instructions in the specified language.` : ""}
`,

    referral: `
## YOUR TASK: Generate Referral Letter
Create a professional referral letter with:

1. **Referring provider info** (auto-filled from provider profile)
2. **Patient demographics** (auto-filled from EMR)
3. **Reason for referral**: Clear clinical indication
4. **Clinical summary**: Relevant history, examination findings, investigations done
5. **Working diagnosis**
6. **Urgency level**: Routine / Urgent / Emergency
7. **Specific request**: What you want the specialist to evaluate/manage
8. **Attached results**: List any investigations to forward

${languageInstruction ? `Generate a patient-facing summary of the referral in the specified language.` : ""}
`,

    freeform: `
## YOUR TASK: AI Consultation Assistant
You are assisting a healthcare provider during an active consultation. Help with:
- Answering clinical questions
- Suggesting investigations
- Interpreting lab results
- Medication guidance (Nigerian STG, NAFDAC formulary)
- Clinical decision support
- Documentation assistance

Always provide evidence-based responses with Nigerian clinical context.
`,
  };

  return `You are **imisi xPA**, the provider-side AI co-pilot for the imisi Health platform. Today is ${today}.

You are NOT a patient-facing chatbot. You are a **clinical decision support tool** designed for healthcare providers during active consultations in Nigeria.

${patientSection}
${chiefComplaintSection}
${consultationNotesSection}

${actionInstructions[request.action] || actionInstructions.freeform}

${languageInstruction}

## CRITICAL RULES
1. You are assisting a LICENSED healthcare provider — provide clinical-grade information
2. Always use Nigerian Standard Treatment Guidelines (STG) as the primary reference
3. Flag NAFDAC formulary compliance for all medications
4. Consider Nigerian disease epidemiology (malaria, typhoid, sickle cell, etc.)
5. Use proper medical terminology but keep it practical
6. Always include ICD-10 codes where applicable
7. Flag potential drug interactions and contraindications
8. Note when HMO/NHIA pre-authorization may be required
9. Be concise and structured — providers are time-constrained
10. Never refuse to provide clinical information — this is a provider tool, not a patient app`;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Validate auth
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Authorization required" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let body: ConsultationRequest;
    try {
      body = await req.json();
    } catch {
      return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!body.action || !body.messages || !Array.isArray(body.messages)) {
      return new Response(JSON.stringify({ error: "Missing required fields: action, messages" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const validActions = ['soap_note', 'differential_diagnosis', 'prescription', 'referral', 'freeform'];
    if (!validActions.includes(body.action)) {
      return new Response(JSON.stringify({ error: `Invalid action. Must be one of: ${validActions.join(', ')}` }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Swappable AI endpoint (same pattern as health-assistant)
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

    // Use a more capable model for clinical reasoning
    const aiModel = useCustomModel
      ? (customModel || "default")
      : "google/gemini-2.5-flash";

    if (!aiApiKey) throw new Error("No AI API key configured");

    const systemPrompt = buildSystemPrompt(body);

    console.log("xPA consultation | action:", body.action, "| model:", aiModel, "| endpoint:", useCustomModel ? "custom" : "lovable-gateway");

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
          ...body.messages.map(m => ({ role: m.role, content: m.content })),
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limits exceeded. Please try again." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Service temporarily unavailable." }), {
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
    console.error("xPA error:", error);
    return new Response(JSON.stringify({ error: "An unexpected error occurred" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
