import { Sparkles, Clock, Shield, MapPin, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import healthcareIllustration from "@/assets/healthcare-illustration.svg";

const HeroSection = () => {
  const navigate = useNavigate();
  return (
    <section className="relative min-h-screen gradient-hero pt-24 md:pt-32 pb-16 overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 right-10 w-72 h-72 bg-primary/10 rounded-full blur-3xl animate-pulse-soft" />
        <div className="absolute bottom-20 left-10 w-96 h-96 bg-accent/10 rounded-full blur-3xl animate-pulse-soft" style={{ animationDelay: "1s" }} />
        {/* Healthcare Illustration */}
        <img 
          src={healthcareIllustration} 
          alt="Healthcare providers illustration" 
          className="absolute -right-20 top-1/2 -translate-y-1/2 w-[400px] h-auto opacity-30 md:opacity-50 lg:opacity-70 hidden md:block"
        />
      </div>

      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-4xl mx-auto text-center">
          {/* Badge */}
          <div id="ai-assistant" className="inline-flex items-center gap-2 px-4 py-2 bg-secondary/10 dark:bg-white rounded-full text-secondary dark:text-[#000ec3] text-sm font-medium mb-6 animate-fade-in">
            <Sparkles className="w-4 h-4" />
            AI-Powered Health Assistant
          </div>

          {/* Headline */}
          <h1 className="text-3xl md:text-4xl font-bold leading-tight mb-6 animate-slide-up">
            <span className="text-foreground">Meet </span>
            <span style={{ color: '#000ec3' }}>imisi</span>
            <span className="text-foreground"> Your Personal Health Assistant</span>
          </h1>

          {/* Subheadline */}
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 animate-slide-up" style={{ animationDelay: "0.1s" }}>
            Chat with your health assistant to understand your symptoms, lab tests, get health guidance, and connect with verified healthcare providers and facilities — all in under 10 minutes.
          </p>

          {/* CTA to access AI assistant in patient dashboard */}
          <div className="animate-slide-up flex flex-col sm:flex-row gap-3 justify-center" style={{ animationDelay: "0.2s" }}>
            <Button size="lg" onClick={() => navigate("/patient-auth")} className="bg-primary hover:bg-primary/90">
              Chat with imisi
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
            <Button size="lg" variant="outline" onClick={() => navigate("/marketplace")}>
              Browse Providers
            </Button>
          </div>

          

          {/* Trust Indicators */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl mx-auto mt-12 animate-slide-up" style={{ animationDelay: "0.4s" }}>
            <div className="flex items-center justify-center gap-3 p-4 bg-card/50 rounded-xl border border-border/30">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Clock className="w-5 h-5 text-primary" />
              </div>
              <div className="text-left">
                <p className="font-semibold text-foreground">Under 10 mins</p>
                <p className="text-sm text-muted-foreground">Average access time</p>
              </div>
            </div>

            <div className="flex items-center justify-center gap-3 p-4 bg-card/50 rounded-xl border border-border/30">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Shield className="w-5 h-5 text-primary" />
              </div>
              <div className="text-left">
                <p className="font-semibold text-foreground">100% Verified</p>
                <p className="text-sm text-muted-foreground">Licensed providers</p>
              </div>
            </div>

            <div className="flex items-center justify-center gap-3 p-4 bg-card/50 rounded-xl border border-border/30">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <MapPin className="w-5 h-5 text-primary" />
              </div>
              <div className="text-left">
                <p className="font-semibold text-foreground">Nationwide</p>
                <p className="text-sm text-muted-foreground">Coverage across Nigeria</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
