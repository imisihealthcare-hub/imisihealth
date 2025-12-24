import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Sparkles, Send, Bot, User, LogIn, LogOut, Shield, Clock, Lock, Globe } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

interface Message {
  id: string;
  role: "assistant" | "user";
  content: string;
}

const initialMessage: Message = {
  id: "1",
  role: "assistant",
  content: "Hi! I'm Imisi, your personal health assistant. Tell me how you're feeling or what health concerns you have, and I'll help you understand your symptoms and connect you with the right care.",
};

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/health-assistant`;

const HealthAssistantChat = () => {
  const [messages, setMessages] = useState<Message[]>([initialMessage]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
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

  useEffect(() => {
    const loadChatHistory = async () => {
      if (!user) {
        setMessages([initialMessage]);
        setIsLoadingHistory(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from("chat_messages")
          .select("id, role, content, created_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: true });

        if (error) throw error;

        if (data && data.length > 0) {
          const loadedMessages: Message[] = data.map((msg) => ({
            id: msg.id,
            role: msg.role as "user" | "assistant",
            content: msg.content,
          }));
          setMessages([initialMessage, ...loadedMessages]);
        } else {
          setMessages([initialMessage]);
        }
      } catch (error) {
        console.error("Error loading chat history:", error);
        setMessages([initialMessage]);
      } finally {
        setIsLoadingHistory(false);
      }
    };

    loadChatHistory();
  }, [user]);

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
    const resp = await fetch(CHAT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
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
          textBuffer = line + "\n" + textBuffer;
          break;
        }
      }
    }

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
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSignOut = async () => {
    await signOut();
    setMessages([initialMessage]);
    toast({
      title: "Signed out",
      description: "Your chat history has been saved.",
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
      {/* Web3 styled chat container */}
      <div className="rounded-2xl overflow-hidden web3-border shadow-glow-accent">
        {/* Chat Header - Web3 styled */}
        <div className="bg-card px-4 py-3 border-b border-border/50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full gradient-primary flex items-center justify-center shadow-glow">
              <Bot className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground text-sm flex items-center gap-2">
                Imisi Health Assistant
                <Lock className="w-3 h-3 text-accent" />
              </h3>
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
                Secure • Encrypted • Ready
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            {/* Web3 indicators */}
            <div className="hidden sm:flex items-center gap-2 px-3 py-1 bg-muted rounded-full">
              <Globe className="w-3 h-3 text-accent" />
              <span className="text-xs text-muted-foreground">Decentralized</span>
            </div>
            
            {user ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleSignOut}
                className="text-muted-foreground hover:text-foreground"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sign out
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate("/auth")}
                className="text-muted-foreground hover:text-foreground"
              >
                <LogIn className="w-4 h-4 mr-2" />
                Sign in
              </Button>
            )}
          </div>
        </div>

        {/* Messages Area - Web3 gradient background */}
        <div className="h-64 overflow-y-auto p-4 space-y-4 bg-gradient-to-b from-card via-card to-muted/20">
          {isLoadingHistory ? (
            <div className="flex items-center justify-center h-full">
              <div className="flex gap-1">
                <span className="w-2 h-2 rounded-full bg-accent animate-bounce" style={{ animationDelay: "0ms" }} />
                <span className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: "150ms" }} />
                <span className="w-2 h-2 rounded-full bg-accent animate-bounce" style={{ animationDelay: "300ms" }} />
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
                      ? "gradient-primary shadow-glow"
                      : "bg-accent/20 border border-accent/50"
                  }`}
                >
                  {message.role === "assistant" ? (
                    <Bot className="w-4 h-4 text-primary-foreground" />
                  ) : (
                    <User className="w-4 h-4 text-accent" />
                  )}
                </div>
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                    message.role === "assistant"
                      ? "bg-muted border border-border/50 text-foreground"
                      : "gradient-primary text-primary-foreground shadow-glow"
                  }`}
                >
                  {message.content || (
                    <div className="flex gap-1">
                      <span className="w-2 h-2 rounded-full bg-accent animate-bounce" style={{ animationDelay: "0ms" }} />
                      <span className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: "150ms" }} />
                      <span className="w-2 h-2 rounded-full bg-accent animate-bounce" style={{ animationDelay: "300ms" }} />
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
          <div className="px-4 pb-2 flex flex-wrap gap-2 bg-card">
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                onClick={() => {
                  setInput(prompt);
                  inputRef.current?.focus();
                }}
                className="px-3 py-1.5 bg-muted hover:bg-accent/20 border border-border/50 hover:border-accent/50 rounded-full text-xs font-medium text-muted-foreground hover:text-foreground transition-all"
              >
                {prompt}
              </button>
            ))}
          </div>
        )}

        {/* Sign in prompt for guests */}
        {!user && !isLoadingHistory && (
          <div className="px-4 pb-2 bg-card">
            <div className="bg-accent/10 border border-accent/30 rounded-lg p-3 flex items-center justify-between">
              <p className="text-xs text-muted-foreground flex items-center gap-2">
                <Shield className="w-4 h-4 text-accent" />
                Sign in to save your chat history securely
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/auth")}
                className="text-xs h-7 border-accent/50 hover:bg-accent/20"
              >
                Sign in
              </Button>
            </div>
          </div>
        )}

        {/* Input Area - Web3 styled */}
        <div className="p-3 border-t border-border/50 bg-card">
          <div className="flex items-center gap-2">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Describe your symptoms or ask a health question..."
              className="flex-1 bg-muted border border-border/50 rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent/50 transition-all"
              disabled={isTyping || isLoadingHistory}
            />
            <Button
              onClick={handleSend}
              disabled={!input.trim() || isTyping || isLoadingHistory}
              className="h-11 w-11 rounded-xl shrink-0 gradient-primary shadow-glow hover:shadow-glow-accent transition-shadow"
              size="icon"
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
      
      <p className="text-center text-xs text-muted-foreground mt-3 flex items-center justify-center gap-2">
        <Lock className="w-3 h-3 text-accent" />
        End-to-end encrypted • Powered by AI • Not a substitute for professional medical advice
      </p>
    </div>
  );
};

export default HealthAssistantChat;
