import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Sparkles, Send, Bot, User, LogIn, LogOut, RotateCcw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

interface Message {
  id: string;
  role: "assistant" | "user";
  content: string;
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

  // Load patient profile and chat history when user is authenticated
  useEffect(() => {
    const loadPatientDataAndHistory = async () => {
      if (!user) {
        setPatientName(null);
        setMessages([getInitialMessage()]);
        setIsLoadingHistory(false);
        return;
      }

      try {
        // Fetch patient profile for personalized greeting
        const { data: patientData } = await supabase
          .from("patients")
          .select("full_name")
          .eq("user_id", user.id)
          .maybeSingle();

        const name = patientData?.full_name || null;
        setPatientName(name);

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

    // Save assistant message to database and update the ID
    if (assistantContent) {
      const savedId = await saveMessage("assistant", assistantContent);
      if (savedId) {
        setMessages(prev => 
          prev.map(m => m.id === assistantId ? { ...m, id: savedId } : m)
        );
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
                onClick={() => navigate("/patient-auth?signup=true")}
                className="text-xs h-7"
              >
                Create account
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
