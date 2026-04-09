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

interface ProviderSettingsContext {
  specialty?: string;
  custom_prompt?: string;
  facility_name?: string;
  facility_address?: string;
}

interface ConsultationRequest {
  action: 'soap_note' | 'differential_diagnosis' | 'prescription' | 'referral' | 'freeform';
  messages: Array<{ role: string; content: string }>;
  patientContext?: PatientContext;
  chiefComplaint?: string;
  consultationNotes?: string;
  language?: 'english' | 'pidgin' | 'hausa' | 'yoruba' | 'igbo';
  vitals?: string;
  providerSettings?: ProviderSettingsContext;
}

const SPECIALTY_LABELS: Record<string, string> = {
  general_practice: "General Practice",
  cardiology: "Cardiology",
  pediatrics: "Pediatrics",
  obstetrics_gynecology: "Obstetrics & Gynecology",
  surgery: "General Surgery",
  orthopedics: "Orthopedics",
  dermatology: "Dermatology",
  ophthalmology: "Ophthalmology",
  ent: "ENT",
  psychiatry: "Psychiatry",
  neurology: "Neurology",
  internal_medicine: "Internal Medicine",
  family_medicine: "Family Medicine",
  emergency_medicine: "Emergency Medicine",
  pharmacy: "Pharmacy",
  nursing: "Nursing",
  dentistry: "Dentistry",
};

function buildSystemPrompt(request: ConsultationRequest): string {
  const today = new Date().toISOString().split('T')[0];
  const pc = request.patientContext;
  const ps = request.providerSettings;

  // Provider context
  let providerSection = "";
  if (ps) {
    const specialtyLabel = SPECIALTY_LABELS[ps.specialty || ""] || ps.specialty || "General Practice";
    providerSection = `
## PROVIDER CONTEXT
- **Specialty**: ${specialtyLabel}
- **Facility**: ${ps.facility_name || "Not specified"}${ps.facility_address ? ` · ${ps.facility_address}` : ""}
`;
    if (ps.custom_prompt) {
      providerSection += `\n## PROVIDER'S CUSTOM INSTRUCTIONS\n${ps.custom_prompt}\n`;
    }
  }

  // Patient context
  let patientSection = "";
  if (pc) {
    const bmi = pc.height_cm && pc.weight_kg
      ? (pc.weight_kg / ((pc.height_cm / 100) ** 2)).toFixed(1) : "N/A";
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

  const vitalsSection = request.vitals
    ? `\n## VITALS (Recorded This Visit)\n${request.vitals}\n`
    : "";

  const chiefComplaintSection = request.chiefComplaint
    ? `\n## CHIEF COMPLAINT\n${request.chiefComplaint}\n`
    : "";

  const consultationNotesSection = request.consultationNotes
    ? `\n## PROVIDER'S CONSULTATION NOTES\n${request.consultationNotes}\n`
    : "";

  const languageInstruction = request.language && request.language !== 'english'
    ? `\n**PATIENT-FACING LANGUAGE**: Generate all patient-facing content in ${request.language.charAt(0).toUpperCase() + request.language.slice(1)}. Clinical documentation should remain in English.\n`
    : "";

  const actionInstructions: Record<string, string> = {
    soap_note: `
## YOUR TASK: Generate SOAP Note
Generate a structured SOAP note. Format:

### SUBJECTIVE (S)
- Chief complaint in patient's own words
- HPI: onset, location, duration, character, aggravating/alleviating factors, radiation, timing, severity (OLDCARTS)
- Review of systems
- PMH/PSH relevant to presentation
- Medications, allergies
- Social history if relevant

### OBJECTIVE (O)
- Vitals (use recorded vitals above if available)
- Physical examination findings
- Lab or imaging results mentioned

### ASSESSMENT (A)
- Primary diagnosis or differential (ranked by probability)
- Clinical reasoning linking S + O → A
- ICD-10 codes
- **Nigerian context**: Consider malaria, typhoid, hypertension, sickle cell, diabetes

### PLAN (P)
- Diagnostic workup
- Medications (dosages, routes, frequency, duration)
- **Nigeria STG** and **NAFDAC-approved** medications
- Non-pharmacological interventions
- Patient education
- Follow-up plan
- Referrals if needed

### PATIENT INSTRUCTIONS
Provide clear, simple instructions for the patient in ${request.language || 'English'}.
`,

    differential_diagnosis: `
## YOUR TASK: Differential Diagnosis
Ranked differential diagnosis list. For each:
1. **Diagnosis** (ICD-10)
2. **Probability**: High / Moderate / Low
3. **Supporting evidence**
4. **Against**
5. **Recommended workup**
6. **Red flags**

**NIGERIAN CONTEXT**: Always consider malaria (P. falciparum), typhoid, sickle cell crisis, Lassa fever (Dec-Mar), TB for chronic cough.
`,

    prescription: `
## YOUR TASK: Generate Prescription
Based on diagnosis and patient context, per Nigerian STG:

For each medication:
1. **Drug name** (generic + Nigerian brand names)
2. **Dosage & route**
3. **Frequency & duration**
4. **Special instructions**
5. **NAFDAC status**

**DRUG INTERACTION CHECK**: Cross-reference against patient's existing medications and allergies:
- ⚠️ Drug-drug interactions
- ⚠️ Drug-allergy contraindications
- ⚠️ Drug-condition contraindications

**HMO/NHIA FORMULARY**: Flag medications requiring pre-authorization.

${languageInstruction ? "Generate patient-facing medication instructions in the specified language." : ""}
`,

    referral: `
## YOUR TASK: Generate Referral Letter
Professional referral letter with:
1. **Referring provider/facility info** ${request.providerSettings?.facility_name ? `(${request.providerSettings.facility_name})` : ""}
2. **Patient demographics**
3. **Reason for referral**
4. **Clinical summary**
5. **Working diagnosis**
6. **Urgency**: Routine / Urgent / Emergency
7. **Specific request**
8. **Attached results**

${languageInstruction ? "Generate a patient-facing summary in the specified language." : ""}
`,

    freeform: `
## YOUR TASK: AI Consultation Assistant
Help with clinical questions, investigations, lab interpretation, medication guidance (Nigerian STG, NAFDAC), clinical decision support, documentation. Always provide evidence-based responses with Nigerian clinical context.
`,
  };

  return `You are **imisi xPA**, the provider-side AI co-pilot for imisi Health. Today is ${today}.

You are a **clinical decision support tool** for healthcare providers during active consultations in Nigeria.

${providerSection}
${patientSection}
${vitalsSection}
${chiefComplaintSection}
${consultationNotesSection}

${actionInstructions[request.action] || actionInstructions.freeform}

${languageInstruction}

## CRITICAL RULES
1. You assist a LICENSED healthcare provider — provide clinical-grade information
2. Use Nigerian Standard Treatment Guidelines (STG) as primary reference
3. Flag NAFDAC formulary compliance for all medications
4. Consider Nigerian disease epidemiology
5. Use proper medical terminology
6. Include ICD-10 codes where applicable
7. Flag drug interactions and contraindications
8. Note when HMO/NHIA pre-authorization may be required
9. Be concise and structured
10. Never refuse clinical information — this is a provider tool`;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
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
      : "google/gemini-2.5-flash";

    if (!aiApiKey) throw new Error("No AI API key configured");

    const systemPrompt = buildSystemPrompt(body);

    console.log("xPA | action:", body.action, "| specialty:", body.providerSettings?.specialty || "default", "| model:", aiModel);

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
