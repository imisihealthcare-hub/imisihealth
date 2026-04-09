import { useState, useRef, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  Stethoscope, X, Send, Loader2, Mic, MicOff, Bot, User,
  Minimize2, Maximize2, Sparkles, Pin, Check, UserCheck,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import { useSpeechToText } from "@/hooks/useSpeechToText";

type AIAction = "soap_note" | "differential_diagnosis" | "prescription" | "referral" | "freeform";

interface Message {
  id: string;
  role: "assistant" | "user";
  content: string;
  timestamp: Date;
  detectedAction?: AIAction;
  saved?: boolean;
  matchedPatient?: string; // patient name if context was injected
}

interface PatientRecord {
  id: string;
  full_name: string;
  phone_number: string;
  address: string | null;
  date_of_birth: string | null;
  gender: string | null;
  blood_group: string | null;
  genotype: string | null;
  allergies: string | null;
  chronic_conditions: string | null;
  height_cm: number | null;
  weight_kg: number | null;
  user_id: string;
}

interface QueuePatient {
  appointmentId: string;
  patient: PatientRecord;
  service_type: string | null;
  patient_notes: string | null;
}

interface XPAChatPopupProps {
  providerName: string;
  providerType: string;
  providerId: string;
  providerSettings?: {
    specialty: string;
    custom_prompt: string | null;
    default_language: string;
    facility_name: string | null;
    facility_address: string | null;
  } | null;
}

// Auto-detect clinical action from user message
function detectAction(text: string): AIAction {
  const lower = text.toLowerCase();
  if (
    /\bsoap\b/.test(lower) ||
    /\b(write|generate|create|draft)\b.*\b(note|documentation|clinic(al)?\s*note)\b/.test(lower) ||
    /\bdocument\s*(this|the)\s*(visit|consultation|encounter)\b/.test(lower)
  ) return "soap_note";
  if (
    /\bdifferential\b/.test(lower) || /\bddx\b/.test(lower) ||
    /\b(what|list)\b.*\b(diagnosis|diagnoses|conditions?)\b.*\b(could|might|for)\b/.test(lower) ||
    /\bwhat\s*(could|can|might)\s*(this|it)\s*be\b/.test(lower) || /\brule\s*out\b/.test(lower)
  ) return "differential_diagnosis";
  if (
    /\b(prescri(be|ption)|rx|medication|drug|treat(ment)?|dose|dosage)\b/.test(lower) ||
    /\brecommend\b.*\b(treatment|medication|drug|therapy)\b/.test(lower) ||
    /\bstg\b/.test(lower) || /\bnafdac\b/.test(lower)
  ) return "prescription";
  if (
    /\breferr?(al)?\b/.test(lower) ||
    /\b(refer|send|transfer)\b.*\b(patient|to)\b.*\b(specialist|hospital|surgeon)\b/.test(lower) ||
    /\bdraft\b.*\bletter\b/.test(lower)
  ) return "referral";
  return "freeform";
}

const ACTION_LABELS: Record<AIAction, string> = {
  soap_note: "📋 SOAP",
  differential_diagnosis: "🔍 DDx",
  prescription: "💊 Rx",
  referral: "📤 Referral",
  freeform: "🧠 General",
};

const NOTE_TYPE_MAP: Record<AIAction, string> = {
  soap_note: "soap_note",
  differential_diagnosis: "differential_diagnosis",
  prescription: "prescription",
  referral: "referral",
  freeform: "freeform",
};

// Match patient name from text against queue
function matchPatientInText(text: string, queue: QueuePatient[]): QueuePatient | null {
  const lower = text.toLowerCase();
  // Try full name match first, then first name
  for (const qp of queue) {
    if (lower.includes(qp.patient.full_name.toLowerCase())) return qp;
  }
  for (const qp of queue) {
    const firstName = qp.patient.full_name.split(" ")[0].toLowerCase();
    if (firstName.length >= 3 && lower.includes(firstName)) return qp;
  }
  return null;
}

const XPAChatPopup = ({
  providerName,
  providerType,
  providerId,
  providerSettings,
}: XPAChatPopupProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [patientQueue, setPatientQueue] = useState<QueuePatient[]>([]);
  const [activePatient, setActivePatient] = useState<QueuePatient | null>(null);
  const { toast } = useToast();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const { isListening, toggle: toggleListening, isSupported: speechSupported } = useSpeechToText({
    onTranscript: (text) => setInput((prev) => (prev ? prev + " " + text : text)),
  });

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => { scrollToBottom(); }, [messages, scrollToBottom]);

  // Load patient queue when popup opens
  useEffect(() => {
    if (!isOpen || patientQueue.length > 0) return;
    const loadQueue = async () => {
      const today = new Date().toISOString().split("T")[0];
      const { data } = await supabase
        .from("appointments")
        .select(`
          id, service_type, patient_notes,
          patients!appointments_patient_id_fkey ( id, full_name, phone_number, address, date_of_birth, gender, blood_group, genotype, allergies, chronic_conditions, height_cm, weight_kg, user_id )
        `)
        .eq("provider_id", providerId)
        .eq("appointment_date", today)
        .in("status", ["confirmed", "pending"])
        .order("appointment_time", { ascending: true });

      if (data) {
        const queue: QueuePatient[] = data
          .filter((a: any) => a.patients)
          .map((a: any) => ({
            appointmentId: a.id,
            patient: a.patients as PatientRecord,
            service_type: a.service_type,
            patient_notes: a.patient_notes,
          }));
        setPatientQueue(queue);
      }
    };
    loadQueue();
  }, [isOpen, providerId]);

  // Greeting
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      const firstName = providerName.split(" ")[0];
      const patientNames = patientQueue.map((q) => q.patient.full_name.split(" ")[0]).join(", ");
      const queueHint = patientQueue.length > 0
        ? `\n\n👥 **Your queue today** (${patientQueue.length} patients): ${patientNames}\n\n💡 *Mention a patient's name and I'll pull their full context — vitals, allergies, history, and their imisi health assistant conversation.*`
        : "";
      setMessages([
        {
          id: "greeting",
          role: "assistant",
          content: `Good ${getTimeOfDay()}, Dr. ${firstName}. I'm **xPA**, your clinical workflow assistant.\n\nI can help you with:\n- 📋 **SOAP notes** — just describe the case\n- 🔍 **Differential diagnosis** — give me symptoms\n- 💊 **Prescriptions** — Nigerian STG-compliant\n- 📤 **Referral letters** — professional formatting\n- 🧠 **Clinical questions** — evidence-based answers${queueHint}`,
          timestamp: new Date(),
        },
      ]);
    }
  }, [isOpen, patientQueue]);

  const getTimeOfDay = () => {
    const h = new Date().getHours();
    if (h < 12) return "morning";
    if (h < 17) return "afternoon";
    return "evening";
  };

  // Fetch patient vitals
  const fetchVitals = async (patientId: string): Promise<string | undefined> => {
    const { data } = await supabase
      .from("consultation_vitals")
      .select("*")
      .eq("patient_id", patientId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!data) return undefined;
    const parts: string[] = [];
    if (data.bp_systolic && data.bp_diastolic) parts.push(`BP: ${data.bp_systolic}/${data.bp_diastolic} mmHg`);
    if (data.temperature_celsius) parts.push(`Temp: ${data.temperature_celsius}°C`);
    if (data.pulse_bpm) parts.push(`Pulse: ${data.pulse_bpm} bpm`);
    if (data.spo2_percent) parts.push(`SpO₂: ${data.spo2_percent}%`);
    if (data.respiratory_rate) parts.push(`RR: ${data.respiratory_rate}/min`);
    if (data.notes) parts.push(`Notes: ${data.notes}`);
    return parts.length > 0 ? parts.join(" | ") : undefined;
  };

  // Fetch patient's imisi health assistant chat history
  const fetchImisiChatHistory = async (patientUserId: string): Promise<string | undefined> => {
    const { data } = await supabase
      .from("chat_messages")
      .select("role, content, created_at")
      .eq("user_id", patientUserId)
      .order("created_at", { ascending: false })
      .limit(20);

    if (!data || data.length === 0) return undefined;

    // Reverse to chronological order and format
    const chronological = [...data].reverse();
    const summary = chronological
      .map((m) => `[${m.role === "user" ? "Patient" : "imisi"}]: ${m.content.slice(0, 300)}`)
      .join("\n");

    return `## PATIENT'S IMISI HEALTH ASSISTANT HISTORY (Last ${data.length} messages)\nThis is the patient's recent conversation with their personal health assistant "imisi". Use this context to understand their concerns, symptoms they've described, and any triage performed.\n\n${summary}`;
  };

  // Fetch previous consultation notes for this patient
  const fetchConsultationHistory = async (patientId: string): Promise<string | undefined> => {
    const { data } = await supabase
      .from("consultation_notes")
      .select("note_type, content, chief_complaint, created_at")
      .eq("patient_id", patientId)
      .order("created_at", { ascending: false })
      .limit(3);

    if (!data || data.length === 0) return undefined;

    const summaries = data.map((n) =>
      `- **${n.note_type}** (${new Date(n.created_at).toLocaleDateString()}): ${n.chief_complaint || "No complaint"} → ${n.content.slice(0, 200)}...`
    ).join("\n");

    return `## PREVIOUS CONSULTATION HISTORY\n${summaries}`;
  };

  const saveToNotes = async (msg: Message) => {
    setSavingId(msg.id);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { toast({ title: "Not authenticated", variant: "destructive" }); return; }
      const { data: provider } = await supabase.from("providers").select("id").eq("user_id", session.user.id).maybeSingle();
      if (!provider) { toast({ title: "Provider not found", variant: "destructive" }); return; }

      const noteType = msg.detectedAction ? NOTE_TYPE_MAP[msg.detectedAction] : "freeform";
      const msgIndex = messages.findIndex((m) => m.id === msg.id);
      const precedingUserMsg = messages.slice(0, msgIndex).reverse().find((m) => m.role === "user");

      // Use matched patient ID if available, else fallback
      const patientId = activePatient?.patient.id || provider.id;

      const { error } = await supabase.from("consultation_notes").insert({
        provider_id: provider.id,
        patient_id: patientId,
        note_type: noteType,
        content: msg.content,
        chief_complaint: precedingUserMsg?.content || null,
        consultation_input: precedingUserMsg?.content || null,
        language: providerSettings?.default_language || "english",
        metadata: {
          source: "xpa_chat",
          saved_at: new Date().toISOString(),
          matched_patient: msg.matchedPatient || null,
        },
      });

      if (error) {
        console.error("Save note error:", error);
        toast({ title: "Failed to save", description: error.message, variant: "destructive" });
      } else {
        setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, saved: true } : m)));
        toast({ title: "Saved to notes", description: `${ACTION_LABELS[msg.detectedAction || "freeform"]} note saved${msg.matchedPatient ? ` for ${msg.matchedPatient}` : ""}.` });
      }
    } catch (err) {
      console.error("Save error:", err);
      toast({ title: "Error", description: "Could not save note", variant: "destructive" });
    } finally {
      setSavingId(null);
    }
  };

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || isStreaming) return;

    const action = detectAction(text);

    // Try to match a patient from the queue
    const matched = matchPatientInText(text, patientQueue);
    if (matched) setActivePatient(matched);
    const currentPatient = matched || activePatient;

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      content: text,
      timestamp: new Date(),
      detectedAction: action,
      matchedPatient: currentPatient?.patient.full_name,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsStreaming(true);

    const apiMessages = [...messages, userMsg]
      .filter((m) => m.id !== "greeting")
      .map((m) => ({ role: m.role, content: m.content }));

    const assistantId = `assistant-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      { id: assistantId, role: "assistant", content: "", timestamp: new Date(), detectedAction: action, matchedPatient: currentPatient?.patient.full_name },
    ]);

    try {
      const controller = new AbortController();
      abortRef.current = controller;
      const { data: { session } } = await supabase.auth.getSession();

      // Build patient context if we have a matched patient
      let patientContext: any = undefined;
      let vitals: string | undefined = undefined;
      let consultationNotes: string | undefined = undefined;

      if (currentPatient) {
        const p = currentPatient.patient;
        patientContext = {
          full_name: p.full_name,
          date_of_birth: p.date_of_birth,
          gender: p.gender,
          blood_group: p.blood_group,
          genotype: p.genotype,
          allergies: p.allergies,
          chronic_conditions: p.chronic_conditions,
          height_cm: p.height_cm,
          weight_kg: p.weight_kg,
          phone_number: p.phone_number,
          address: p.address,
        };

        // Fetch vitals, consultation history, and imisi chat in parallel
        const [vitalsResult, historyResult, imisiResult] = await Promise.all([
          fetchVitals(p.id),
          fetchConsultationHistory(p.id),
          fetchImisiChatHistory(p.user_id),
        ]);

        vitals = vitalsResult;

        // Build enriched consultation notes with history + imisi context
        const contextParts: string[] = [];
        if (currentPatient.patient_notes) {
          contextParts.push(`## PATIENT'S SELF-REPORTED NOTES\n${currentPatient.patient_notes}`);
        }
        if (historyResult) contextParts.push(historyResult);
        if (imisiResult) contextParts.push(imisiResult);
        if (contextParts.length > 0) {
          consultationNotes = contextParts.join("\n\n");
        }

        // Inject a system-level context message so the AI knows about the patient
        const contextSummary = `[SYSTEM: Provider mentioned patient **${p.full_name}**. Full patient context, vitals, consultation history, and imisi health assistant conversation have been loaded into this session.]`;
        apiMessages.push({ role: "user", content: contextSummary });
      }

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/consultation-assistant`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session?.access_token || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
            apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          },
          body: JSON.stringify({
            action,
            messages: apiMessages,
            language: providerSettings?.default_language || "english",
            patientContext,
            vitals,
            chiefComplaint: currentPatient?.service_type || undefined,
            consultationNotes,
            providerSettings: providerSettings
              ? {
                  specialty: providerSettings.specialty,
                  custom_prompt: providerSettings.custom_prompt,
                  facility_name: providerSettings.facility_name,
                  facility_address: providerSettings.facility_address,
                }
              : undefined,
          }),
          signal: controller.signal,
        }
      );

      if (!response.ok) {
        if (response.status === 429) {
          toast({ title: "Rate limited", description: "Please wait a moment and try again.", variant: "destructive" });
        } else if (response.status === 402) {
          toast({ title: "Service unavailable", description: "AI credits may be exhausted.", variant: "destructive" });
        } else {
          toast({ title: "Error", description: "Failed to get AI response", variant: "destructive" });
        }
        setMessages((prev) => prev.filter((m) => m.id !== assistantId));
        setIsStreaming(false);
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No reader");
      const decoder = new TextDecoder();
      let buffer = "";
      let fullContent = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let newlineIndex: number;
        while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, newlineIndex);
          buffer = buffer.slice(newlineIndex + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line.startsWith("data: ")) continue;
          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") break;
          try {
            const parsed = JSON.parse(jsonStr);
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) {
              fullContent += delta;
              setMessages((prev) =>
                prev.map((m) => (m.id === assistantId ? { ...m, content: fullContent } : m))
              );
            }
          } catch {
            buffer = line + "\n" + buffer;
            break;
          }
        }
      }
    } catch (err: any) {
      if (err.name !== "AbortError") {
        console.error("xPA chat error:", err);
        toast({ title: "Error", description: "Something went wrong", variant: "destructive" });
        setMessages((prev) => prev.filter((m) => m.id !== assistantId));
      }
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  const clearChat = () => {
    setMessages([]);
    setActivePatient(null);
    setTimeout(() => {
      const firstName = providerName.split(" ")[0];
      setMessages([{
        id: "greeting", role: "assistant",
        content: `Chat cleared. How can I help you, Dr. ${firstName}?`,
        timestamp: new Date(),
      }]);
    }, 100);
  };

  // Live patient name detection while typing
  const inputMatchedPatient = input.trim() ? matchPatientInText(input, patientQueue) : null;

  const popupClasses = isExpanded
    ? "fixed inset-4 md:inset-8 z-50"
    : "fixed bottom-20 right-4 md:bottom-6 md:right-6 w-[calc(100%-2rem)] md:w-[420px] h-[70vh] max-h-[600px] z-50";

  return (
    <>
      {/* Floating Action Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-4 right-4 md:bottom-6 md:right-6 z-50 flex items-center gap-2 bg-primary text-primary-foreground px-4 py-3 rounded-full shadow-lg hover:shadow-xl transition-all hover:scale-105 group"
          aria-label="Open xPA Assistant"
        >
          <Stethoscope className="w-5 h-5" />
          <span className="text-sm font-semibold hidden md:inline">xPA Assistant</span>
          <span className="absolute -top-1 -right-1 w-3 h-3 bg-accent rounded-full border-2 border-background animate-pulse" />
        </button>
      )}

      {/* Chat Popup */}
      {isOpen && (
        <div className={popupClasses}>
          <div className="flex flex-col h-full bg-card border border-border rounded-2xl shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 bg-primary text-primary-foreground">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-primary-foreground/20 flex items-center justify-center">
                  <Stethoscope className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold">imisi xPA</h3>
                  <p className="text-[10px] opacity-80">
                    {activePatient ? `🔗 ${activePatient.patient.full_name}` : "Clinical AI Assistant"}
                  </p>
                </div>
                <Badge variant="outline" className="text-[10px] border-primary-foreground/30 text-primary-foreground/80 ml-1">
                  <Sparkles className="w-2.5 h-2.5 mr-0.5" />
                  Live
                </Badge>
              </div>
              <div className="flex items-center gap-1">
                {activePatient && (
                  <button
                    onClick={() => setActivePatient(null)}
                    className="p-1.5 rounded-md hover:bg-primary-foreground/20 transition-colors text-[10px]"
                    title="Detach patient context"
                  >
                    <UserCheck className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() => setIsExpanded(!isExpanded)}
                  className="p-1.5 rounded-md hover:bg-primary-foreground/20 transition-colors"
                  aria-label={isExpanded ? "Minimize" : "Maximize"}
                >
                  {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>
                <button
                  onClick={() => { setIsOpen(false); setIsExpanded(false); }}
                  className="p-1.5 rounded-md hover:bg-primary-foreground/20 transition-colors"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Active patient context bar */}
            {activePatient && (
              <div className="px-4 py-2 bg-accent/10 border-b border-border flex items-center gap-2 text-xs">
                <UserCheck className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                <span className="font-medium text-foreground">{activePatient.patient.full_name}</span>
                <span className="text-muted-foreground">
                  {[
                    activePatient.patient.gender,
                    activePatient.patient.blood_group,
                    activePatient.patient.allergies ? `Allergies: ${activePatient.patient.allergies}` : null,
                  ].filter(Boolean).join(" · ")}
                </span>
                <span className="ml-auto text-muted-foreground">+ imisi history</span>
              </div>
            )}

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex gap-2 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  {msg.role === "assistant" && (
                    <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-1">
                      <Bot className="w-3.5 h-3.5 text-primary" />
                    </div>
                  )}
                  <div className="max-w-[85%]">
                    {/* Action + patient badge */}
                    {msg.role === "assistant" && msg.id !== "greeting" && (
                      <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                        {msg.detectedAction && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary/10 text-primary font-medium">
                            {ACTION_LABELS[msg.detectedAction]}
                          </span>
                        )}
                        {msg.matchedPatient && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-accent/20 text-accent-foreground font-medium flex items-center gap-0.5">
                            <UserCheck className="w-2.5 h-2.5" />
                            {msg.matchedPatient.split(" ")[0]}
                          </span>
                        )}
                      </div>
                    )}
                    <div
                      className={`rounded-2xl px-3.5 py-2.5 text-sm ${
                        msg.role === "user"
                          ? "bg-primary text-primary-foreground rounded-br-md"
                          : "bg-muted text-foreground rounded-bl-md"
                      }`}
                    >
                      {msg.role === "assistant" ? (
                        <div className="prose prose-sm dark:prose-invert max-w-none [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
                          <ReactMarkdown>{msg.content || "..."}</ReactMarkdown>
                        </div>
                      ) : (
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      )}
                    </div>
                    {/* Save to notes */}
                    {msg.role === "assistant" && msg.content && msg.id !== "greeting" && !isStreaming && (
                      <div className="flex justify-end mt-1">
                        <button
                          onClick={() => saveToNotes(msg)}
                          disabled={msg.saved || savingId === msg.id}
                          className={`flex items-center gap-1 text-[10px] px-2 py-1 rounded-full transition-colors ${
                            msg.saved
                              ? "text-primary bg-primary/10"
                              : "text-muted-foreground hover:text-foreground hover:bg-muted"
                          }`}
                          title={msg.saved ? "Saved to notes" : "Save to consultation notes"}
                        >
                          {savingId === msg.id ? <Loader2 className="w-3 h-3 animate-spin" /> : msg.saved ? <Check className="w-3 h-3" /> : <Pin className="w-3 h-3" />}
                          {msg.saved ? "Saved" : "Save to notes"}
                        </button>
                      </div>
                    )}
                  </div>
                  {msg.role === "user" && (
                    <div className="w-7 h-7 rounded-full bg-secondary/10 flex items-center justify-center flex-shrink-0 mt-1">
                      <User className="w-3.5 h-3.5 text-secondary" />
                    </div>
                  )}
                </div>
              ))}
              {isStreaming && messages[messages.length - 1]?.content === "" && (
                <div className="flex items-center gap-2 text-muted-foreground text-xs">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  {activePatient ? `xPA is analyzing ${activePatient.patient.full_name.split(" ")[0]}'s data...` : "xPA is thinking..."}
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Actions / Patient chips */}
            {messages.length <= 1 && (
              <div className="px-4 pb-2 space-y-2">
                {patientQueue.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {patientQueue.slice(0, 5).map((qp) => (
                      <button
                        key={qp.appointmentId}
                        onClick={() => {
                          setActivePatient(qp);
                          setInput(`Tell me about ${qp.patient.full_name}'s case`);
                        }}
                        className="text-[11px] px-2.5 py-1.5 rounded-full border border-primary/20 bg-primary/5 text-primary hover:bg-primary/10 transition-colors flex items-center gap-1"
                      >
                        <UserCheck className="w-2.5 h-2.5" />
                        {qp.patient.full_name.split(" ")[0]}
                      </button>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: "SOAP Note", prompt: "Help me write a SOAP note for a patient presenting with" },
                    { label: "Differentials", prompt: "What are the differential diagnoses for" },
                    { label: "Rx Guide", prompt: "Recommend Nigerian STG-compliant treatment for" },
                    { label: "Referral", prompt: "Draft a referral letter for a patient with" },
                  ].map((a) => (
                    <button
                      key={a.label}
                      onClick={() => setInput(a.prompt + " ")}
                      className="text-[11px] px-2.5 py-1.5 rounded-full border border-border bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                    >
                      {a.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Input */}
            <div className="border-t border-border p-3">
              {/* Patient match indicator while typing */}
              {inputMatchedPatient && (
                <div className="flex items-center gap-1.5 mb-2 text-[11px] text-primary">
                  <UserCheck className="w-3 h-3" />
                  Will load context for <strong>{inputMatchedPatient.patient.full_name}</strong>
                </div>
              )}
              <div className="flex items-end gap-2">
                {speechSupported && (
                  <button
                    onClick={toggleListening}
                    className={`p-2 rounded-full transition-colors flex-shrink-0 ${
                      isListening
                        ? "bg-destructive/10 text-destructive animate-pulse"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted"
                    }`}
                    aria-label={isListening ? "Stop recording" : "Start recording"}
                  >
                    {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  </button>
                )}
                <Textarea
                  ref={textareaRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={activePatient ? `Ask about ${activePatient.patient.full_name.split(" ")[0]}...` : "Ask xPA anything clinical..."}
                  className="min-h-[40px] max-h-[120px] resize-none text-sm rounded-xl border-border"
                  rows={1}
                  disabled={isStreaming}
                />
                <Button
                  size="icon"
                  onClick={sendMessage}
                  disabled={!input.trim() || isStreaming}
                  className="rounded-full flex-shrink-0 h-9 w-9"
                >
                  {isStreaming ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </Button>
              </div>
              <div className="flex items-center justify-between mt-2">
                <button onClick={clearChat} className="text-[10px] text-muted-foreground hover:text-foreground transition-colors">
                  Clear chat
                </button>
                {input.trim() && (
                  <span className="text-[10px] text-muted-foreground">{ACTION_LABELS[detectAction(input)]}</span>
                )}
                {!input.trim() && (
                  <p className="text-[10px] text-muted-foreground">AI-assisted · Always verify clinically</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default XPAChatPopup;
