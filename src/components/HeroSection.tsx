import { Sparkles, Clock, Shield, Network, ArrowRight, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import IconBadge from "@/components/ui/IconBadge";
import healthOsHero from "@/assets/health-os-hero.jpg";

const HeroSection = () => {
  const navigate = useNavigate();
  return (
    <section className="relative gradient-hero pt-24 md:pt-32 pb-16 overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 right-10 w-72 h-72 bg-primary/10 rounded-full blur-3xl animate-pulse-soft" />
        <div className="absolute bottom-20 left-10 w-96 h-96 bg-accent/10 rounded-full blur-3xl animate-pulse-soft" style={{ animationDelay: "1s" }} />
      </div>

      <div className="container mx-auto px-4 relative z-10">
        <div className="grid lg:grid-cols-2 gap-10 lg:gap-12 items-center max-w-6xl mx-auto">
          {/* Left: Copy */}
          <div className="text-center lg:text-left">
            {/* Badge */}
            <div id="ai-assistant" className="inline-flex items-center gap-2 px-4 py-2 bg-secondary/10 dark:bg-white rounded-full text-secondary dark:text-[#000ec3] text-sm font-medium mb-6 animate-fade-in">
              <Sparkles className="w-4 h-4" />
              The Intelligent Health OS for Africa
            </div>

            {/* Headline */}
            <h1 className="text-3xl md:text-5xl font-bold leading-tight mb-6 animate-slide-up">
              <span className="text-foreground">One </span>
              <span style={{ color: '#000ec3' }}>imisi</span>
              <span className="text-foreground"> Health platform.</span>
              <br />
              <span className="text-foreground">Care in </span>
              <span style={{ color: '#000ec3' }}>under 10 minutes</span>
              <span className="text-foreground">.</span>
            </h1>

            {/* Subheadline */}
            <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto lg:mx-0 mb-8 animate-slide-up" style={{ animationDelay: "0.1s" }}>
              <span style={{ color: '#000ec3' }} className="font-semibold">imisi</span> Health is the digital infrastructure and operating system powering the entire healthcare ecosystem — connecting patients, doctors, hospitals, pharmacies, labs and HMOs through one intelligent layer, with <strong className="text-foreground">Flora</strong>, your personal health assistant, guiding you to faster, personalized care.
            </p>

            {/* CTAs */}
            <div className="animate-slide-up flex flex-col sm:flex-row gap-3 justify-center lg:justify-start" style={{ animationDelay: "0.2s" }}>
              <Button size="lg" onClick={() => navigate("/patient-auth")} className="bg-primary hover:bg-primary/90">
                Chat with Flora
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
              <Button size="lg" variant="outline" onClick={() => navigate("/marketplace")}>
                Browse Providers
              </Button>
            </div>
          </div>

          {/* Right: Health OS visual */}
          <div className="relative animate-fade-in" style={{ animationDelay: "0.15s" }}>
            <div className="absolute -inset-6 bg-gradient-to-br from-primary/20 via-accent/10 to-secondary/20 rounded-3xl blur-2xl opacity-70" />
            <img
              src={healthOsHero}
              alt="imisi unified intelligent health operating system connecting hospitals, doctors, patients, pharmacies, labs, ambulances and HMOs"
              width={1280}
              height={1024}
              className="relative w-full h-auto rounded-3xl shadow-2xl border border-border/30"
            />
          </div>
        </div>

        {/* Trust Indicators */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto mt-14 animate-slide-up" style={{ animationDelay: "0.4s" }}>
          <div className="flex items-center gap-3 p-4 bg-card/50 rounded-xl border border-border/30">
            <IconBadge icon={Clock} variant="primary" size="md" />
            <div className="text-left">
              <p className="font-semibold text-foreground">Under 10 minutes</p>
              <p className="text-sm text-muted-foreground">From symptom to verified care</p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-4 bg-card/50 rounded-xl border border-border/30">
            <IconBadge icon={Network} variant="primary" size="md" />
            <div className="text-left">
              <p className="font-semibold text-foreground">One unified OS</p>
              <p className="text-sm text-muted-foreground">Patients, providers, payers</p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-4 bg-card/50 rounded-xl border border-border/30">
            <IconBadge icon={Zap} variant="primary" size="md" />
            <div className="text-left">
              <p className="font-semibold text-foreground">AI-personalized</p>
              <p className="text-sm text-muted-foreground">Matched to your needs & location</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
