import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Sparkles, Send, Bot, User } from "lucide-react";

interface Message {
  id: string;
  role: "assistant" | "user";
  content: string;
}

const initialMessage: Message = {
  id: "1",
  role: "assistant",
  content: "Hi! I'm your personal health assistant. Tell me how you're feeling or what health concerns you have, and I'll help you understand your symptoms and connect you with the right care.",
};

const HealthAssistantChat = () => {
  const [messages, setMessages] = useState<Message[]>([initialMessage]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const simulateResponse = (userMessage: string) => {
    setIsTyping(true);
    
    // Simulate AI response based on keywords
    setTimeout(() => {
      let response = "";
      const lowerMessage = userMessage.toLowerCase();
      
      if (lowerMessage.includes("headache") || lowerMessage.includes("head")) {
        response = "I understand you're experiencing headaches. This could range from tension headaches to migraines. How long have you had this headache, and is it accompanied by any other symptoms like nausea or sensitivity to light? Based on your response, I can connect you with the right specialist.";
      } else if (lowerMessage.includes("fever") || lowerMessage.includes("temperature")) {
        response = "A fever can indicate your body is fighting an infection. What's your current temperature, and do you have any other symptoms like cough, body aches, or fatigue? I can help you find urgent care or a general physician nearby.";
      } else if (lowerMessage.includes("emergency") || lowerMessage.includes("chest pain") || lowerMessage.includes("breathing")) {
        response = "⚠️ This sounds like it could be urgent. If you're experiencing severe chest pain or difficulty breathing, please call emergency services immediately. I can also help you locate the nearest emergency facility right now.";
      } else if (lowerMessage.includes("test") || lowerMessage.includes("lab") || lowerMessage.includes("blood")) {
        response = "I can help you find diagnostic centers for lab tests. What specific tests are you looking for? I have access to verified labs that can get you results quickly, some even offering same-day appointments.";
      } else if (lowerMessage.includes("pharmacy") || lowerMessage.includes("medicine") || lowerMessage.includes("prescription")) {
        response = "I can help you locate nearby pharmacies and check medication availability. Do you have a prescription, or are you looking for over-the-counter medications? I can also help you compare prices across verified pharmacies.";
      } else {
        response = "Thank you for sharing that with me. To better assist you, could you tell me more about your symptoms? For example: When did they start? How severe are they on a scale of 1-10? Are there any other symptoms? This will help me connect you with the most appropriate healthcare provider.";
      }

      const newMessage: Message = {
        id: Date.now().toString(),
        role: "assistant",
        content: response,
      };
      
      setMessages((prev) => [...prev, newMessage]);
      setIsTyping(false);
    }, 1500);
  };

  const handleSend = () => {
    if (!input.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input.trim(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    simulateResponse(input.trim());
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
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
        <div className="bg-primary/5 px-4 py-3 border-b border-border/50 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <Bot className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground text-sm">Imisi Health Assistant</h3>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              Online • Ready to help
            </p>
          </div>
        </div>

        {/* Messages Area */}
        <div className="h-64 overflow-y-auto p-4 space-y-4 bg-gradient-to-b from-background to-secondary/20">
          {messages.map((message) => (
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
                {message.content}
              </div>
            </div>
          ))}
          
          {isTyping && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                <Bot className="w-4 h-4 text-primary" />
              </div>
              <div className="bg-card border border-border/50 rounded-2xl px-4 py-3">
                <div className="flex gap-1">
                  <span className="w-2 h-2 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: "0ms" }} />
                  <span className="w-2 h-2 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: "150ms" }} />
                  <span className="w-2 h-2 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Prompts */}
        {messages.length <= 1 && (
          <div className="px-4 pb-2 flex flex-wrap gap-2">
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                onClick={() => {
                  setInput(prompt);
                  inputRef.current?.focus();
                }}
                className="px-3 py-1.5 bg-secondary hover:bg-secondary/80 border border-border/50 rounded-full text-xs font-medium text-muted-foreground hover:text-foreground transition-all"
              >
                {prompt}
              </button>
            ))}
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
              className="flex-1 bg-secondary/50 border border-border/50 rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/50 transition-all"
            />
            <Button
              onClick={handleSend}
              disabled={!input.trim() || isTyping}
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
