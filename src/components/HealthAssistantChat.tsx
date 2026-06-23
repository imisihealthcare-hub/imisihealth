import { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import { Button } from "@/components/ui/button";
import { Sparkles, Send, Bot, User, LogOut, RotateCcw, Calendar, CheckCircle, Crown } from "lucide-react";

const FREE_MESSAGE_LIMIT = 100;
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { providerDirectory, mapServiceType, mapServiceLabel, getServicesList } from "@/data/providerDirectory";
import type { Database } from "@/integrations/supabase/types";

type ProviderType = Database["public"]["Enums"]["provider_type"];

interface Message {
  id: string;
  role: "assistant" | "user";
  content: string;
}

interface BookingAction {
  provider_type: string;
  provider_name?: string;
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

interface PatientContext {
  full_name: string | null;
  phone_number: string | null;
  address: string | null;
  date_of_birth: string | null;
  gender: string | null;
  blood_group: string | null;
  genotype: string | null;
  height_cm: number | null;
  weight_kg: number | null;
  allergies: string | null;
  chronic_conditions: string | null;
  latitude: number | null;
  longitude: number | null;
}

interface NearbyProvider {
  name: string;
  type: string;
  specialty: string;
  location: string;
  phone: string;
  verified: boolean;
  distance_km: number;
  availability: string;
  services: string;
}

const getInitialMessage = (name?: string): Message => ({
  id: "1",
  role: "assistant",
  content: name 
    ? `Welcome back, ${name.split(" ")[0]}! 👋 I'm **imisi**, your personal health assistant. I can help you understand your symptoms, explain lab results, guide you through your medications, check your insurance coverage, and connect you with the right providers near you. What can I help you with today?`
    : "Hi! I'm **imisi**, your personal health assistant. What can I do for you today? I can help you understand symptoms, explain lab results and prescriptions, navigate your health insurance, and connect you with verified providers near you — all in under 10 minutes.",
});

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/health-assistant`;

// Haversine-based distance calculation
function calcDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Build nearby providers from the directory based on patient location
function getNearbyProviders(lat: number, lng: number): NearbyProvider[] {
  // Nigerian city approximate coordinates for directory matching
  const cityCoords: Record<string, { lat: number; lng: number }> = {
    "LAGOS": { lat: 6.5244, lng: 3.3792 }, "IKEJA": { lat: 6.6018, lng: 3.3515 },
    "LEKKI": { lat: 6.4698, lng: 3.5852 }, "VICTORIA ISLAND": { lat: 6.4281, lng: 3.4219 },
    "SURULERE": { lat: 6.5059, lng: 3.3509 }, "YABA": { lat: 6.5175, lng: 3.3756 },
    "IKOYI": { lat: 6.4549, lng: 3.4344 }, "AJAH": { lat: 6.4676, lng: 3.5713 },
    "ABUJA": { lat: 9.0579, lng: 7.4951 }, "GARKI": { lat: 9.0388, lng: 7.4885 },
    "WUSE": { lat: 9.0765, lng: 7.4907 }, "MAITAMA": { lat: 9.0833, lng: 7.5000 },
    "GWARINPA": { lat: 9.1087, lng: 7.4076 }, "KUBWA": { lat: 9.1556, lng: 7.3253 },
    "KUJE": { lat: 8.8793, lng: 7.2296 }, "GWAGWALADA": { lat: 8.9433, lng: 7.0847 },
    "PORT HARCOURT": { lat: 4.8156, lng: 7.0498 }, "IBADAN": { lat: 7.3775, lng: 3.9470 },
    "KANO": { lat: 12.0022, lng: 8.5920 }, "KADUNA": { lat: 10.5222, lng: 7.4383 },
    "ENUGU": { lat: 6.4584, lng: 7.5464 }, "BENIN": { lat: 6.3350, lng: 5.6037 },
    "BENIN CITY": { lat: 6.3350, lng: 5.6037 }, "CALABAR": { lat: 4.9517, lng: 8.3220 },
    "OWERRI": { lat: 5.4836, lng: 7.0333 }, "WARRI": { lat: 5.5167, lng: 5.7500 },
    "ASABA": { lat: 6.1944, lng: 6.7333 }, "JOS": { lat: 9.8965, lng: 8.8583 },
    "ILORIN": { lat: 8.4966, lng: 4.5426 }, "ABEOKUTA": { lat: 7.1607, lng: 3.3481 },
    "AKURE": { lat: 7.2526, lng: 5.2103 }, "ABA": { lat: 5.1066, lng: 7.3667 },
    "UMUAHIA": { lat: 5.5260, lng: 7.4864 },
    "ONITSHA": { lat: 6.1455, lng: 6.7867 }, "NNEWI": { lat: 6.0193, lng: 6.9174 },
    "UYO": { lat: 5.0377, lng: 7.9128 }, "BAUCHI": { lat: 10.3158, lng: 9.8442 },
    "YENAGOA": { lat: 4.9267, lng: 6.2676 }, "MAKURDI": { lat: 7.7337, lng: 8.5214 },
    "MAIDUGURI": { lat: 11.8469, lng: 13.1600 }, "ADO-EKITI": { lat: 7.6211, lng: 5.2215 },
    "GOMBE": { lat: 10.2904, lng: 11.1671 }, "ABAKALIKI": { lat: 6.3249, lng: 8.1137 },
    "OSOGBO": { lat: 7.7827, lng: 4.5418 }, "SOKOTO": { lat: 13.0059, lng: 5.2476 },
    "MINNA": { lat: 9.6139, lng: 6.5569 },
  };

  // State capital fallbacks
  const stateCapitals: Record<string, string> = {
    "ABIA": "ABA", "ABUJA": "ABUJA", "ADAMAWA": "YOLA", "AKWA IBOM": "UYO",
    "ANAMBRA": "ONITSHA", "BAUCHI": "BAUCHI", "BAYELSA": "YENAGOA", "BENUE": "MAKURDI",
    "BORNO": "MAIDUGURI", "CROSS RIVER": "CALABAR", "DELTA": "ASABA", "EBONYI": "ABAKALIKI",
    "EDO": "BENIN CITY", "EKITI": "ADO-EKITI", "ENUGU": "ENUGU", "GOMBE": "GOMBE",
    "IMO": "OWERRI", "JIGAWA": "DUTSE", "KADUNA": "KADUNA", "KANO": "KANO",
    "KOGI": "LOKOJA", "KWARA": "ILORIN", "LAGOS": "LAGOS", "NASSARAWA": "LAFIA",
    "NIGER": "MINNA", "OGUN": "ABEOKUTA", "ONDO": "AKURE", "OSUN": "OSOGBO",
    "OYO": "IBADAN", "PLATEAU": "JOS", "RIVERS": "PORT HARCOURT", "SOKOTO": "SOKOTO",
    "TARABA": "JALINGO", "YOBE": "DAMATURU", "ZAMFARA": "GUSAU",
  };

  const providersWithDistance = providerDirectory.map(p => {
    const cityKey = p.city.toUpperCase().trim();
    const stateKey = p.state.toUpperCase().trim();
    const coords = cityCoords[cityKey] || cityCoords[stateCapitals[stateKey] || ""] || null;
    if (!coords) return null;
    
    const dist = calcDistanceKm(lat, lng, coords.lat, coords.lng);
    return {
      name: p.name,
      type: mapServiceType(p.serviceType),
      specialty: mapServiceLabel(p.serviceType),
      location: `${p.address}, ${p.city}, ${p.state}`,
      phone: "",
      verified: true,
      distance_km: Math.round(dist * 10) / 10,
      availability: "Standard hours (Mon-Fri, 8AM-6PM)",
      services: getServicesList(p.serviceType).join(", "),
    };
  }).filter(Boolean) as NearbyProvider[];

  // Sort by distance and return top 30
  return providersWithDistance.sort((a, b) => a.distance_km - b.distance_km).slice(0, 30);
}

const HealthAssistantChat = () => {
  const [messages, setMessages] = useState<Message[]>([getInitialMessage()]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [patientName, setPatientName] = useState<string | null>(null);
  const [patientId, setPatientId] = useState<string | null>(null);
  const [patientContext, setPatientContext] = useState<PatientContext | null>(null);
  const [patientLocation, setPatientLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [nearbyProviders, setNearbyProviders] = useState<NearbyProvider[]>([]);
  const [pendingBooking, setPendingBooking] = useState<BookingAction | null>(null);
  const [isBooking, setIsBooking] = useState(false);
  const [providerConnectHandled, setProviderConnectHandled] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => { scrollToBottom(); }, [messages]);

  // Get user's location for proximity-based provider matching
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const loc = { lat: position.coords.latitude, lng: position.coords.longitude };
          setPatientLocation(loc);
          setNearbyProviders(getNearbyProviders(loc.lat, loc.lng));
        },
        (error) => console.log("Location access denied:", error.message)
      );
    }
  }, []);

  // Handle provider connect from marketplace
  useEffect(() => {
    if (providerConnectHandled) return;
    const connectParam = searchParams.get("connect");
    const providerType = searchParams.get("provider_type");
    const providerLocation = searchParams.get("provider_location");
    
    if (connectParam && user) {
      setProviderConnectHandled(true);
      const autoMessage = `I'd like to book an appointment with ${connectParam} (${providerType || "provider"}) located at ${providerLocation || "their facility"}. Please help me schedule a visit.`;
      setTimeout(() => {
        setInput(autoMessage);
        setTimeout(() => {
          const sendBtn = document.querySelector('[data-auto-send]') as HTMLButtonElement;
          if (sendBtn) sendBtn.click();
        }, 300);
      }, 1000);
    } else if (connectParam && !user) {
      setProviderConnectHandled(true);
      toast({ title: "Sign in required", description: `Please sign in to connect with ${connectParam}.` });
    }
  }, [searchParams, user, providerConnectHandled, toast]);

  // Load patient profile and chat history
  useEffect(() => {
    const loadPatientDataAndHistory = async () => {
      if (!user) {
        setPatientName(null);
        setPatientId(null);
        setPatientContext(null);
        setMessages([getInitialMessage()]);
        setIsLoadingHistory(false);
        return;
      }

      try {
        const { data: patientData } = await supabase
          .from("patients")
          .select("id, full_name, phone_number, address, date_of_birth, gender, blood_group, genotype, height_cm, weight_kg, allergies, chronic_conditions, latitude, longitude")
          .eq("user_id", user.id)
          .maybeSingle();

        const name = patientData?.full_name || null;
        setPatientName(name);
        setPatientId(patientData?.id || null);
        
        if (patientData) {
          setPatientContext({
            full_name: patientData.full_name,
            phone_number: patientData.phone_number,
            address: patientData.address,
            date_of_birth: patientData.date_of_birth,
            gender: patientData.gender,
            blood_group: patientData.blood_group,
            genotype: patientData.genotype,
            height_cm: patientData.height_cm,
            weight_kg: patientData.weight_kg,
            allergies: patientData.allergies,
            chronic_conditions: patientData.chronic_conditions,
            latitude: patientData.latitude ? Number(patientData.latitude) : null,
            longitude: patientData.longitude ? Number(patientData.longitude) : null,
          });
        }
        
        if (patientData?.latitude && patientData?.longitude && !patientLocation) {
          const loc = { lat: Number(patientData.latitude), lng: Number(patientData.longitude) };
          setPatientLocation(loc);
          setNearbyProviders(getNearbyProviders(loc.lat, loc.lng));
        }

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

  const parseBookingAction = (content: string): BookingAction | null => {
    const bookingMatch = content.match(/\[BOOK_APPOINTMENT:(\{.*?\})\]/);
    if (bookingMatch) {
      try { return JSON.parse(bookingMatch[1]) as BookingAction; } catch { /* ignore */ }
    }
    return null;
  };

  const cleanMessageContent = (content: string): string => {
    return content.replace(/\[BOOK_APPOINTMENT:\{.*?\}\]/g, "").trim();
  };

  const executeBooking = async (booking: BookingAction): Promise<BookingResult> => {
    if (!patientId) return { success: false, error: "Please complete your patient profile first" };

    try {
      setIsBooking(true);
      const validProviderTypes: ProviderType[] = ["doctor", "caregiver", "hospital", "lab", "pharmacy", "chemist", "others"];
      const providerType = validProviderTypes.includes(booking.provider_type as ProviderType)
        ? (booking.provider_type as ProviderType) : "doctor";

      // If a specific provider name was requested, try to match it first
      let providers: { id: string; full_name: string; provider_type: string; latitude: number | null; longitude: number | null }[] | null = null;

      if (booking.provider_name) {
        const { data, error } = await supabase
          .from("providers")
          .select("id, full_name, provider_type, latitude, longitude")
          .eq("verification_status", "approved")
          .ilike("full_name", `%${booking.provider_name}%`);
        if (error) throw error;
        providers = data;
      }

      // If no name match or no name provided, try by provider type
      if (!providers || providers.length === 0) {
        const { data, error } = await supabase
          .from("providers")
          .select("id, full_name, provider_type, latitude, longitude")
          .eq("verification_status", "approved")
          .eq("provider_type", providerType);
        if (error) throw error;
        providers = data;
      }

      // Final fallback: any verified provider
      if (!providers || providers.length === 0) {
        const { data: fallbackProviders, error: fallbackError } = await supabase
          .from("providers")
          .select("id, full_name, provider_type, latitude, longitude")
          .eq("verification_status", "approved");
        if (fallbackError) throw fallbackError;
        providers = fallbackProviders;
      }

      if (!providers || providers.length === 0) {
        return { success: false, error: "No verified providers available at this time. Please try again later." };
      }

      let selectedProvider = providers[0];
      if (patientLocation && providers.length > 1) {
        const providersWithDistance = providers
          .filter(p => p.latitude && p.longitude)
          .map(p => ({
            ...p,
            distance: calcDistanceKm(patientLocation.lat, patientLocation.lng, Number(p.latitude), Number(p.longitude)),
          }))
          .sort((a, b) => a.distance - b.distance);
        if (providersWithDistance.length > 0) selectedProvider = providersWithDistance[0];
      }

      // Build triage summary from recent conversation for xPA handoff
      const recentUserMessages = messages
        .filter(m => m.role === "user")
        .slice(-5)
        .map(m => m.content)
        .join(" | ");
      const triageSummary = recentUserMessages ? `[imisi triage] ${recentUserMessages.substring(0, 500)}` : undefined;

      const { data: appointment, error: appointmentError } = await supabase
        .from("appointments")
        .insert({
          patient_id: patientId,
          provider_id: selectedProvider.id,
          appointment_date: booking.date,
          appointment_time: booking.time,
          service_type: booking.service_type,
          notes: booking.notes,
          patient_notes: triageSummary || null,
          status: "pending",
        })
        .select("id")
        .single();

      if (appointmentError) throw appointmentError;

      try {
        await supabase.functions.invoke("send-appointment-notification", {
          body: { appointmentId: appointment.id, type: "confirmation" },
        });
      } catch { /* notification failure is non-blocking */ }

      return { success: true, appointmentId: appointment.id, providerName: selectedProvider.full_name };
    } catch (error) {
      console.error("Booking error:", error);
      return { success: false, error: "Failed to book appointment. Please try again." };
    } finally {
      setIsBooking(false);
    }
  };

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
      toast({ title: "Appointment booked!", description: `Your appointment with ${result.providerName} has been scheduled.` });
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

  const saveMessage = async (role: "user" | "assistant", content: string) => {
    if (!user) return null;
    try {
      const { data, error } = await supabase
        .from("chat_messages")
        .insert({ user_id: user.id, role, content })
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
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error("Please sign in to use the health assistant");

    const requestBody: Record<string, unknown> = { messages: userMessages };
    
    // Include patient context and nearby providers for personalized responses
    if (patientContext) requestBody.patientContext = patientContext;
    if (nearbyProviders.length > 0) requestBody.nearbyProviders = nearbyProviders;

    const resp = await fetch(CHAT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify(requestBody),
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
            setMessages(prev => prev.map(m => m.id === assistantId ? { ...m, content: assistantContent } : m));
          }
        } catch {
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
            setMessages(prev => prev.map(m => m.id === assistantId ? { ...m, content: assistantContent } : m));
          }
        } catch { /* ignore */ }
      }
    }

    const bookingAction = parseBookingAction(assistantContent);
    if (bookingAction) {
      const cleanedContent = cleanMessageContent(assistantContent);
      setMessages(prev => prev.map(m => m.id === assistantId ? { ...m, content: cleanedContent } : m));
      setPendingBooking(bookingAction);
      if (cleanedContent) {
        const savedId = await saveMessage("assistant", cleanedContent);
        if (savedId) setMessages(prev => prev.map(m => m.id === assistantId ? { ...m, id: savedId } : m));
      }
    } else {
      if (assistantContent) {
        const savedId = await saveMessage("assistant", assistantContent);
        if (savedId) setMessages(prev => prev.map(m => m.id === assistantId ? { ...m, id: savedId } : m));
      }
    }

    return assistantContent;
  };

  const userMessageCount = messages.filter(m => m.role === "user").length;
  const remainingMessages = Math.max(0, FREE_MESSAGE_LIMIT - userMessageCount);
  const limitReached = !!user && userMessageCount >= FREE_MESSAGE_LIMIT;

  const handleSend = async () => {
    if (!input.trim() || isTyping) return;
    if (limitReached) {
      toast({
        title: "Free message limit reached",
        description: `You've used all ${FREE_MESSAGE_LIMIT} free messages. Upgrade to Premium to continue chatting with imisi.`,
        variant: "destructive",
      });
      return;
    }
    const userContent = input.trim();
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
      const apiMessages = newMessages
        .filter(m => m.id !== "1")
        .map(({ role, content }) => ({ role, content }));
      await streamChat(apiMessages);
    } catch (error) {
      console.error("Chat error:", error);
      toast({
        title: "Connection issue",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive",
      });
      setMessages(prev => prev.filter(m => m.content !== ""));
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const handleSignOut = async () => {
    await signOut();
    setPatientName(null);
    setPatientContext(null);
    setMessages([getInitialMessage()]);
    toast({ title: "Signed out", description: "Your chat history has been saved." });
  };

  const handleClearChat = () => {
    setMessages([getInitialMessage(patientName || undefined)]);
    toast({ title: "Chat cleared", description: "Starting a fresh conversation. Your history is still saved." });
  };

  const quickPrompts = [
    "I have a headache",
    "Explain my lab results",
    "Find a doctor near me",
    "Check my insurance coverage",
    "Help with my prescription",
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
                Online • Agentic AI
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-1">
            {messages.length > 1 && !isLoadingHistory && (
              <Button variant="ghost" size="sm" onClick={handleClearChat}
                className="text-muted-foreground hover:text-foreground dark:text-white dark:hover:text-white/80 dark:hover:bg-white/10"
                title="Start new conversation">
                <RotateCcw className="w-4 h-4" />
              </Button>
            )}
            {user && (
              <Button variant="ghost" size="sm" onClick={handleSignOut}
                className="text-muted-foreground hover:text-foreground dark:text-white dark:hover:text-white/80 dark:hover:bg-white/10">
                <LogOut className="w-4 h-4 mr-2" />
                Sign out
              </Button>
            )}
          </div>
        </div>

        {/* Messages Area */}
        <div className="h-80 overflow-y-auto p-4 space-y-4 bg-gradient-to-b from-background to-muted/20">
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
              <div key={message.id} className={`flex gap-3 ${message.role === "user" ? "flex-row-reverse" : ""}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  message.role === "assistant" ? "bg-primary/10" : "bg-accent/10"
                }`}>
                  {message.role === "assistant" ? <Bot className="w-4 h-4 text-primary" /> : <User className="w-4 h-4 text-accent" />}
                </div>
                <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                  message.role === "assistant"
                    ? "bg-card border border-border/50 text-foreground"
                    : "bg-primary text-primary-foreground"
                }`}>
                  {message.content ? (
                    <div className="prose prose-sm dark:prose-invert max-w-none [&>p]:my-1 [&>ul]:my-1 [&>ol]:my-1 [&>h1]:text-base [&>h2]:text-sm [&>h3]:text-sm [&>p:last-child]:mb-0 [&>p:first-child]:mt-0">
                      <ReactMarkdown>{message.content}</ReactMarkdown>
                    </div>
                  ) : (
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
                <Button onClick={handleConfirmBooking} disabled={isBooking} size="sm" className="flex-1">
                  {isBooking ? <><Sparkles className="w-4 h-4 mr-2 animate-pulse" />Booking...</> : <><CheckCircle className="w-4 h-4 mr-2" />Confirm Booking</>}
                </Button>
                <Button onClick={handleCancelBooking} disabled={isBooking} variant="outline" size="sm">Cancel</Button>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Prompts */}
        {messages.length <= 1 && !isLoadingHistory && (
          <div className="px-4 pb-2 flex flex-wrap gap-2">
            {quickPrompts.map((prompt) => (
              <button key={prompt} onClick={() => { setInput(prompt); inputRef.current?.focus(); }}
                className="px-3 py-1.5 bg-muted hover:bg-muted/80 border border-border/50 rounded-full text-xs font-medium text-muted-foreground hover:text-foreground transition-all">
                {prompt}
              </button>
            ))}
          </div>
        )}

        {/* Sign in prompt for guests */}
        {!user && !isLoadingHistory && (
          <div className="px-4 pb-2">
            <div className="bg-primary/5 rounded-lg p-3 flex items-center justify-between">
              <p className="text-xs text-muted-foreground">Sign in for personalized health assistance</p>
              <Button variant="outline" size="sm" onClick={() => navigate("/patient-auth")} className="text-xs h-7">Sign in</Button>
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
              placeholder="Ask about symptoms, lab results, prescriptions, insurance..."
        {/* Free usage meter / upgrade prompt */}
        {user && !isLoadingHistory && (
          limitReached ? (
            <div className="mx-3 mb-2 mt-1 rounded-xl border border-primary/30 bg-gradient-to-r from-primary/10 to-accent/10 p-3">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-full bg-primary/15 flex items-center justify-center shrink-0">
                  <Crown className="w-4 h-4 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground">You've reached your {FREE_MESSAGE_LIMIT} free messages</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Upgrade to imisi Premium for unlimited conversations with your personal health assistant.</p>
                </div>
                <Button size="sm" variant="hero" onClick={() => navigate("/wallet?upgrade=premium")} className="shrink-0">
                  Upgrade
                </Button>
              </div>
            </div>
          ) : remainingMessages <= 10 ? (
            <div className="px-4 pb-1 pt-1 flex items-center justify-between text-xs text-muted-foreground">
              <span>{remainingMessages} free message{remainingMessages === 1 ? "" : "s"} left</span>
              <button onClick={() => navigate("/wallet?upgrade=premium")} className="text-primary font-medium hover:underline">
                Upgrade to Premium
              </button>
            </div>
          ) : null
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
              placeholder={limitReached ? "Upgrade to Premium to keep chatting…" : "Ask about symptoms, lab results, prescriptions, insurance..."}
              className="flex-1 bg-muted/50 border border-border/50 rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/50 transition-all disabled:opacity-60"
              disabled={isTyping || isLoadingHistory || limitReached}
            />
            <Button
              data-auto-send
              onClick={handleSend}
              disabled={!input.trim() || isTyping || isLoadingHistory}
              variant="hero"
              size="icon"
              className="h-11 w-11 rounded-xl shrink-0"
            >
              {isTyping ? <Sparkles className="w-4 h-4 animate-pulse" /> : <Send className="w-4 h-4" />}
            </Button>
          </div>
        </div>
      </div>
      
      <p className="text-center text-xs text-muted-foreground mt-3">
        <Sparkles className="w-3 h-3 inline mr-1" />
        Agentic AI • Personalized health guidance • Not a substitute for professional medical advice
      </p>
    </div>
  );
};

export default HealthAssistantChat;
