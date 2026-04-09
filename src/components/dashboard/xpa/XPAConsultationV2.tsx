import { useState, useRef, useEffect, useCallback } from "react";
import { format } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft, User, Stethoscope, FileText, Pill, ArrowRightLeft,
  Loader2, Send, AlertTriangle, Heart, Clock, Brain,
  Download, Languages, CheckCircle, Mic, MicOff, History, Save,
  Activity, ChevronUp, ChevronDown,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import { useSpeechToText } from "@/hooks/useSpeechToText";
import XPAConsultationHistory from "./XPAConsultationHistory";
import XPAPrescriptionWallet from "./XPAPrescriptionWallet";
import XPAHmoPreAuth from "./XPAHmoPreAuth";
import XPAVitalsEntry from "./XPAVitalsEntry";

interface PatientData {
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
}

interface QueueAppointment {
  id: string;
  appointment_date: string;
  appointment_time: string;
  status: string;
  service_type: string | null;
  patient_notes: string | null;
  provider_notes: string | null;
  patient: PatientData;
}

interface ProviderSettings {
  specialty: string;
  custom_prompt: string | null;
  default_language: string;
  facility_name: string | null;
  facility_address: string | null;
}

interface XPAConsultationV2Props {
  appointment: QueueAppointment;
  providerName: string;
  providerType: string;
  providerId: string;
  providerSettings: ProviderSettings | null;
  onComplete: () => void;
  onBack: () => void;
}

type AIAction = 'soap_note' | 'differential_diagnosis' | 'prescription' | 'referral' | 'freeform';

interface AIResult {
  action: AIAction;
  content: string;
  timestamp: Date;
}

interface Vitals {
  bp_systolic: number | null;
  bp_diastolic: number | null;
  temperature_celsius: number | null;
  pulse_bpm: number | null;
  spo2_percent: number | null;
  respiratory_rate: number | null;
}

const CONSULTATION_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/consultation-assistant`;

const actionLabels: Record<AIAction, { label: string; icon: any }> = {
  soap_note: { label: "SOAP Note", icon: FileText },
  differential_diagnosis: { label: "Differential Dx", icon: Brain },
  prescription: { label: "Prescription", icon: Pill },
  referral: { label: "Referral Letter", icon: ArrowRightLeft },
  freeform: { label: "AI Chat", icon: Stethoscope },
};

const XPAConsultationV2 = ({
  appointment, providerName, providerType, providerId,
  providerSettings, onComplete, onBack,
}: XPAConsultationV2Props) => {
  const { toast } = useToast();
  const p = appointment.patient;

  // Core consultation state
  const [consultationNotes, setConsultationNotes] = useState("");
  const [chiefComplaint, setChiefComplaint] = useState(appointment.patient_notes || "");
  const [language, setLanguage] = useState(providerSettings?.default_language || "english");
  const [vitals, setVitals] = useState<Vitals | null>(null);
  const [showVitals, setShowVitals] = useState(true);

  // AI state
  const [isStreaming, setIsStreaming] = useState(false);
  const [currentAction, setCurrentAction] = useState<AIAction | null>(null);
  const [results, setResults] = useState<AIResult[]>([]);
  const [streamingContent, setStreamingContent] = useState("");
  const [savedNoteIds, setSavedNoteIds] = useState<Set<string>>(new Set());
  const [isSaving, setIsSaving] = useState(false);

  // Real-time SOAP
  const [liveSOAP, setLiveSOAP] = useState("");
  const [isGeneratingSOAP, setIsGeneratingSOAP] = useState(false);
  const soapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastNotesRef = useRef("");

  // Chat state
  const [freeformInput, setFreeformInput] = useState("");
  const [freeformMessages, setFreeformMessages] = useState<Array<{ role: string; content: string }>>([]);

  // UI state
  const [rightTab, setRightTab] = useState("soap");
  const [bottomBarExpanded, setBottomBarExpanded] = useState(true);
  const resultsEndRef = useRef<HTMLDivElement>(null);

  // Voice dictation
  const chiefComplaintSTT = useSpeechToText({
    language,
    onTranscript: useCallback((text: string) => {
      setChiefComplaint(prev => prev ? prev + " " + text : text);
    }, []),
  });

  const consultationNotesSTT = useSpeechToText({
    language,
    onTranscript: useCallback((text: string) => {
      setConsultationNotes(prev => prev ? prev + " " + text : text);
    }, []),
  });

  // Helpers
  const getAge = (dob: string | null) => {
    if (!dob) return null;
    return Math.floor((Date.now() - new Date(dob).getTime()) / 31557600000);
  };

  const getBMI = () => {
    if (!p?.height_cm || !p?.weight_kg) return null;
    return (p.weight_kg / ((p.height_cm / 100) ** 2)).toFixed(1);
  };

  const age = getAge(p?.date_of_birth);
  const bmi = getBMI();

  // Build vitals string for AI context
  const vitalsString = vitals ? [
    vitals.bp_systolic && vitals.bp_diastolic ? `BP: ${vitals.bp_systolic}/${vitals.bp_diastolic} mmHg` : null,
    vitals.temperature_celsius ? `Temp: ${vitals.temperature_celsius}°C` : null,
    vitals.pulse_bpm ? `Pulse: ${vitals.pulse_bpm} bpm` : null,
    vitals.spo2_percent ? `SpO2: ${vitals.spo2_percent}%` : null,
    vitals.respiratory_rate ? `RR: ${vitals.respiratory_rate}/min` : null,
  ].filter(Boolean).join(" | ") : "";

  // Stream AI response
  const streamAI = async (action: AIAction, messages: Array<{ role: string; content: string }>, onContent?: (content: string) => void) => {
    setIsStreaming(true);
    setCurrentAction(action);
    if (!onContent) setStreamingContent("");

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Not authenticated");

      const resp = await fetch(CONSULTATION_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          action,
          messages,
          patientContext: p ? {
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
          } : undefined,
          chiefComplaint,
          consultationNotes,
          language,
          vitals: vitalsString || undefined,
          providerSettings: providerSettings ? {
            specialty: providerSettings.specialty,
            custom_prompt: providerSettings.custom_prompt,
            facility_name: providerSettings.facility_name,
            facility_address: providerSettings.facility_address,
          } : undefined,
        }),
      });

      if (!resp.ok) {
        const errData = await resp.json().catch(() => ({ error: "Unknown error" }));
        throw new Error(errData.error || `Error ${resp.status}`);
      }

      const reader = resp.body!.getReader();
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
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;
          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") break;
          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              fullContent += content;
              if (onContent) {
                onContent(fullContent);
              } else {
                setStreamingContent(fullContent);
              }
            }
          } catch {
            if (buffer.length === 0) {
              buffer = line;
              break;
            }
            console.warn("Skipping malformed SSE line");
          }
        }
      }

      if (!onContent) {
        setResults(prev => [...prev, { action, content: fullContent, timestamp: new Date() }]);
      }

      if (action === 'freeform') {
        setFreeformMessages(prev => [...prev, { role: "assistant", content: fullContent }]);
      }

      return fullContent;
    } catch (err: any) {
      toast({ title: "AI Error", description: err.message, variant: "destructive" });
      return "";
    } finally {
      setIsStreaming(false);
      setCurrentAction(null);
      if (!onContent) setStreamingContent("");
    }
  };

  // Real-time SOAP generation (debounced)
  useEffect(() => {
    const combined = (chiefComplaint + consultationNotes).trim();
    if (!combined || combined.length < 20) return;
    if (combined === lastNotesRef.current) return;

    if (soapTimerRef.current) clearTimeout(soapTimerRef.current);
    soapTimerRef.current = setTimeout(() => {
      lastNotesRef.current = combined;
      setIsGeneratingSOAP(true);

      const msg = `Chief complaint: ${chiefComplaint}\n\nProvider's consultation notes:\n${consultationNotes}${vitalsString ? `\n\nVitals: ${vitalsString}` : ""}\n\nService type: ${appointment.service_type || "General consultation"}`;

      streamAI('soap_note', [{ role: "user", content: msg }], (content) => {
        setLiveSOAP(content);
      }).then((final) => {
        if (final) setLiveSOAP(final);
        setIsGeneratingSOAP(false);
      });
    }, 3000); // 3 second debounce

    return () => {
      if (soapTimerRef.current) clearTimeout(soapTimerRef.current);
    };
  }, [chiefComplaint, consultationNotes, vitalsString]);

  // Manual action trigger
  const runAction = (action: AIAction) => {
    const msg = `Chief complaint: ${chiefComplaint}\n\nProvider's consultation notes:\n${consultationNotes}${vitalsString ? `\n\nVitals: ${vitalsString}` : ""}\n\nService type: ${appointment.service_type || "General consultation"}`;
    streamAI(action, [{ role: "user", content: msg }]);
  };

  const sendFreeform = () => {
    if (!freeformInput.trim()) return;
    const msg = { role: "user" as const, content: freeformInput };
    const allMessages = [...freeformMessages, msg];
    setFreeformMessages(prev => [...prev, msg]);
    setFreeformInput("");
    streamAI('freeform', allMessages);
  };

  const saveToEMR = async (result: AIResult) => {
    setIsSaving(true);
    try {
      const { error } = await supabase.from("consultation_notes").insert({
        appointment_id: appointment.id,
        patient_id: p?.id,
        provider_id: providerId,
        note_type: result.action,
        content: result.content,
        chief_complaint: chiefComplaint || null,
        consultation_input: consultationNotes || null,
        language,
        metadata: {},
      });
      if (error) throw error;
      const uniqueKey = `${result.action}_${result.timestamp.getTime()}`;
      setSavedNoteIds(prev => new Set(prev).add(uniqueKey));
      toast({ title: `${actionLabels[result.action].label} saved to EMR ✓` });
    } catch (err: any) {
      toast({ title: "Failed to save", description: err.message, variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  const saveLiveSOAP = async () => {
    if (!liveSOAP) return;
    const result: AIResult = { action: 'soap_note', content: liveSOAP, timestamp: new Date() };
    await saveToEMR(result);
  };

  const exportToPDF = (content: string, title: string) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    const facilityHeader = providerSettings?.facility_name
      ? `<p style="font-size:0.85em;color:#666">${providerSettings.facility_name}${providerSettings.facility_address ? ` · ${providerSettings.facility_address}` : ""}</p>`
      : "";
    printWindow.document.write(`
      <html><head><title>imisi xPA - ${title}</title>
      <style>body{font-family:Arial,sans-serif;max-width:800px;margin:40px auto;padding:0 20px;line-height:1.6}
      h1,h2,h3{color:#1a365d} .header{border-bottom:2px solid #1a365d;padding-bottom:10px;margin-bottom:20px}
      .meta{color:#666;font-size:0.9em} table{width:100%;border-collapse:collapse;margin:1em 0}
      td,th{border:1px solid #ddd;padding:8px;text-align:left}</style></head>
      <body><div class="header"><h1>imisi xPA · ${title}</h1>${facilityHeader}
      <p class="meta">Patient: ${p?.full_name} | Provider: ${providerName} | Date: ${format(new Date(), "PPP p")}</p>
      ${vitalsString ? `<p class="meta">Vitals: ${vitalsString}</p>` : ""}
      </div>
      <div>${content.replace(/\n/g, "<br>")}</div></body></html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  const hasInput = consultationNotes.trim() || chiefComplaint.trim();

  return (
    <div className="flex flex-col h-[calc(100vh-200px)] min-h-[600px]">
      {/* Top Bar */}
      <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={onBack} className="h-8 w-8">
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Stethoscope className="w-4 h-4 text-primary" />
              {p?.full_name}
            </h2>
            <p className="text-xs text-muted-foreground">
              {age ? `${age}yrs` : ""}{p?.gender ? ` · ${p.gender}` : ""} · {appointment.service_type || "General"} · {appointment.appointment_time}
            </p>
          </div>
        </div>
        {/* Vitals display */}
        {vitals && (
          <div className="flex flex-wrap gap-2">
            {vitals.bp_systolic && vitals.bp_diastolic && (
              <Badge variant="outline" className="text-xs gap-1">
                <Heart className="w-3 h-3" /> {vitals.bp_systolic}/{vitals.bp_diastolic}
              </Badge>
            )}
            {vitals.temperature_celsius && (
              <Badge variant="outline" className="text-xs">
                {vitals.temperature_celsius}°C
              </Badge>
            )}
            {vitals.pulse_bpm && (
              <Badge variant="outline" className="text-xs gap-1">
                <Activity className="w-3 h-3" /> {vitals.pulse_bpm}
              </Badge>
            )}
            {vitals.spo2_percent && (
              <Badge variant="outline" className="text-xs">
                SpO2: {vitals.spo2_percent}%
              </Badge>
            )}
          </div>
        )}
      </div>

      {/* Main Content: 3-column on large, stacked on mobile */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-3 overflow-hidden">
        {/* Left: Patient Context + Notes Input */}
        <div className="lg:col-span-4 space-y-3 overflow-y-auto pr-1">
          {/* Compact Patient Card */}
          <Card>
            <CardContent className="p-3 space-y-2 text-xs">
              <div className="flex items-center gap-2 justify-between">
                <span className="font-semibold flex items-center gap-1">
                  <User className="w-3 h-3" /> Patient
                </span>
                <div className="flex gap-1">
                  {p?.blood_group && <Badge variant="outline" className="text-[10px] py-0">{p.blood_group}</Badge>}
                  {p?.genotype && <Badge variant="outline" className="text-[10px] py-0">{p.genotype}</Badge>}
                </div>
              </div>
              {p?.allergies && (
                <div className="p-1.5 bg-red-50 dark:bg-red-900/20 rounded border border-red-200 dark:border-red-800 text-[11px]">
                  <span className="font-medium text-red-700 dark:text-red-400">⚠ Allergies:</span> {p.allergies}
                </div>
              )}
              {p?.chronic_conditions && (
                <div className="p-1.5 bg-orange-50 dark:bg-orange-900/20 rounded border border-orange-200 dark:border-orange-800 text-[11px]">
                  <span className="font-medium text-orange-700 dark:text-orange-400">Chronic:</span> {p.chronic_conditions}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Vitals Entry (collapsible) */}
          {!vitals && showVitals && (
            <XPAVitalsEntry
              appointmentId={appointment.id}
              patientId={p?.id}
              providerId={providerId}
              onVitalsSaved={(v) => { setVitals(v); setShowVitals(false); }}
            />
          )}

          {/* HMO Pre-Auth */}
          <XPAHmoPreAuth patientId={p?.id} serviceType={appointment.service_type} />

          {/* Chief Complaint */}
          <Card>
            <CardHeader className="pb-2 p-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xs">Chief Complaint</CardTitle>
                {chiefComplaintSTT.isSupported && (
                  <Button
                    variant={chiefComplaintSTT.isListening ? "destructive" : "ghost"}
                    size="sm" className="h-6 text-[10px] gap-1 px-2"
                    onClick={chiefComplaintSTT.toggle}
                  >
                    {chiefComplaintSTT.isListening ? <MicOff className="w-3 h-3" /> : <Mic className="w-3 h-3" />}
                    {chiefComplaintSTT.isListening ? "Stop" : "Dictate"}
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="p-3 pt-0">
              <Textarea
                value={chiefComplaint}
                onChange={(e) => setChiefComplaint(e.target.value)}
                placeholder="Patient's chief complaint..."
                rows={2}
                className="text-xs resize-none"
              />
              {chiefComplaintSTT.isListening && chiefComplaintSTT.interimTranscript && (
                <p className="text-[10px] text-muted-foreground mt-1 italic animate-pulse">
                  🎙️ {chiefComplaintSTT.interimTranscript}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Consultation Notes */}
          <Card className="flex-1">
            <CardHeader className="pb-2 p-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xs">Consultation Notes</CardTitle>
                {consultationNotesSTT.isSupported && (
                  <Button
                    variant={consultationNotesSTT.isListening ? "destructive" : "ghost"}
                    size="sm" className="h-6 text-[10px] gap-1 px-2"
                    onClick={consultationNotesSTT.toggle}
                  >
                    {consultationNotesSTT.isListening ? <MicOff className="w-3 h-3" /> : <Mic className="w-3 h-3" />}
                    {consultationNotesSTT.isListening ? "Stop" : "Dictate"}
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="p-3 pt-0 space-y-2">
              <Textarea
                value={consultationNotes}
                onChange={(e) => setConsultationNotes(e.target.value)}
                placeholder="Type or dictate findings, exam results, observations..."
                rows={10}
                className="text-xs resize-none"
              />
              {consultationNotesSTT.isListening && consultationNotesSTT.interimTranscript && (
                <p className="text-[10px] text-muted-foreground italic animate-pulse">
                  🎙️ {consultationNotesSTT.interimTranscript}
                </p>
              )}
              <div className="flex items-center gap-2">
                <Languages className="w-3 h-3 text-muted-foreground" />
                <Select value={language} onValueChange={setLanguage}>
                  <SelectTrigger className="w-[120px] h-7 text-[10px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="english">English</SelectItem>
                    <SelectItem value="pidgin">Pidgin</SelectItem>
                    <SelectItem value="hausa">Hausa</SelectItem>
                    <SelectItem value="yoruba">Yoruba</SelectItem>
                    <SelectItem value="igbo">Igbo</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right: Live SOAP + Results */}
        <div className="lg:col-span-8 flex flex-col overflow-hidden">
          <Tabs value={rightTab} onValueChange={setRightTab} className="flex flex-col flex-1 overflow-hidden">
            <TabsList className="w-full justify-start shrink-0">
              <TabsTrigger value="soap" className="gap-1 text-xs">
                <FileText className="w-3 h-3" />
                Live SOAP
                {isGeneratingSOAP && <Loader2 className="w-3 h-3 animate-spin" />}
              </TabsTrigger>
              <TabsTrigger value="results" className="gap-1 text-xs">
                <Brain className="w-3 h-3" />
                Results {results.filter(r => r.action !== 'freeform').length > 0 && (
                  <Badge className="ml-1 text-[10px] py-0">{results.filter(r => r.action !== 'freeform').length}</Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="chat" className="gap-1 text-xs">
                <Stethoscope className="w-3 h-3" />
                Chat
              </TabsTrigger>
              <TabsTrigger value="history" className="gap-1 text-xs">
                <History className="w-3 h-3" />
                History
              </TabsTrigger>
            </TabsList>

            {/* Live SOAP Tab */}
            <TabsContent value="soap" className="flex-1 overflow-y-auto mt-3">
              {liveSOAP ? (
                <Card className="h-full">
                  <CardHeader className="pb-2 p-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-xs flex items-center gap-2">
                        <FileText className="w-3 h-3 text-primary" />
                        Real-Time SOAP Note
                        {isGeneratingSOAP && (
                          <Badge variant="outline" className="text-[10px] animate-pulse">Updating...</Badge>
                        )}
                      </CardTitle>
                      <div className="flex gap-1">
                        <Button variant="outline" size="sm" className="h-7 text-[10px]" onClick={saveLiveSOAP}>
                          <Save className="w-3 h-3 mr-1" /> Save to EMR
                        </Button>
                        <Button variant="ghost" size="sm" className="h-7 text-[10px]" onClick={() => exportToPDF(liveSOAP, "SOAP Note")}>
                          <Download className="w-3 h-3 mr-1" /> PDF
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="p-3 pt-0">
                    <div className="prose prose-sm dark:prose-invert max-w-none text-sm">
                      <ReactMarkdown>{liveSOAP}</ReactMarkdown>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Card className="h-full">
                  <CardContent className="flex flex-col items-center justify-center h-full py-16 text-center">
                    <FileText className="w-12 h-12 text-muted-foreground/20 mb-4" />
                    <h3 className="font-semibold text-sm">Live SOAP Preview</h3>
                    <p className="text-xs text-muted-foreground max-w-sm mt-1">
                      Start typing consultation notes. imisi xPA will automatically generate a SOAP note as you type.
                      {!hasInput && " Enter at least a chief complaint or notes to begin."}
                    </p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* Results Tab */}
            <TabsContent value="results" className="flex-1 overflow-y-auto mt-3 space-y-3">
              {/* Streaming indicator */}
              {isStreaming && streamingContent && currentAction !== 'freeform' && (
                <Card className="border-primary/30">
                  <CardHeader className="pb-2 p-3">
                    <CardTitle className="text-xs flex items-center gap-2">
                      <Loader2 className="w-3 h-3 animate-spin text-primary" />
                      Generating {actionLabels[currentAction!]?.label}...
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-3 pt-0">
                    <div className="prose prose-sm dark:prose-invert max-w-none text-sm">
                      <ReactMarkdown>{streamingContent}</ReactMarkdown>
                    </div>
                  </CardContent>
                </Card>
              )}

              {results.filter(r => r.action !== 'freeform').length === 0 && !isStreaming ? (
                <Card>
                  <CardContent className="flex flex-col items-center py-12 text-center">
                    <Brain className="w-10 h-10 text-muted-foreground/20 mb-3" />
                    <h3 className="font-semibold text-sm">No Results Yet</h3>
                    <p className="text-xs text-muted-foreground max-w-sm mt-1">
                      Use the action buttons below to generate differential diagnoses, prescriptions, or referral letters.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                results.filter(r => r.action !== 'freeform').map((result, idx) => {
                  const { label, icon: Icon } = actionLabels[result.action];
                  const isSaved = savedNoteIds.has(`${result.action}_${result.timestamp.getTime()}`);
                  return (
                    <Card key={idx}>
                      <CardHeader className="pb-2 p-3">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-xs flex items-center gap-2">
                            <Icon className="w-3 h-3 text-primary" />
                            {label}
                          </CardTitle>
                          <div className="flex items-center gap-1">
                            <span className="text-[10px] text-muted-foreground">
                              {format(result.timestamp, "h:mm a")}
                            </span>
                            {isSaved ? (
                              <Badge variant="outline" className="text-[10px] gap-1">
                                <CheckCircle className="w-3 h-3" /> Saved
                              </Badge>
                            ) : (
                              <Button variant="outline" size="sm" className="h-6 text-[10px]" onClick={() => saveToEMR(result)} disabled={isSaving}>
                                {isSaving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3 mr-1" />}
                                Save
                              </Button>
                            )}
                            <Button variant="ghost" size="sm" className="h-6 text-[10px]" onClick={() => exportToPDF(result.content, label)}>
                              <Download className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="p-3 pt-0">
                        <div className="prose prose-sm dark:prose-invert max-w-none text-sm">
                          <ReactMarkdown>{result.content}</ReactMarkdown>
                        </div>
                        {result.action === 'prescription' && (
                          <div className="mt-3 pt-3 border-t">
                            <XPAPrescriptionWallet
                              patientId={p?.id}
                              patientName={p?.full_name || "Patient"}
                              prescriptionContent={result.content}
                              appointmentId={appointment.id}
                            />
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })
              )}
              <div ref={resultsEndRef} />
            </TabsContent>

            {/* Chat Tab */}
            <TabsContent value="chat" className="flex-1 flex flex-col overflow-hidden mt-3">
              <Card className="flex-1 flex flex-col overflow-hidden">
                <CardContent className="flex-1 p-3 space-y-2 overflow-y-auto">
                  {freeformMessages.length === 0 && !isStreaming && (
                    <div className="flex flex-col items-center justify-center h-full text-center py-8">
                      <Stethoscope className="w-8 h-8 text-muted-foreground/20 mb-2" />
                      <p className="text-xs text-muted-foreground">
                        Ask imisi xPA clinical questions — drug interactions, guidelines, investigations...
                      </p>
                    </div>
                  )}
                  {freeformMessages.map((msg, idx) => (
                    <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[85%] rounded-lg p-2.5 text-xs ${
                        msg.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'
                      }`}>
                        {msg.role === 'assistant' ? (
                          <div className="prose prose-sm dark:prose-invert max-w-none">
                            <ReactMarkdown>{msg.content}</ReactMarkdown>
                          </div>
                        ) : (
                          <p>{msg.content}</p>
                        )}
                      </div>
                    </div>
                  ))}
                  {isStreaming && currentAction === 'freeform' && streamingContent && (
                    <div className="flex justify-start">
                      <div className="max-w-[85%] rounded-lg p-2.5 text-xs bg-muted">
                        <div className="prose prose-sm dark:prose-invert max-w-none">
                          <ReactMarkdown>{streamingContent}</ReactMarkdown>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
                <div className="border-t p-2 flex gap-2">
                  <Textarea
                    value={freeformInput}
                    onChange={(e) => setFreeformInput(e.target.value)}
                    placeholder="Ask imisi xPA..."
                    rows={1}
                    className="text-xs resize-none"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        sendFreeform();
                      }
                    }}
                  />
                  <Button size="icon" className="h-8 w-8" onClick={sendFreeform} disabled={isStreaming || !freeformInput.trim()}>
                    {isStreaming ? <Loader2 className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
                  </Button>
                </div>
              </Card>
            </TabsContent>

            {/* History Tab */}
            <TabsContent value="history" className="flex-1 overflow-y-auto mt-3">
              <XPAConsultationHistory patientId={p?.id} patientName={p?.full_name || "Patient"} />
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="mt-3 border-t pt-3 shrink-0">
        <div className="flex items-center justify-between mb-2">
          <Button variant="ghost" size="sm" className="h-6 text-[10px] gap-1" onClick={() => setBottomBarExpanded(!bottomBarExpanded)}>
            {bottomBarExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
            Actions
          </Button>
        </div>
        {bottomBarExpanded && (
          <div className="flex flex-wrap gap-2">
            {(['soap_note', 'differential_diagnosis', 'prescription', 'referral'] as AIAction[]).map(action => {
              const { label, icon: Icon } = actionLabels[action];
              const isActive = currentAction === action;
              return (
                <Button
                  key={action}
                  variant={isActive ? "default" : "outline"}
                  size="sm"
                  className="h-9 gap-1.5 text-xs"
                  onClick={() => { runAction(action); setRightTab("results"); }}
                  disabled={isStreaming || !hasInput}
                >
                  {isActive ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Icon className="w-3.5 h-3.5" />}
                  {label}
                </Button>
              );
            })}
            <div className="flex-1" />
            <Button
              onClick={onComplete}
              className="gap-1.5 text-xs h-9"
            >
              <CheckCircle className="w-3.5 h-3.5" />
              Complete & Next
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default XPAConsultationV2;
