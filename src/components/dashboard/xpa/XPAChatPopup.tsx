import { useState, useRef, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  Stethoscope, X, Send, Loader2, Mic, MicOff, Bot, User,
  Minimize2, Maximize2, Sparkles, Pin, Check, UserCheck,
  Activity, Heart, Thermometer, Wind, ChevronDown, ChevronUp, SendHorizonal,
  CheckCircle2,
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
  matchedPatient?: string;
  summarySent?: boolean;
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

function matchPatientInText(text: string, queue: QueuePatient[]): QueuePatient | null {
  const lower = text.toLowerCase();
  for (const qp of queue) {
    if (lower.includes(qp.patient.full_name.toLowerCase())) return qp;
  }
  for (const qp of queue) {
    const firstName = qp.patient.full_name.split(" ")[0].toLowerCase();
    if (firstName.length >= 3 && lower.includes(firstName)) return qp;
  }
  return null;
}

// Build a patient-friendly summary from clinical output
function buildPatientSummary(content: string, providerName: string, facilityName?: string | null): string {
  const facility = facilityName || "your healthcare provider";
  return `📋 **Consultation Summary from ${facility}**\n\nYour doctor, ${providerName}, has completed your consultation. Here's a summary of your visit:\n\n---\n\n${content.slice(0, 1500)}${content.length > 1500 ? "\n\n*...summary truncated. Please contact your provider for the full details.*" : ""}\n\n---\n\n💡 *This summary was sent automatically by your provider's clinical assistant. If you have questions, please reach out to your provider or use imisi to book a follow-up.*`;
}

interface VitalsFormData {
  bp_systolic: string;
  bp_diastolic: string;
  temperature_celsius: string;
  pulse_bpm: string;
  spo2_percent: string;
  respiratory_rate: string;
}

const emptyVitals: VitalsFormData = {
  bp_systolic: "", bp_diastolic: "", temperature_celsius: "",
  pulse_bpm: "", spo2_percent: "", respiratory_rate: "",
};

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
  const [sendingSummary, setSendingSummary] = useState<string | null>(null);
  const [showVitals, setShowVitals] = useState(false);
  const [vitalsForm, setVitalsForm] = useState<VitalsFormData>(emptyVitals);
  const [savingVitals, setSavingVitals] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [showCompleteDialog, setShowCompleteDialog] = useState(false);
  const [completedPatients, setCompletedPatients] = useState<{ name: string; patientId: string; service: string | null; completedAt: string }[]>([]);
  const [showCompleted, setShowCompleted] = useState(false);
  const [loadingReview, setLoadingReview] = useState<string | null>(null);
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
      const [activeRes, completedRes] = await Promise.all([
        supabase
          .from("appointments")
          .select(`
            id, service_type, patient_notes,
            patients!appointments_patient_id_fkey ( id, full_name, phone_number, address, date_of_birth, gender, blood_group, genotype, allergies, chronic_conditions, height_cm, weight_kg, user_id )
          `)
          .eq("provider_id", providerId)
          .eq("appointment_date", today)
          .in("status", ["confirmed", "pending"])
          .order("appointment_time", { ascending: true }),
        supabase
          .from("appointments")
          .select(`
            id, service_type, updated_at, patient_id,
            patients!appointments_patient_id_fkey ( full_name )
          `)
          .eq("provider_id", providerId)
          .eq("appointment_date", today)
          .eq("status", "completed")
          .order("updated_at", { ascending: false }),
      ]);

      if (activeRes.data) {
        const queue: QueuePatient[] = activeRes.data
          .filter((a: any) => a.patients)
          .map((a: any) => ({
            appointmentId: a.id,
            patient: a.patients as PatientRecord,
            service_type: a.service_type,
            patient_notes: a.patient_notes,
          }));
        setPatientQueue(queue);
      }

      if (completedRes.data) {
        setCompletedPatients(
          completedRes.data
            .filter((a: any) => a.patients)
            .map((a: any) => ({
              name: (a.patients as any).full_name,
              patientId: a.patient_id,
              service: a.service_type,
              completedAt: a.updated_at,
            }))
        );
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
          content: `Good ${getTimeOfDay()}, Dr. ${firstName}. I'm **xPA**, your clinical workflow assistant.\n\nI can help you with:\n- 📋 **SOAP notes** — just describe the case\n- 🔍 **Differential diagnosis** — give me symptoms\n- 💊 **Prescriptions** — Nigerian STG-compliant\n- 📤 **Referral letters** — professional formatting\n- 🧠 **Clinical questions** — evidence-based answers\n- 🩺 **Record vitals** — use the vitals panel below${queueHint}`,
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

  const fetchImisiChatHistory = async (patientUserId: string): Promise<string | undefined> => {
    const { data } = await supabase
      .from("chat_messages")
      .select("role, content, created_at")
      .eq("user_id", patientUserId)
      .order("created_at", { ascending: false })
      .limit(20);
    if (!data || data.length === 0) return undefined;
    const chronological = [...data].reverse();
    const summary = chronological
      .map((m) => `[${m.role === "user" ? "Patient" : "imisi"}]: ${m.content.slice(0, 300)}`)
      .join("\n");
    return `## PATIENT'S IMISI HEALTH ASSISTANT HISTORY (Last ${data.length} messages)\nThis is the patient's recent conversation with their personal health assistant "imisi". Use this context to understand their concerns, symptoms they've described, and any triage performed.\n\n${summary}`;
  };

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

  // Send patient summary to their imisi chat
  const sendSummaryToPatient = async (msg: Message) => {
    if (!activePatient) {
      toast({ title: "No patient selected", description: "Select a patient to send a summary.", variant: "destructive" });
      return;
    }
    setSendingSummary(msg.id);
    try {
      const patientUserId = activePatient.patient.user_id;
      const summaryContent = buildPatientSummary(msg.content, providerName, providerSettings?.facility_name);

      const { error } = await supabase.from("chat_messages").insert({
        user_id: patientUserId,
        role: "assistant",
        content: summaryContent,
      });

      if (error) {
        console.error("Send summary error:", error);
        toast({ title: "Failed to send summary", description: error.message, variant: "destructive" });
      } else {
        setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, summarySent: true } : m)));
        toast({
          title: "Summary sent to patient",
          description: `${activePatient.patient.full_name} will see this in their imisi assistant.`,
        });
      }
    } catch (err) {
      console.error("Summary send error:", err);
      toast({ title: "Error", variant: "destructive" });
    } finally {
      setSendingSummary(null);
    }
  };

  // Save vitals from inline form
  const saveInlineVitals = async () => {
    if (!activePatient) {
      toast({ title: "Select a patient first", variant: "destructive" });
      return;
    }
    const hasAny = Object.values(vitalsForm).some((v) => v !== "");
    if (!hasAny) return;

    setSavingVitals(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { toast({ title: "Not authenticated", variant: "destructive" }); return; }
      const { data: provider } = await supabase.from("providers").select("id").eq("user_id", session.user.id).maybeSingle();
      if (!provider) return;

      const vitalsData = {
        appointment_id: activePatient.appointmentId,
        patient_id: activePatient.patient.id,
        provider_id: provider.id,
        bp_systolic: vitalsForm.bp_systolic ? Number(vitalsForm.bp_systolic) : null,
        bp_diastolic: vitalsForm.bp_diastolic ? Number(vitalsForm.bp_diastolic) : null,
        temperature_celsius: vitalsForm.temperature_celsius ? Number(vitalsForm.temperature_celsius) : null,
        pulse_bpm: vitalsForm.pulse_bpm ? Number(vitalsForm.pulse_bpm) : null,
        spo2_percent: vitalsForm.spo2_percent ? Number(vitalsForm.spo2_percent) : null,
        respiratory_rate: vitalsForm.respiratory_rate ? Number(vitalsForm.respiratory_rate) : null,
      };

      const { error } = await supabase.from("consultation_vitals").insert(vitalsData as any);
      if (error) throw error;

      toast({ title: "Vitals recorded ✓", description: `Saved for ${activePatient.patient.full_name.split(" ")[0]}` });
      setVitalsForm(emptyVitals);
      setShowVitals(false);

      // Add a system message in chat confirming vitals
      const vitalsParts: string[] = [];
      if (vitalsData.bp_systolic && vitalsData.bp_diastolic) vitalsParts.push(`BP: ${vitalsData.bp_systolic}/${vitalsData.bp_diastolic}`);
      if (vitalsData.temperature_celsius) vitalsParts.push(`Temp: ${vitalsData.temperature_celsius}°C`);
      if (vitalsData.pulse_bpm) vitalsParts.push(`Pulse: ${vitalsData.pulse_bpm} bpm`);
      if (vitalsData.spo2_percent) vitalsParts.push(`SpO₂: ${vitalsData.spo2_percent}%`);
      if (vitalsData.respiratory_rate) vitalsParts.push(`RR: ${vitalsData.respiratory_rate}/min`);

      setMessages((prev) => [...prev, {
        id: `vitals-${Date.now()}`,
        role: "assistant",
        content: `🩺 **Vitals recorded** for ${activePatient.patient.full_name}:\n${vitalsParts.join(" | ")}\n\n*These vitals are now available for clinical analysis. Ask me to assess them or include them in a SOAP note.*`,
        timestamp: new Date(),
        matchedPatient: activePatient.patient.full_name,
      }]);
    } catch (err: any) {
      toast({ title: "Failed to save vitals", description: err.message, variant: "destructive" });
    } finally {
      setSavingVitals(false);
    }
  };

  // Complete consultation: auto-send summary + update appointment status
  const completeConsultation = async () => {
    if (!activePatient) {
      toast({ title: "No patient selected", description: "Select a patient first to complete their consultation.", variant: "destructive" });
      return;
    }
    setIsCompleting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { toast({ title: "Not authenticated", variant: "destructive" }); return; }

      // Gather the conversation for a summary
      const clinicalMessages = messages
        .filter((m) => m.id !== "greeting" && !m.id.startsWith("vitals-") && m.content)
        .map((m) => `**${m.role === "user" ? "Provider" : "xPA"}**: ${m.content.slice(0, 500)}`)
        .slice(-10)
        .join("\n\n");

      // Find last substantive assistant message as summary content
      const lastAssistant = [...messages].reverse().find(
        (m) => m.role === "assistant" && m.id !== "greeting" && !m.id.startsWith("vitals-") && m.content.length > 50
      );

      const summaryContent = lastAssistant
        ? buildPatientSummary(lastAssistant.content, providerName, providerSettings?.facility_name)
        : buildPatientSummary(
            `Your consultation on ${new Date().toLocaleDateString()} has been completed. Please contact your provider if you have any questions.`,
            providerName,
            providerSettings?.facility_name
          );

      // 1. Send summary to patient's imisi chat
      const { error: chatError } = await supabase.from("chat_messages").insert({
        user_id: activePatient.patient.user_id,
        role: "assistant",
        content: summaryContent,
      });
      if (chatError) console.error("Failed to send summary:", chatError);

      // 2. Update appointment status to completed
      const { error: aptError } = await supabase
        .from("appointments")
        .update({ status: "completed" as any })
        .eq("id", activePatient.appointmentId);
      if (aptError) console.error("Failed to update appointment:", aptError);

      // 3. Save last assistant message as consultation note if not already saved
      if (lastAssistant && !lastAssistant.saved) {
        const { data: provider } = await supabase.from("providers").select("id").eq("user_id", session.user.id).maybeSingle();
        if (provider) {
          await supabase.from("consultation_notes").insert({
            provider_id: provider.id,
            patient_id: activePatient.patient.id,
            note_type: lastAssistant.detectedAction ? NOTE_TYPE_MAP[lastAssistant.detectedAction] : "freeform",
            content: lastAssistant.content,
            chief_complaint: activePatient.service_type || null,
            consultation_input: clinicalMessages.slice(0, 2000),
            language: providerSettings?.default_language || "english",
            metadata: { source: "xpa_completion", completed_at: new Date().toISOString() },
          });
        }
      }

      // 4. Add completion message in chat
      setMessages((prev) => [
        ...prev,
        {
          id: `complete-${Date.now()}`,
          role: "assistant",
          content: `✅ **Consultation completed** for **${activePatient.patient.full_name}**\n\n- 📋 Summary sent to patient's imisi assistant\n- 📝 Notes saved to records\n- 🔄 Appointment marked as completed\n\nThe patient will see the consultation summary in their health assistant. You can now proceed to your next patient.`,
          timestamp: new Date(),
          matchedPatient: activePatient.patient.full_name,
        },
      ]);

      // Move to completed list and clear active patient
      setCompletedPatients((prev) => [
        { name: activePatient.patient.full_name, patientId: activePatient.patient.id, service: activePatient.service_type, completedAt: new Date().toISOString() },
        ...prev,
      ]);
      setPatientQueue((prev) => prev.filter((q) => q.appointmentId !== activePatient.appointmentId));
      setActivePatient(null);
      setShowVitals(false);

      toast({
        title: "Consultation completed ✓",
        description: `Summary sent to ${activePatient.patient.full_name} and appointment updated.`,
      });
    } catch (err: any) {
      console.error("Complete consultation error:", err);
      toast({ title: "Error completing consultation", description: err.message, variant: "destructive" });
    } finally {
      setIsCompleting(false);
    }
  };

  // Review completed patient's notes
  const reviewCompletedPatient = async (cp: { name: string; patientId: string; service: string | null; completedAt: string }) => {
    setLoadingReview(cp.patientId);
    try {
      const today = new Date().toISOString().split("T")[0];
      const { data: notes } = await supabase
        .from("consultation_notes")
        .select("note_type, content, chief_complaint, created_at")
        .eq("patient_id", cp.patientId)
        .gte("created_at", today)
        .order("created_at", { ascending: false })
        .limit(5);

      let reviewContent = `📋 **Consultation Review — ${cp.name}**\n\n`;
      reviewContent += `**Service:** ${cp.service || "General Consultation"}\n`;
      reviewContent += `**Completed:** ${new Date(cp.completedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}\n\n`;

      if (notes && notes.length > 0) {
        reviewContent += `---\n\n`;
        notes.forEach((n, i) => {
          const typeLabel = NOTE_TYPE_MAP[n.note_type as AIAction] ? ACTION_LABELS[n.note_type as AIAction] : n.note_type;
          reviewContent += `### ${typeLabel || "Note"} ${i + 1}\n`;
          if (n.chief_complaint) reviewContent += `**Chief Complaint:** ${n.chief_complaint}\n\n`;
          reviewContent += `${n.content.slice(0, 1000)}${n.content.length > 1000 ? "\n\n*...truncated*" : ""}\n\n`;
        });
      } else {
        reviewContent += `*No clinical notes recorded for today's session.*`;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `review-${Date.now()}`,
          role: "assistant",
          content: reviewContent,
          timestamp: new Date(),
          matchedPatient: cp.name,
        },
      ]);
    } catch (err) {
      console.error("Review error:", err);
      toast({ title: "Failed to load notes", variant: "destructive" });
    } finally {
      setLoadingReview(null);
    }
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

      let patientContext: any = undefined;
      let vitals: string | undefined = undefined;
      let consultationNotes: string | undefined = undefined;

      if (currentPatient) {
        const p = currentPatient.patient;
        patientContext = {
          full_name: p.full_name, date_of_birth: p.date_of_birth, gender: p.gender,
          blood_group: p.blood_group, genotype: p.genotype, allergies: p.allergies,
          chronic_conditions: p.chronic_conditions, height_cm: p.height_cm,
          weight_kg: p.weight_kg, phone_number: p.phone_number, address: p.address,
        };

        const [vitalsResult, historyResult, imisiResult] = await Promise.all([
          fetchVitals(p.id), fetchConsultationHistory(p.id), fetchImisiChatHistory(p.user_id),
        ]);

        vitals = vitalsResult;
        const contextParts: string[] = [];
        if (currentPatient.patient_notes) contextParts.push(`## PATIENT'S SELF-REPORTED NOTES\n${currentPatient.patient_notes}`);
        if (historyResult) contextParts.push(historyResult);
        if (imisiResult) contextParts.push(imisiResult);
        if (contextParts.length > 0) consultationNotes = contextParts.join("\n\n");

        apiMessages.push({ role: "user", content: `[SYSTEM: Provider mentioned patient **${p.full_name}**. Full patient context, vitals, consultation history, and imisi health assistant conversation have been loaded into this session.]` });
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
            action, messages: apiMessages,
            language: providerSettings?.default_language || "english",
            patientContext, vitals,
            chiefComplaint: currentPatient?.service_type || undefined,
            consultationNotes,
            providerSettings: providerSettings
              ? { specialty: providerSettings.specialty, custom_prompt: providerSettings.custom_prompt, facility_name: providerSettings.facility_name, facility_address: providerSettings.facility_address }
              : undefined,
          }),
          signal: controller.signal,
        }
      );

      if (!response.ok) {
        if (response.status === 429) toast({ title: "Rate limited", description: "Please wait a moment.", variant: "destructive" });
        else if (response.status === 402) toast({ title: "Service unavailable", variant: "destructive" });
        else toast({ title: "Error", description: "Failed to get AI response", variant: "destructive" });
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
    setShowVitals(false);
    setVitalsForm(emptyVitals);
    setTimeout(() => {
      const firstName = providerName.split(" ")[0];
      setMessages([{
        id: "greeting", role: "assistant",
        content: `Chat cleared. How can I help you, Dr. ${firstName}?`,
        timestamp: new Date(),
      }]);
    }, 100);
  };

  const inputMatchedPatient = input.trim() ? matchPatientInText(input, patientQueue) : null;

  const popupClasses = isExpanded
    ? "fixed inset-4 md:inset-8 z-50"
    : "fixed bottom-20 right-4 md:bottom-6 md:right-6 w-[calc(100%-2rem)] md:w-[420px] h-[70vh] max-h-[600px] z-50";

  const hasAnyVital = Object.values(vitalsForm).some((v) => v !== "");

  return (
    <>
      {/* FAB */}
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
                    onClick={() => setShowVitals(!showVitals)}
                    className="p-1.5 rounded-md hover:bg-primary-foreground/20 transition-colors"
                    title="Record vitals"
                  >
                    <Activity className="w-4 h-4" />
                  </button>
                )}
                {activePatient && (
                  <button
                    onClick={() => setActivePatient(null)}
                    className="p-1.5 rounded-md hover:bg-primary-foreground/20 transition-colors"
                    title="Detach patient context"
                  >
                    <UserCheck className="w-4 h-4" />
                  </button>
                )}
                {activePatient && (
                  <button
                    onClick={() => setShowCompleteDialog(true)}
                    disabled={isCompleting}
                    className="p-1.5 rounded-md hover:bg-green-500/30 transition-colors"
                    title="Complete consultation"
                  >
                    {isCompleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  </button>
                )}
                <button
                  onClick={() => setIsExpanded(!isExpanded)}
                  className="p-1.5 rounded-md hover:bg-primary-foreground/20 transition-colors"
                >
                  {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>
                <button
                  onClick={() => { setIsOpen(false); setIsExpanded(false); }}
                  className="p-1.5 rounded-md hover:bg-primary-foreground/20 transition-colors"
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

            {/* Inline Vitals Panel */}
            {showVitals && activePatient && (
              <div className="px-4 py-3 bg-muted/30 border-b border-border space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium flex items-center gap-1.5 text-foreground">
                    <Activity className="w-3.5 h-3.5 text-primary" />
                    Record Vitals — {activePatient.patient.full_name.split(" ")[0]}
                  </span>
                  <button onClick={() => setShowVitals(false)} className="text-muted-foreground hover:text-foreground">
                    <ChevronUp className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[10px] text-muted-foreground flex items-center gap-0.5"><Heart className="w-2.5 h-2.5" /> BP Sys</label>
                    <Input type="number" placeholder="120" value={vitalsForm.bp_systolic}
                      onChange={(e) => setVitalsForm(v => ({ ...v, bp_systolic: e.target.value }))}
                      className="h-7 text-xs mt-0.5" />
                  </div>
                  <div>
                    <label className="text-[10px] text-muted-foreground">BP Dia</label>
                    <Input type="number" placeholder="80" value={vitalsForm.bp_diastolic}
                      onChange={(e) => setVitalsForm(v => ({ ...v, bp_diastolic: e.target.value }))}
                      className="h-7 text-xs mt-0.5" />
                  </div>
                  <div>
                    <label className="text-[10px] text-muted-foreground flex items-center gap-0.5"><Thermometer className="w-2.5 h-2.5" /> Temp°C</label>
                    <Input type="number" step="0.1" placeholder="36.5" value={vitalsForm.temperature_celsius}
                      onChange={(e) => setVitalsForm(v => ({ ...v, temperature_celsius: e.target.value }))}
                      className="h-7 text-xs mt-0.5" />
                  </div>
                  <div>
                    <label className="text-[10px] text-muted-foreground flex items-center gap-0.5"><Activity className="w-2.5 h-2.5" /> Pulse</label>
                    <Input type="number" placeholder="72" value={vitalsForm.pulse_bpm}
                      onChange={(e) => setVitalsForm(v => ({ ...v, pulse_bpm: e.target.value }))}
                      className="h-7 text-xs mt-0.5" />
                  </div>
                  <div>
                    <label className="text-[10px] text-muted-foreground flex items-center gap-0.5"><Wind className="w-2.5 h-2.5" /> SpO₂%</label>
                    <Input type="number" placeholder="98" value={vitalsForm.spo2_percent}
                      onChange={(e) => setVitalsForm(v => ({ ...v, spo2_percent: e.target.value }))}
                      className="h-7 text-xs mt-0.5" />
                  </div>
                  <div>
                    <label className="text-[10px] text-muted-foreground flex items-center gap-0.5"><Wind className="w-2.5 h-2.5" /> RR/min</label>
                    <Input type="number" placeholder="18" value={vitalsForm.respiratory_rate}
                      onChange={(e) => setVitalsForm(v => ({ ...v, respiratory_rate: e.target.value }))}
                      className="h-7 text-xs mt-0.5" />
                  </div>
                </div>
                <Button size="sm" onClick={saveInlineVitals} disabled={savingVitals || !hasAnyVital} className="w-full h-7 text-xs gap-1">
                  {savingVitals ? <Loader2 className="w-3 h-3 animate-spin" /> : <Activity className="w-3 h-3" />}
                  Save Vitals
                </Button>
              </div>
            )}

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((msg) => (
                <div key={msg.id} className={`flex gap-2 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                  {msg.role === "assistant" && (
                    <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-1">
                      <Bot className="w-3.5 h-3.5 text-primary" />
                    </div>
                  )}
                  <div className="max-w-[85%]">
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
                    <div className={`rounded-2xl px-3.5 py-2.5 text-sm ${
                      msg.role === "user"
                        ? "bg-primary text-primary-foreground rounded-br-md"
                        : "bg-muted text-foreground rounded-bl-md"
                    }`}>
                      {msg.role === "assistant" ? (
                        <div className="prose prose-sm dark:prose-invert max-w-none [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
                          <ReactMarkdown>{msg.content || "..."}</ReactMarkdown>
                        </div>
                      ) : (
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      )}
                    </div>
                    {/* Action buttons for assistant messages */}
                    {msg.role === "assistant" && msg.content && msg.id !== "greeting" && !msg.id.startsWith("vitals-") && !isStreaming && (
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <button
                          onClick={() => saveToNotes(msg)}
                          disabled={msg.saved || savingId === msg.id}
                          className={`flex items-center gap-1 text-[10px] px-2 py-1 rounded-full transition-colors ${
                            msg.saved ? "text-primary bg-primary/10" : "text-muted-foreground hover:text-foreground hover:bg-muted"
                          }`}
                        >
                          {savingId === msg.id ? <Loader2 className="w-3 h-3 animate-spin" /> : msg.saved ? <Check className="w-3 h-3" /> : <Pin className="w-3 h-3" />}
                          {msg.saved ? "Saved" : "Save to notes"}
                        </button>
                        {activePatient && (
                          <button
                            onClick={() => sendSummaryToPatient(msg)}
                            disabled={msg.summarySent || sendingSummary === msg.id}
                            className={`flex items-center gap-1 text-[10px] px-2 py-1 rounded-full transition-colors ${
                              msg.summarySent ? "text-primary bg-primary/10" : "text-muted-foreground hover:text-foreground hover:bg-muted"
                            }`}
                            title="Send summary to patient's imisi assistant"
                          >
                            {sendingSummary === msg.id ? <Loader2 className="w-3 h-3 animate-spin" /> : msg.summarySent ? <Check className="w-3 h-3" /> : <SendHorizonal className="w-3 h-3" />}
                            {msg.summarySent ? "Sent to patient" : "Send to patient"}
                          </button>
                        )}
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
                {/* Completed patients section */}
                {completedPatients.length > 0 && (
                  <div>
                    <button
                      onClick={() => setShowCompleted(!showCompleted)}
                      className="text-[11px] text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1 w-full"
                    >
                      {showCompleted ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                      <CheckCircle2 className="w-3 h-3 text-primary" />
                      Completed today ({completedPatients.length})
                    </button>
                    {showCompleted && (
                      <div className="mt-1.5 space-y-1 max-h-32 overflow-y-auto">
                        {completedPatients.map((cp, i) => (
                          <button
                            key={i}
                            onClick={() => reviewCompletedPatient(cp)}
                            disabled={loadingReview === cp.patientId}
                            className="flex items-center justify-between px-2 py-1.5 rounded-lg bg-muted/50 hover:bg-muted text-[11px] w-full text-left transition-colors"
                          >
                            <div className="flex items-center gap-1.5">
                              {loadingReview === cp.patientId ? (
                                <Loader2 className="w-3 h-3 text-primary flex-shrink-0 animate-spin" />
                              ) : (
                                <CheckCircle2 className="w-3 h-3 text-primary flex-shrink-0" />
                              )}
                              <span className="font-medium text-foreground">{cp.name}</span>
                            </div>
                            <span className="text-muted-foreground">
                              {cp.service || "Consultation"} · {new Date(cp.completedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Input */}
            <div className="border-t border-border p-3">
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
                      isListening ? "bg-destructive/10 text-destructive animate-pulse" : "text-muted-foreground hover:text-foreground hover:bg-muted"
                    }`}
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
                <Button size="icon" onClick={sendMessage} disabled={!input.trim() || isStreaming} className="rounded-full flex-shrink-0 h-9 w-9">
                  {isStreaming ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </Button>
              </div>
              <div className="flex items-center justify-between mt-2">
                <div className="flex items-center gap-2">
                  <button onClick={clearChat} className="text-[10px] text-muted-foreground hover:text-foreground transition-colors">
                    Clear chat
                  </button>
                  {activePatient && (
                    <button
                      onClick={() => setShowVitals(!showVitals)}
                      className="text-[10px] text-primary hover:text-primary/80 transition-colors flex items-center gap-0.5"
                    >
                      <Activity className="w-2.5 h-2.5" />
                      {showVitals ? "Hide vitals" : "Record vitals"}
                    </button>
                  )}
                  {activePatient && (
                    <button
                      onClick={() => setShowCompleteDialog(true)}
                      disabled={isCompleting}
                      className="text-[10px] text-green-600 hover:text-green-700 transition-colors flex items-center gap-0.5 font-medium"
                    >
                      {isCompleting ? <Loader2 className="w-2.5 h-2.5 animate-spin" /> : <CheckCircle2 className="w-2.5 h-2.5" />}
                      Complete
                    </button>
                  )}
                </div>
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

      {/* Complete Consultation Confirmation Dialog */}
      {showCompleteDialog && activePatient && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
          <div className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-sm p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground text-sm">Complete Consultation?</h3>
                <p className="text-xs text-muted-foreground">{activePatient.patient.full_name}</p>
              </div>
            </div>
            <div className="text-xs text-muted-foreground space-y-1.5">
              <p>This will:</p>
              <ul className="list-disc list-inside space-y-0.5">
                <li>Send a consultation summary to the patient's imisi assistant</li>
                <li>Save clinical notes to records</li>
                <li>Mark the appointment as completed</li>
                <li>Remove the patient from today's queue</li>
              </ul>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowCompleteDialog(false)}
                className="flex-1"
                disabled={isCompleting}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={async () => {
                  setShowCompleteDialog(false);
                  await completeConsultation();
                }}
                disabled={isCompleting}
                className="flex-1 gap-1"
              >
                {isCompleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                Complete
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default XPAChatPopup;
