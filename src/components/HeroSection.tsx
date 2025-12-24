import { Sparkles, Clock, ShieldCheck } from "lucide-react";
import HealthAssistantChat from "./HealthAssistantChat";

const HeroSection = () => {
  return (
    <section id="health-assistant" className="py-20 md:py-28 bg-muted/30 relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 right-10 w-72 h-72 bg-accent/5 rounded-full blur-3xl animate-pulse-soft" />
        <div className="absolute bottom-20 left-10 w-96 h-96 bg-primary/5 rounded-full blur-3xl animate-pulse-soft" style={{ animationDelay: "1s" }} />
      </div>

      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-4xl mx-auto text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-accent/10 border border-accent/30 rounded-full text-accent text-sm font-medium mb-6 animate-fade-in">
            <Sparkles className="w-4 h-4" />
            AI-Powered Health Assistant
          </div>

          {/* Headline */}
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground leading-tight mb-6 animate-slide-up">
            Meet Your Personal
            <br />
            <span className="text-gradient-primary">Health Assistant</span>
          </h2>

          {/* Subheadline */}
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 animate-slide-up" style={{ animationDelay: "0.1s" }}>
            Chat with your health assistant to understand your symptoms, lab tests, get health guidance, and connect with verified healthcare providers and facilities — all in under 10 minutes.
          </p>

          {/* AI Health Assistant Chat */}
          <div className="animate-slide-up" style={{ animationDelay: "0.2s" }}>
            <HealthAssistantChat />
          </div>

          {/* Trust Indicators - Moved here from Header */}
          <div className="flex flex-wrap justify-center gap-4 mt-10 animate-slide-up" style={{ animationDelay: "0.3s" }}>
            <div className="flex items-center gap-2 px-4 py-2 bg-card rounded-full border border-border/50 shadow-soft">
              <Clock className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-foreground">Average connection time: under 10 minutes</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-card rounded-full border border-border/50 shadow-soft">
              <ShieldCheck className="w-4 h-4 text-accent" />
              <span className="text-sm font-medium text-foreground">All providers and facilities are verified</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
