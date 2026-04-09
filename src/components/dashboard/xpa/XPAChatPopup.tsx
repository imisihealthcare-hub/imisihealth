import { useState, useRef, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  Stethoscope, X, Send, Loader2, Mic, MicOff, Bot, User,
  Minimize2, Maximize2, Sparkles, Pin, Check,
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

  // SOAP note patterns
  if (
    /\bsoap\b/.test(lower) ||
    /\b(write|generate|create|draft)\b.*\b(note|documentation|clinic(al)?\s*note)\b/.test(lower) ||
    /\bdocument\s*(this|the)\s*(visit|consultation|encounter)\b/.test(lower) ||
    /\bsubjective\b.*\bobjective\b/.test(lower)
  ) {
    return "soap_note";
  }

  // Differential diagnosis patterns
  if (
    /\bdifferential\b/.test(lower) ||
    /\bddx\b/.test(lower) ||
    /\b(what|list)\b.*\b(diagnosis|diagnoses|conditions?)\b.*\b(could|might|for)\b/.test(lower) ||
    /\bwhat\s*(could|can|might)\s*(this|it)\s*be\b/.test(lower) ||
    /\brule\s*out\b/.test(lower)
  ) {
    return "differential_diagnosis";
  }

  // Prescription patterns
  if (
    /\b(prescri(be|ption)|rx|medication|drug|treat(ment)?|dose|dosage)\b/.test(lower) ||
    /\brecommend\b.*\b(treatment|medication|drug|therapy)\b/.test(lower) ||
    /\bstg\b/.test(lower) ||
    /\bnafdac\b/.test(lower)
  ) {
    return "prescription";
  }

  // Referral patterns
  if (
    /\breferr?(al)?\b/.test(lower) ||
    /\b(refer|send|transfer)\b.*\b(patient|to)\b.*\b(specialist|hospital|surgeon|cardiolog|neurolog|orthop)\b/.test(lower) ||
    /\bdraft\b.*\bletter\b/.test(lower)
  ) {
    return "referral";
  }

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

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      const firstName = providerName.split(" ")[0];
      setMessages([
        {
          id: "greeting",
          role: "assistant",
          content: `Good ${getTimeOfDay()}, Dr. ${firstName}. I'm **xPA**, your clinical workflow assistant.\n\nI can help you with:\n- 📋 **SOAP notes** — just describe the case\n- 🔍 **Differential diagnosis** — give me symptoms\n- 💊 **Prescriptions** — Nigerian STG-compliant\n- 📤 **Referral letters** — professional formatting\n- 🧠 **Clinical questions** — evidence-based answers\n\nI'll automatically detect what you need from your message. How can I assist you today?`,
          timestamp: new Date(),
        },
      ]);
    }
  }, [isOpen]);

  const getTimeOfDay = () => {
    const h = new Date().getHours();
    if (h < 12) return "morning";
    if (h < 17) return "afternoon";
    return "evening";
  };

  const saveToNotes = async (msg: Message) => {
    setSavingId(msg.id);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast({ title: "Not authenticated", variant: "destructive" });
        return;
      }

      // Get provider's internal id
      const { data: provider } = await supabase
        .from("providers")
        .select("id")
        .eq("user_id", session.user.id)
        .maybeSingle();

      if (!provider) {
        toast({ title: "Provider not found", variant: "destructive" });
        return;
      }

      const noteType = msg.detectedAction ? NOTE_TYPE_MAP[msg.detectedAction] : "freeform";

      // Find the user message that preceded this assistant message to use as chief complaint
      const msgIndex = messages.findIndex((m) => m.id === msg.id);
      const precedingUserMsg = messages
        .slice(0, msgIndex)
        .reverse()
        .find((m) => m.role === "user");

      const { error } = await supabase.from("consultation_notes").insert({
        provider_id: provider.id,
        // Use a placeholder patient_id — xPA chat is not tied to a specific patient
        patient_id: provider.id,
        note_type: noteType,
        content: msg.content,
        chief_complaint: precedingUserMsg?.content || null,
        consultation_input: precedingUserMsg?.content || null,
        language: providerSettings?.default_language || "english",
        metadata: { source: "xpa_chat", saved_at: new Date().toISOString() },
      });

      if (error) {
        console.error("Save note error:", error);
        toast({ title: "Failed to save", description: error.message, variant: "destructive" });
      } else {
        setMessages((prev) =>
          prev.map((m) => (m.id === msg.id ? { ...m, saved: true } : m))
        );
        toast({ title: "Saved to notes", description: `${ACTION_LABELS[msg.detectedAction || "freeform"]} note saved successfully.` });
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

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      content: text,
      timestamp: new Date(),
      detectedAction: action,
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
      { id: assistantId, role: "assistant", content: "", timestamp: new Date(), detectedAction: action },
    ]);

    try {
      const controller = new AbortController();
      abortRef.current = controller;

      const { data: { session } } = await supabase.auth.getSession();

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
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearChat = () => {
    setMessages([]);
    setIsOpen(true);
    setTimeout(() => {
      const firstName = providerName.split(" ")[0];
      setMessages([
        {
          id: "greeting",
          role: "assistant",
          content: `Chat cleared. How can I help you, Dr. ${firstName}?`,
          timestamp: new Date(),
        },
      ]);
    }, 100);
  };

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
                  <p className="text-[10px] opacity-80">Clinical AI Assistant</p>
                </div>
                <Badge variant="outline" className="text-[10px] border-primary-foreground/30 text-primary-foreground/80 ml-1">
                  <Sparkles className="w-2.5 h-2.5 mr-0.5" />
                  Live
                </Badge>
              </div>
              <div className="flex items-center gap-1">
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
                  <div className={`max-w-[85%] ${msg.role === "user" ? "" : ""}`}>
                    {/* Action badge for assistant messages */}
                    {msg.role === "assistant" && msg.detectedAction && msg.id !== "greeting" && (
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary/10 text-primary font-medium">
                          {ACTION_LABELS[msg.detectedAction]}
                        </span>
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
                    {/* Save to notes button for completed assistant messages */}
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
                          {savingId === msg.id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : msg.saved ? (
                            <Check className="w-3 h-3" />
                          ) : (
                            <Pin className="w-3 h-3" />
                          )}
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
                  xPA is thinking...
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Actions */}
            {messages.length <= 1 && (
              <div className="px-4 pb-2 flex flex-wrap gap-1.5">
                {[
                  { label: "SOAP Note", prompt: "Help me write a SOAP note for a patient presenting with" },
                  { label: "Differentials", prompt: "What are the differential diagnoses for" },
                  { label: "Rx Guide", prompt: "Recommend Nigerian STG-compliant treatment for" },
                  { label: "Referral", prompt: "Draft a referral letter for a patient with" },
                ].map((action) => (
                  <button
                    key={action.label}
                    onClick={() => setInput(action.prompt + " ")}
                    className="text-[11px] px-2.5 py-1.5 rounded-full border border-border bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                  >
                    {action.label}
                  </button>
                ))}
              </div>
            )}

            {/* Input */}
            <div className="border-t border-border p-3">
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
                  placeholder="Ask xPA anything clinical..."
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
                  {isStreaming ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </Button>
              </div>
              <div className="flex items-center justify-between mt-2">
                <button
                  onClick={clearChat}
                  className="text-[10px] text-muted-foreground hover:text-foreground transition-colors"
                >
                  Clear chat
                </button>
                {/* Show detected action preview */}
                {input.trim() && (
                  <span className="text-[10px] text-muted-foreground">
                    {ACTION_LABELS[detectAction(input)]}
                  </span>
                )}
                {!input.trim() && (
                  <p className="text-[10px] text-muted-foreground">
                    AI-assisted · Always verify clinically
                  </p>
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
