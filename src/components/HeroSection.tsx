import { Button } from "@/components/ui/button";
import { Search, Sparkles, Clock, Shield, MapPin } from "lucide-react";
import { useState } from "react";

const HeroSection = () => {
  const [searchQuery, setSearchQuery] = useState("");

  const quickSearches = [
    "General Physician",
    "Lab Tests",
    "Pharmacy",
    "Emergency Care",
    "Mental Health",
  ];

  return (
    <section className="relative min-h-screen gradient-hero pt-24 md:pt-32 pb-16 overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 right-10 w-72 h-72 bg-primary/10 rounded-full blur-3xl animate-pulse-soft" />
        <div className="absolute bottom-20 left-10 w-96 h-96 bg-accent/10 rounded-full blur-3xl animate-pulse-soft" style={{ animationDelay: "1s" }} />
      </div>

      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-4xl mx-auto text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full text-primary text-sm font-medium mb-6 animate-fade-in">
            <Sparkles className="w-4 h-4" />
            AI-Powered Healthcare Marketplace
          </div>

          {/* Headline */}
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground leading-tight mb-6 animate-slide-up">
            Find & Access Quality
            <br />
            <span className="text-gradient-primary">Healthcare in Minutes</span>
          </h1>

          {/* Subheadline */}
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 animate-slide-up" style={{ animationDelay: "0.1s" }}>
            Connect with verified healthcare providers and facilities. Get consultations, diagnostics, treatment, medications, and insurance — all in under 10 minutes.
          </p>

          {/* AI Search Box */}
          <div className="max-w-2xl mx-auto mb-8 animate-slide-up" style={{ animationDelay: "0.2s" }}>
            <div className="relative bg-card rounded-2xl shadow-elevated p-2 border border-border/50">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 pl-4">
                  <Search className="w-5 h-5 text-muted-foreground" />
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tell us what you need... (e.g., 'I need a dentist near me')"
                  className="flex-1 bg-transparent border-none outline-none text-foreground placeholder:text-muted-foreground py-4 text-base"
                />
                <Button variant="hero" size="lg" className="shrink-0">
                  <Sparkles className="w-4 h-4 mr-2" />
                  Search
                </Button>
              </div>
            </div>
          </div>

          {/* Quick Search Tags */}
          <div className="flex flex-wrap justify-center gap-2 mb-12 animate-fade-in" style={{ animationDelay: "0.3s" }}>
            {quickSearches.map((item) => (
              <button
                key={item}
                onClick={() => setSearchQuery(item)}
                className="px-4 py-2 bg-card hover:bg-secondary border border-border/50 rounded-full text-sm font-medium text-muted-foreground hover:text-foreground transition-all shadow-soft hover:shadow-card"
              >
                {item}
              </button>
            ))}
          </div>

          {/* Trust Indicators */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl mx-auto animate-slide-up" style={{ animationDelay: "0.4s" }}>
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
