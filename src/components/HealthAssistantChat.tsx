import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Sparkles, Send, Bot, User, LogOut, RotateCcw, Calendar, CheckCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import type { Database } from "@/integrations/supabase/types";

type ProviderType = Database["public"]["Enums"]["provider_type"];

interface Message {
  id: string;
  role: "assistant" | "user";
  content: string;
}

interface BookingAction {
  provider_type: string;
  date: string;
  time: string;
  service_type: string;
  notes: string;
}

interface BookingResult {
  success: boolean;
  appointmentId?: string;
  providerName?: string;
  error?: string;
}

const getInitialMessage = (name?: string): Message => ({
  id: "1",
  role: "assistant",
  content: name 
    ? `Welcome back, ${name}! I'm imisi, your personal health assistant. How can I help you today?`
    : "Hi! I'm imisi, your personal health assistant. Tell me how you're feeling or what health concerns you have, and I'll help you understand your symptoms and connect you with the right care.",
});

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/health-assistant`;

const HealthAssistantChat = () => {
  const [messages, setMessages] = useState<Message[]>([getInitialMessage()]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [patientName, setPatientName] = useState<string | null>(null);
  const [patientId, setPatientId] = useState<string | null>(null);
  const [patientLocation, setPatientLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [pendingBooking, setPendingBooking] = useState<BookingAction | null>(null);
  const [isBooking, setIsBooking] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Get user's location for proximity-based provider matching
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setPatientLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        (error) => {
          console.log("Location access denied or unavailable:", error.message);
        }
      );
    }
  }, []);

  // Load patient profile and chat history when user is authenticated
  useEffect(() => {
    const loadPatientDataAndHistory = async () => {
      if (!user) {
        setPatientName(null);
        setPatientId(null);
        setMessages([getInitialMessage()]);
        setIsLoadingHistory(false);
        return;
      }

      try {
        // Fetch patient profile for personalized greeting and ID
        const { data: patientData } = await supabase
          .from("patients")
          .select("id, full_name, latitude, longitude")
          .eq("user_id", user.id)
          .maybeSingle();

        const name = patientData?.full_name || null;
        setPatientName(name);
        setPatientId(patientData?.id || null);
        
        // Use stored location if available and no GPS
        if (patientData?.latitude && patientData?.longitude && !patientLocation) {
          setPatientLocation({
            lat: Number(patientData.latitude),
            lng: Number(patientData.longitude),
          });
        }

        // Fetch chat history
        const { data: chatData, error: chatError } = await supabase
          .from("chat_messages")
          .select("id, role, content, created_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: true });

        if (chatError) throw chatError;

        if (chatData && chatData.length > 0) {
          const loadedMessages: Message[] = chatData.map((msg) => ({
            id: msg.id,
            role: msg.role as "user" | "assistant",
            content: msg.content,
          }));
          setMessages([getInitialMessage(name || undefined), ...loadedMessages]);
        } else {
          setMessages([getInitialMessage(name || undefined)]);
        }
      } catch (error) {
        console.error("Error loading patient data:", error);
        setMessages([getInitialMessage()]);
      } finally {
        setIsLoadingHistory(false);
      }
    };

    loadPatientDataAndHistory();
  }, [user]);

  // Parse booking action from AI response
  const parseBookingAction = (content: string): BookingAction | null => {
    const bookingMatch = content.match(/\[BOOK_APPOINTMENT:(\{.*?\})\]/);
    if (bookingMatch) {
      try {
        return JSON.parse(bookingMatch[1]) as BookingAction;
      } catch (e) {
        console.error("Failed to parse booking action:", e);
      }
    }
    return null;
  };

  // Remove booking action from displayed content
  const cleanMessageContent = (content: string): string => {
    return content.replace(/\[BOOK_APPOINTMENT:\{.*?\}\]/g, "").trim();
  };

  // Find nearest provider and book appointment
  const executeBooking = async (booking: BookingAction): Promise<BookingResult> => {
    if (!patientId) {
      return { success: false, error: "Please complete your patient profile first" };
    }

    try {
      setIsBooking(true);

      // Validate provider type
      const validProviderTypes: ProviderType[] = ["doctor", "caregiver", "hospital", "lab", "pharmacy", "chemist", "others"];
      const providerType = validProviderTypes.includes(booking.provider_type as ProviderType)
        ? (booking.provider_type as ProviderType)
        : "doctor";

      // Find nearest verified provider
      const { data: providers, error: providerError } = await supabase
        .from("providers")
        .select("id, full_name, provider_type, latitude, longitude")
        .eq("verification_status", "approved")
        .eq("provider_type", providerType);

      if (providerError) throw providerError;

      if (!providers || providers.length === 0) {
        return { success: false, error: `No verified ${booking.provider_type}s available at this time` };
      }

      // Find closest provider based on location
      let selectedProvider = providers[0];
      
      if (patientLocation && providers.length > 1) {
        const providersWithDistance = providers
          .filter(p => p.latitude && p.longitude)
          .map(p => ({
            ...p,
            distance: Math.sqrt(
              Math.pow((Number(p.latitude) - patientLocation.lat) * 111, 2) +
              Math.pow((Number(p.longitude) - patientLocation.lng) * 111 * Math.cos(patientLocation.lat * Math.PI / 180), 2)
            ),
          }))
          .sort((a, b) => a.distance - b.distance);

        if (providersWithDistance.length > 0) {
          selectedProvider = providersWithDistance[0];
        }
      }

      // Create the appointment
      const { data: appointment, error: appointmentError } = await supabase
        .from("appointments")
        .insert({
          patient_id: patientId,
          provider_id: selectedProvider.id,
          appointment_date: booking.date,
          appointment_time: booking.time,
          service_type: booking.service_type,
          notes: booking.notes,
          status: "pending",
        })
        .select("id")
        .single();

      if (appointmentError) throw appointmentError;

      // Send confirmation notification (non-blocking)
      try {
        await supabase.functions.invoke("send-appointment-notification", {
          body: { appointmentId: appointment.id, type: "confirmation" },
        });
      } catch (notifyError) {
        console.error("Failed to send notification:", notifyError);
        // Don't fail the booking if notification fails
      }

      return {
        success: true,
        appointmentId: appointment.id,
        providerName: selectedProvider.full_name,
      };
    } catch (error) {
      console.error("Booking error:", error);
      return { success: false, error: "Failed to book appointment. Please try again." };
    } finally {
      setIsBooking(false);
    }
  };

  // Handle booking confirmation
  const handleConfirmBooking = async () => {
    if (!pendingBooking) return;

    const result = await executeBooking(pendingBooking);
    setPendingBooking(null);

    if (result.success) {
      const confirmationMessage: Message = {
        id: Date.now().toString(),
        role: "assistant",
        content: `✅ **Appointment Booked!**\n\nI've scheduled your appointment with **${result.providerName}** for ${format(new Date(pendingBooking.date), "MMMM d, yyyy")} at ${pendingBooking.time}.\n\nService: ${pendingBooking.service_type}\n\nYou can view and manage your appointments in the Appointments section. The provider will confirm your appointment shortly.`,
      };
      setMessages(prev => [...prev, confirmationMessage]);
      await saveMessage("assistant", confirmationMessage.content);
      
      toast({
        title: "Appointment booked!",
        description: `Your appointment with ${result.providerName} has been scheduled.`,
      });
    } else {
      const errorMessage: Message = {
        id: Date.now().toString(),
        role: "assistant",
        content: `❌ I couldn't complete the booking: ${result.error}\n\nWould you like me to try a different date/time or provider type?`,
      };
      setMessages(prev => [...prev, errorMessage]);
      await saveMessage("assistant", errorMessage.content);
    }
  };

  const handleCancelBooking = () => {
    setPendingBooking(null);
    const cancelMessage: Message = {
      id: Date.now().toString(),
      role: "assistant",
      content: "No problem! The booking has been cancelled. Let me know if you'd like to schedule for a different time or if there's anything else I can help you with.",
    };
    setMessages(prev => [...prev, cancelMessage]);
  };

  // Save message to database
  const saveMessage = async (role: "user" | "assistant", content: string) => {
    if (!user) return null;

    try {
      const { data, error } = await supabase
        .from("chat_messages")
        .insert({
          user_id: user.id,
          role,
          content,
        })
        .select("id")
        .single();

      if (error) throw error;
      return data?.id;
    } catch (error) {
      console.error("Error saving message:", error);
      return null;
    }
  };

  const streamChat = async (userMessages: { role: string; content: string }[]) => {
    // Get current session for authentication
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      throw new Error("Please sign in to use the health assistant");
    }

    const resp = await fetch(CHAT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ messages: userMessages }),
    });

    if (!resp.ok) {
      const errorData = await resp.json().catch(() => ({}));
      throw new Error(errorData.error || "Failed to get response");
    }

    if (!resp.body) throw new Error("No response body");

    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    let textBuffer = "";
    let assistantContent = "";

    // Create assistant message placeholder
    const assistantId = Date.now().toString();
    setMessages(prev => [...prev, { id: assistantId, role: "assistant", content: "" }]);

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      
      textBuffer += decoder.decode(value, { stream: true });

      let newlineIndex: number;
      while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
        let line = textBuffer.slice(0, newlineIndex);
        textBuffer = textBuffer.slice(newlineIndex + 1);

        if (line.endsWith("\r")) line = line.slice(0, -1);
        if (line.startsWith(":") || line.trim() === "") continue;
        if (!line.startsWith("data: ")) continue;

        const jsonStr = line.slice(6).trim();
        if (jsonStr === "[DONE]") break;

        try {
          const parsed = JSON.parse(jsonStr);
          const content = parsed.choices?.[0]?.delta?.content as string | undefined;
          if (content) {
            assistantContent += content;
            setMessages(prev => 
              prev.map(m => m.id === assistantId ? { ...m, content: assistantContent } : m)
            );
          }
        } catch {
          // Re-buffer partial JSON
          textBuffer = line + "\n" + textBuffer;
          break;
        }
      }
    }

    // Final flush
    if (textBuffer.trim()) {
      for (let raw of textBuffer.split("\n")) {
        if (!raw) continue;
        if (raw.endsWith("\r")) raw = raw.slice(0, -1);
        if (raw.startsWith(":") || raw.trim() === "") continue;
        if (!raw.startsWith("data: ")) continue;
        const jsonStr = raw.slice(6).trim();
        if (jsonStr === "[DONE]") continue;
        try {
          const parsed = JSON.parse(jsonStr);
          const content = parsed.choices?.[0]?.delta?.content as string | undefined;
          if (content) {
            assistantContent += content;
            setMessages(prev => 
              prev.map(m => m.id === assistantId ? { ...m, content: assistantContent } : m)
            );
          }
        } catch { /* ignore */ }
      }
    }

    // Check for booking action in the response
    const bookingAction = parseBookingAction(assistantContent);
    if (bookingAction) {
      // Clean the message content and show booking confirmation UI
      const cleanedContent = cleanMessageContent(assistantContent);
      setMessages(prev => 
        prev.map(m => m.id === assistantId ? { ...m, content: cleanedContent } : m)
      );
      setPendingBooking(bookingAction);
      
      // Save cleaned message to database
      if (cleanedContent) {
        const savedId = await saveMessage("assistant", cleanedContent);
        if (savedId) {
          setMessages(prev => 
            prev.map(m => m.id === assistantId ? { ...m, id: savedId } : m)
          );
        }
      }
    } else {
      // Save assistant message to database and update the ID
      if (assistantContent) {
        const savedId = await saveMessage("assistant", assistantContent);
        if (savedId) {
          setMessages(prev => 
            prev.map(m => m.id === assistantId ? { ...m, id: savedId } : m)
          );
        }
      }
    }

    return assistantContent;
  };

  const handleSend = async () => {
    if (!input.trim() || isTyping) return;

    const userContent = input.trim();
    
    // Save user message first if authenticated
    const savedUserId = await saveMessage("user", userContent);

    const userMessage: Message = {
      id: savedUserId || Date.now().toString(),
      role: "user",
      content: userContent,
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput("");
    setIsTyping(true);

    try {
      // Prepare messages for API (exclude initial message id, include only role and content)
      const apiMessages = newMessages
        .filter(m => m.id !== "1") // Exclude initial greeting for API
        .map(({ role, content }) => ({ role, content }));

      await streamChat(apiMessages);
    } catch (error) {
      console.error("Chat error:", error);
      toast({
        title: "Connection issue",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive",
      });
      // Remove the empty assistant message on error
      setMessages(prev => prev.filter(m => m.content !== ""));
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSignOut = async () => {
    await signOut();
    setPatientName(null);
    setMessages([getInitialMessage()]);
    toast({
      title: "Signed out",
      description: "Your chat history has been saved.",
    });
  };

  const handleClearChat = () => {
    setMessages([getInitialMessage(patientName || undefined)]);
    toast({
      title: "Chat cleared",
      description: "Starting a fresh conversation. Your history is still saved.",
    });
  };

  const quickPrompts = [
    "I have a headache",
    "Find a doctor near me",
    "Book a lab test",
    "Emergency help",
  ];

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-card rounded-2xl shadow-elevated border border-border/50 overflow-hidden">
        {/* Chat Header */}
        <div className="bg-primary/5 dark:bg-[#000ec3] px-4 py-3 border-b border-border/50 dark:border-[#000ec3] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 dark:bg-white flex items-center justify-center">
              <Bot className="w-5 h-5 text-primary dark:text-[#000ec3]" />
            </div>
            <div>
              <h3 className="font-semibold text-secondary dark:text-white text-sm">imisi Health Assistant</h3>
              <p className="text-xs text-muted-foreground dark:text-white/80 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                Online • Ready to help
              </p>
            </div>
          </div>
          
          {/* Header actions */}
          <div className="flex items-center gap-1">
            {messages.length > 1 && !isLoadingHistory && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearChat}
                className="text-muted-foreground hover:text-foreground dark:text-white dark:hover:text-white/80 dark:hover:bg-white/10"
                title="Start new conversation"
              >
                <RotateCcw className="w-4 h-4" />
              </Button>
            )}
            {user && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleSignOut}
                className="text-muted-foreground hover:text-foreground dark:text-white dark:hover:text-white/80 dark:hover:bg-white/10"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sign out
              </Button>
            )}
          </div>
        </div>

        {/* Messages Area */}
        <div className="h-64 overflow-y-auto p-4 space-y-4 bg-gradient-to-b from-background to-muted/20">
          {isLoadingHistory ? (
            <div className="flex items-center justify-center h-full">
              <div className="flex gap-1">
                <span className="w-2 h-2 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: "0ms" }} />
                <span className="w-2 h-2 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: "150ms" }} />
                <span className="w-2 h-2 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: "300ms" }} />
              </div>
            </div>
          ) : (
            messages.map((message) => (
              <div
                key={message.id}
                className={`flex gap-3 ${message.role === "user" ? "flex-row-reverse" : ""}`}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                    message.role === "assistant"
                      ? "bg-primary/10"
                      : "bg-accent/10"
                  }`}
                >
                  {message.role === "assistant" ? (
                    <Bot className="w-4 h-4 text-primary" />
                  ) : (
                    <User className="w-4 h-4 text-accent" />
                  )}
                </div>
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                    message.role === "assistant"
                      ? "bg-card border border-border/50 text-foreground"
                      : "bg-primary text-primary-foreground"
                  }`}
                >
                  {message.content || (
                    <div className="flex gap-1">
                      <span className="w-2 h-2 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: "0ms" }} />
                      <span className="w-2 h-2 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: "150ms" }} />
                      <span className="w-2 h-2 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: "300ms" }} />
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
          
          {/* Booking Confirmation Card */}
          {pendingBooking && (
            <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2 text-primary">
                <Calendar className="w-5 h-5" />
                <span className="font-semibold text-sm">Confirm Appointment</span>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Provider Type:</span>
                  <span className="font-medium capitalize">{pendingBooking.provider_type}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Date:</span>
                  <span className="font-medium">{format(new Date(pendingBooking.date), "MMMM d, yyyy")}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Time:</span>
                  <span className="font-medium">{pendingBooking.time}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Service:</span>
                  <span className="font-medium">{pendingBooking.service_type}</span>
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <Button
                  onClick={handleConfirmBooking}
                  disabled={isBooking}
                  size="sm"
                  className="flex-1"
                >
                  {isBooking ? (
                    <>
                      <Sparkles className="w-4 h-4 mr-2 animate-pulse" />
                      Booking...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Confirm Booking
                    </>
                  )}
                </Button>
                <Button
                  onClick={handleCancelBooking}
                  disabled={isBooking}
                  variant="outline"
                  size="sm"
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Prompts */}
        {messages.length <= 1 && !isLoadingHistory && (
          <div className="px-4 pb-2 flex flex-wrap gap-2">
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                onClick={() => {
                  setInput(prompt);
                  inputRef.current?.focus();
                }}
                className="px-3 py-1.5 bg-muted hover:bg-muted/80 border border-border/50 rounded-full text-xs font-medium text-muted-foreground hover:text-foreground transition-all"
              >
                {prompt}
              </button>
            ))}
          </div>
        )}

        {/* Sign in prompt for guests */}
        {!user && !isLoadingHistory && (
          <div className="px-4 pb-2">
            <div className="bg-primary/5 rounded-lg p-3 flex items-center justify-between">
              <p className="text-xs text-muted-foreground">
                Sign in to save your chat history
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/patient-auth")}
                className="text-xs h-7"
              >
                Sign in
              </Button>
            </div>
          </div>
        )}

        {/* Input Area */}
        <div className="p-3 border-t border-border/50 bg-card">
          <div className="flex items-center gap-2">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Describe your symptoms or ask a health question..."
              className="flex-1 bg-muted/50 border border-border/50 rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/50 transition-all"
              disabled={isTyping || isLoadingHistory}
            />
            <Button
              onClick={handleSend}
              disabled={!input.trim() || isTyping || isLoadingHistory}
              variant="hero"
              size="icon"
              className="h-11 w-11 rounded-xl shrink-0"
            >
              {isTyping ? (
                <Sparkles className="w-4 h-4 animate-pulse" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>
      </div>
      
      <p className="text-center text-xs text-muted-foreground mt-3">
        <Sparkles className="w-3 h-3 inline mr-1" />
        Powered by AI • Not a substitute for professional medical advice
      </p>
    </div>
  );
};

export default HealthAssistantChat;
