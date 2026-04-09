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
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import { useSpeechToText } from "@/hooks/useSpeechToText";
import XPAConsultationHistory from "./XPAConsultationHistory";
import XPAPrescriptionWallet from "./XPAPrescriptionWallet";
import XPAHmoPreAuth from "./XPAHmoPreAuth";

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

interface XPAConsultationProps {
  appointment: QueueAppointment;
  providerName: string;
  providerType: string;
  providerId: string;
  onComplete: () => void;
  onBack: () => void;
}

type AIAction = 'soap_note' | 'differential_diagnosis' | 'prescription' | 'referral' | 'freeform';

interface AIResult {
  action: AIAction;
  content: string;
  timestamp: Date;
}

const CONSULTATION_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/consultation-assistant`;

const XPAConsultation = ({ appointment, providerName, providerType, providerId, onComplete, onBack }: XPAConsultationProps) => {
  const { toast } = useToast();
  const p = appointment.patient;
  const [consultationNotes, setConsultationNotes] = useState("");
  const [chiefComplaint, setChiefComplaint] = useState(appointment.patient_notes || "");
  const [language, setLanguage] = useState<string>("english");
  const [isStreaming, setIsStreaming] = useState(false);
  const [currentAction, setCurrentAction] = useState<AIAction | null>(null);
  const [results, setResults] = useState<AIResult[]>([]);
  const [activeTab, setActiveTab] = useState("patient");
  const [freeformInput, setFreeformInput] = useState("");
  const [freeformMessages, setFreeformMessages] = useState<Array<{ role: string; content: string }>>([]);
  const [streamingContent, setStreamingContent] = useState("");
  const [savedNoteIds, setSavedNoteIds] = useState<Set<string>>(new Set());
  const [isSaving, setIsSaving] = useState(false);
  const resultsEndRef = useRef<HTMLDivElement>(null);

  // Voice dictation for Chief Complaint
  const chiefComplaintSTT = useSpeechToText({
    language,
    onTranscript: useCallback((text: string) => {
      setChiefComplaint(prev => prev ? prev + " " + text : text);
    }, []),
  });

  // Voice dictation for Consultation Notes
  const consultationNotesSTT = useSpeechToText({
    language,
    onTranscript: useCallback((text: string) => {
      setConsultationNotes(prev => prev ? prev + " " + text : text);
    }, []),
  });

  const getAge = (dob: string | null) => {
    if (!dob) return null;
    return Math.floor((Date.now() - new Date(dob).getTime()) / 31557600000);
  };

  const getBMI = () => {
    if (!p?.height_cm || !p?.weight_kg) return null;
    return (p.weight_kg / ((p.height_cm / 100) ** 2)).toFixed(1);
  };

  const streamAI = async (action: AIAction, messages: Array<{ role: string; content: string }>) => {
    setIsStreaming(true);
    setCurrentAction(action);
    setStreamingContent("");

    try {
      const { data: { session } } = await (await import("@/integrations/supabase/client")).supabase.auth.getSession();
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
              setStreamingContent(fullContent);
            }
          } catch {
            // Only re-buffer if this was the last line (no more newlines ahead = incomplete chunk)
            if (buffer.length === 0) {
              buffer = line;
              break;
            }
            // Otherwise skip the malformed line to avoid infinite loop
            console.warn("Skipping malformed SSE line:", line);
          }
        }
      }

      setResults(prev => [...prev, { action, content: fullContent, timestamp: new Date() }]);

      if (action === 'freeform') {
        setFreeformMessages(prev => [
          ...prev,
          { role: "assistant", content: fullContent },
        ]);
      }
    } catch (err: any) {
      toast({ title: "AI Error", description: err.message, variant: "destructive" });
    } finally {
      setIsStreaming(false);
      setCurrentAction(null);
      setStreamingContent("");
    }
  };

  const runAction = (action: AIAction) => {
    const userMessage = action === 'freeform'
      ? `Chief complaint: ${chiefComplaint}\n\nConsultation notes: ${consultationNotes}`
      : `Chief complaint: ${chiefComplaint}\n\nProvider's consultation notes:\n${consultationNotes}\n\nService type: ${appointment.service_type || "General consultation"}`;

    streamAI(action, [{ role: "user", content: userMessage }]);
  };

  const sendFreeform = () => {
    if (!freeformInput.trim()) return;
    const msg = { role: "user" as const, content: freeformInput };
    const allMessages = [
      ...freeformMessages,
      msg,
    ];
    setFreeformMessages(prev => [...prev, msg]);
    setFreeformInput("");
    streamAI('freeform', allMessages);
  };

  const actionLabels: Record<AIAction, { label: string; icon: any }> = {
    soap_note: { label: "SOAP Note", icon: FileText },
    differential_diagnosis: { label: "Differential Dx", icon: Brain },
    prescription: { label: "Prescription", icon: Pill },
    referral: { label: "Referral", icon: ArrowRightLeft },
    freeform: { label: "AI Chat", icon: Stethoscope },
  };

  const exportToPDF = (result: AIResult) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    printWindow.document.write(`
      <html><head><title>imisi xPA - ${actionLabels[result.action].label}</title>
      <style>body{font-family:Arial,sans-serif;max-width:800px;margin:40px auto;padding:0 20px;line-height:1.6}
      h1,h2,h3{color:#1a365d} .header{border-bottom:2px solid #1a365d;padding-bottom:10px;margin-bottom:20px}
      .meta{color:#666;font-size:0.9em}</style></head>
      <body><div class="header"><h1>imisi xPA · ${actionLabels[result.action].label}</h1>
      <p class="meta">Patient: ${p?.full_name} | Provider: ${providerName} | Date: ${format(result.timestamp, "PPP p")}</p></div>
      <div>${result.content.replace(/\n/g, "<br>")}</div></body></html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  const age = getAge(p?.date_of_birth);
  const bmi = getBMI();

  const saveToEMR = async (result: AIResult, idx: number) => {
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
        metadata: result.action === 'prescription' ? { raw_content: result.content.substring(0, 2000) } : {},
      });
      if (error) throw error;
      const uniqueKey = `${result.action}_${result.timestamp.getTime()}`;
      setSavedNoteIds(prev => new Set(prev).add(uniqueKey));
      toast({ title: `${actionLabels[result.action].label} saved to patient records ✓` });
    } catch (err: any) {
      toast({ title: "Failed to save", description: err.message, variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  // Check if we have a prescription result for wallet integration
  const latestPrescription = results.find(r => r.action === 'prescription');

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={onBack}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2">
              <Stethoscope className="w-5 h-5 text-primary" />
              Active Consultation
            </h1>
            <p className="text-sm text-muted-foreground">
              {p?.full_name} · {appointment.service_type || "General"} · {appointment.appointment_time}
            </p>
          </div>
        </div>
        <Button onClick={onComplete} variant="default" className="gap-1.5">
          <CheckCircle className="w-4 h-4" />
          Complete & Next Patient
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left Column: Patient Context + Notes */}
        <div className="lg:col-span-1 space-y-4">
          {/* Patient EMR Summary */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <User className="w-4 h-4" />
                Patient Profile
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <p className="text-muted-foreground text-xs">Name</p>
                  <p className="font-medium">{p?.full_name}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Age/Gender</p>
                  <p className="font-medium">
                    {age ? `${age}yrs` : "N/A"}{p?.gender ? ` · ${p.gender}` : ""}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Blood Group</p>
                  <p className="font-medium">{p?.blood_group || "N/A"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Genotype</p>
                  <p className="font-medium">{p?.genotype || "N/A"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">BMI</p>
                  <p className="font-medium">{bmi || "N/A"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Phone</p>
                  <p className="font-medium">{p?.phone_number}</p>
                </div>
              </div>

              {p?.allergies && (
                <div className="p-2 bg-red-50 dark:bg-red-900/20 rounded border border-red-200 dark:border-red-800">
                  <p className="text-xs font-medium text-red-700 dark:text-red-400 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> Allergies
                  </p>
                  <p className="text-xs mt-0.5">{p.allergies}</p>
                </div>
              )}

              {p?.chronic_conditions && (
                <div className="p-2 bg-orange-50 dark:bg-orange-900/20 rounded border border-orange-200 dark:border-orange-800">
                  <p className="text-xs font-medium text-orange-700 dark:text-orange-400 flex items-center gap-1">
                    <Heart className="w-3 h-3" /> Chronic Conditions
                  </p>
                  <p className="text-xs mt-0.5">{p.chronic_conditions}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Chief Complaint */}
          {/* HMO Pre-Auth Status */}
          <XPAHmoPreAuth patientId={p?.id} serviceType={appointment.service_type} />
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">Chief Complaint</CardTitle>
                {chiefComplaintSTT.isSupported && (
                  <Button
                    variant={chiefComplaintSTT.isListening ? "destructive" : "outline"}
                    size="sm"
                    className="h-7 gap-1 text-xs"
                    onClick={chiefComplaintSTT.toggle}
                  >
                    {chiefComplaintSTT.isListening ? <MicOff className="w-3 h-3" /> : <Mic className="w-3 h-3" />}
                    {chiefComplaintSTT.isListening ? "Stop" : "Dictate"}
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <Textarea
                value={chiefComplaint}
                onChange={(e) => setChiefComplaint(e.target.value)}
                placeholder="Patient's chief complaint..."
                rows={3}
                className="text-sm"
              />
              {chiefComplaintSTT.isListening && chiefComplaintSTT.interimTranscript && (
                <p className="text-xs text-muted-foreground mt-1 italic animate-pulse">
                  🎙️ {chiefComplaintSTT.interimTranscript}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Consultation Notes */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">Consultation Notes</CardTitle>
                {consultationNotesSTT.isSupported && (
                  <Button
                    variant={consultationNotesSTT.isListening ? "destructive" : "outline"}
                    size="sm"
                    className="h-7 gap-1 text-xs"
                    onClick={consultationNotesSTT.toggle}
                  >
                    {consultationNotesSTT.isListening ? <MicOff className="w-3 h-3" /> : <Mic className="w-3 h-3" />}
                    {consultationNotesSTT.isListening ? "Stop" : "Dictate"}
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <Textarea
                value={consultationNotes}
                onChange={(e) => setConsultationNotes(e.target.value)}
                placeholder="Type or dictate your clinical findings, examination results, observations..."
                rows={8}
                className="text-sm"
              />
              {consultationNotesSTT.isListening && consultationNotesSTT.interimTranscript && (
                <p className="text-xs text-muted-foreground italic animate-pulse">
                  🎙️ {consultationNotesSTT.interimTranscript}
                </p>
              )}
              <div className="flex items-center gap-2">
                <Languages className="w-4 h-4 text-muted-foreground" />
                <Select value={language} onValueChange={setLanguage}>
                  <SelectTrigger className="w-[150px] h-8 text-xs">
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
                <span className="text-[10px] text-muted-foreground">Patient-facing language</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: AI Actions & Results */}
        <div className="lg:col-span-2 space-y-4">
          {/* AI Action Buttons */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Brain className="w-4 h-4 text-primary" />
                xPA AI Actions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {(['soap_note', 'differential_diagnosis', 'prescription', 'referral'] as AIAction[]).map(action => {
                  const { label, icon: Icon } = actionLabels[action];
                  const isActive = currentAction === action;
                  return (
                    <Button
                      key={action}
                      variant={isActive ? "default" : "outline"}
                      className="h-auto py-3 flex flex-col gap-1.5"
                      onClick={() => runAction(action)}
                      disabled={isStreaming || (!consultationNotes.trim() && !chiefComplaint.trim())}
                    >
                      {isActive ? <Loader2 className="w-5 h-5 animate-spin" /> : <Icon className="w-5 h-5" />}
                      <span className="text-xs">{label}</span>
                    </Button>
                  );
                })}
              </div>
              {!consultationNotes.trim() && !chiefComplaint.trim() && (
                <p className="text-xs text-muted-foreground mt-2 text-center">
                  Enter a chief complaint or consultation notes to enable AI actions
                </p>
              )}
            </CardContent>
          </Card>

          {/* Results Area */}
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="w-full justify-start overflow-x-auto">
              <TabsTrigger value="patient">Patient Info</TabsTrigger>
              <TabsTrigger value="results">
                AI Results {results.length > 0 && <Badge className="ml-1.5 text-[10px]">{results.length}</Badge>}
              </TabsTrigger>
              <TabsTrigger value="chat">AI Chat</TabsTrigger>
              <TabsTrigger value="history" className="gap-1">
                <History className="w-3 h-3" /> History
              </TabsTrigger>
            </TabsList>

            <TabsContent value="patient" className="mt-3">
              <Card>
                <CardContent className="p-4">
                  <div className="prose prose-sm dark:prose-invert max-w-none">
                    <h3>Patient Summary</h3>
                    <table className="text-sm">
                      <tbody>
                        <tr><td className="font-medium pr-4">Name</td><td>{p?.full_name}</td></tr>
                        <tr><td className="font-medium pr-4">Age</td><td>{age ? `${age} years` : "N/A"}</td></tr>
                        <tr><td className="font-medium pr-4">Gender</td><td>{p?.gender || "N/A"}</td></tr>
                        <tr><td className="font-medium pr-4">Blood Group</td><td>{p?.blood_group || "N/A"}</td></tr>
                        <tr><td className="font-medium pr-4">Genotype</td><td>{p?.genotype || "N/A"}</td></tr>
                        <tr><td className="font-medium pr-4">Height</td><td>{p?.height_cm ? `${p.height_cm} cm` : "N/A"}</td></tr>
                        <tr><td className="font-medium pr-4">Weight</td><td>{p?.weight_kg ? `${p.weight_kg} kg` : "N/A"}</td></tr>
                        <tr><td className="font-medium pr-4">BMI</td><td>{bmi || "N/A"}</td></tr>
                        <tr><td className="font-medium pr-4">Allergies</td><td>{p?.allergies || "None"}</td></tr>
                        <tr><td className="font-medium pr-4">Chronic Conditions</td><td>{p?.chronic_conditions || "None"}</td></tr>
                        <tr><td className="font-medium pr-4">Address</td><td>{p?.address || "N/A"}</td></tr>
                        <tr><td className="font-medium pr-4">Phone</td><td>{p?.phone_number}</td></tr>
                      </tbody>
                    </table>
                    {appointment.patient_notes && (
                      <>
                        <h3>Chief Complaint</h3>
                        <p>{appointment.patient_notes}</p>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="results" className="mt-3 space-y-4">
              {/* Streaming result */}
              {isStreaming && streamingContent && currentAction !== 'freeform' && (
                <Card className="border-primary/30">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-primary" />
                      Generating {actionLabels[currentAction!]?.label}...
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="prose prose-sm dark:prose-invert max-w-none">
                      <ReactMarkdown>{streamingContent}</ReactMarkdown>
                    </div>
                  </CardContent>
                </Card>
              )}

              {results.filter(r => r.action !== 'freeform').length === 0 && !isStreaming ? (
                <Card>
                  <CardContent className="flex flex-col items-center py-12 text-center">
                    <Brain className="w-12 h-12 text-muted-foreground/30 mb-4" />
                    <h3 className="font-semibold">No AI Results Yet</h3>
                    <p className="text-sm text-muted-foreground max-w-sm mt-1">
                      Enter consultation notes and click an AI action button to generate clinical documentation.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                results.filter(r => r.action !== 'freeform').map((result, idx) => {
                  const { label, icon: Icon } = actionLabels[result.action];
                  return (
                    <Card key={idx}>
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-sm flex items-center gap-2">
                            <Icon className="w-4 h-4 text-primary" />
                            {label}
                          </CardTitle>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] text-muted-foreground">
                              {format(result.timestamp, "h:mm a")}
                            </span>
                            {savedNoteIds.has(`${result.action}_${result.timestamp.getTime()}`) ? (
                              <Badge variant="outline" className="text-[10px] gap-1">
                                <CheckCircle className="w-3 h-3" /> Saved
                              </Badge>
                            ) : (
                              <Button variant="outline" size="sm" onClick={() => saveToEMR(result, idx)} disabled={isSaving}>
                                {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" /> : <Save className="w-3.5 h-3.5 mr-1" />}
                                Save
                              </Button>
                            )}
                            <Button variant="ghost" size="sm" onClick={() => exportToPDF(result)}>
                              <Download className="w-3.5 h-3.5 mr-1" />
                              Export
                            </Button>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="prose prose-sm dark:prose-invert max-w-none">
                          <ReactMarkdown>{result.content}</ReactMarkdown>
                        </div>
                        {/* Prescription wallet integration */}
                        {result.action === 'prescription' && (
                          <div className="mt-4 pt-4 border-t">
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

            <TabsContent value="chat" className="mt-3">
              <Card className="flex flex-col" style={{ minHeight: "400px" }}>
                <CardContent className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[500px]">
                  {freeformMessages.length === 0 && !isStreaming && (
                    <div className="flex flex-col items-center justify-center h-full text-center py-12">
                      <Stethoscope className="w-10 h-10 text-muted-foreground/30 mb-3" />
                      <p className="text-sm text-muted-foreground">
                        Ask xPA anything clinical — drug interactions, investigation interpretation, guidelines...
                      </p>
                    </div>
                  )}

                  {freeformMessages.map((msg, idx) => (
                    <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[85%] rounded-lg p-3 text-sm ${
                        msg.role === 'user'
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted'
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
                      <div className="max-w-[85%] rounded-lg p-3 text-sm bg-muted">
                        <div className="prose prose-sm dark:prose-invert max-w-none">
                          <ReactMarkdown>{streamingContent}</ReactMarkdown>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>

                <div className="border-t p-3 flex gap-2">
                  <Textarea
                    value={freeformInput}
                    onChange={(e) => setFreeformInput(e.target.value)}
                    placeholder="Ask xPA a clinical question..."
                    rows={1}
                    className="text-sm resize-none"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        sendFreeform();
                      }
                    }}
                  />
                  <Button size="icon" onClick={sendFreeform} disabled={isStreaming || !freeformInput.trim()}>
                    {isStreaming ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  </Button>
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="history" className="mt-3">
              <XPAConsultationHistory patientId={p?.id} patientName={p?.full_name || "Patient"} />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
};

export default XPAConsultation;
