import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

// Step 1: Patient typing - simple clean illustration without avatars
const Step1Illustration = () => (
  <svg viewBox="0 0 200 160" className="w-full h-full" fill="none">
    {/* Phone device */}
    <rect x="60" y="20" width="80" height="120" rx="12" fill="hsl(var(--card))" stroke="hsl(var(--border))" strokeWidth="2" />
    <rect x="68" y="32" width="64" height="96" rx="4" fill="hsl(var(--muted))" />
    
    {/* Chat bubbles on screen */}
    <rect x="72" y="40" width="40" height="12" rx="6" fill="hsl(var(--primary))" className="animate-pulse" />
    <rect x="88" y="58" width="40" height="12" rx="6" fill="hsl(var(--accent))" className="animate-pulse" style={{ animationDelay: "0.3s" }} />
    <rect x="72" y="76" width="35" height="12" rx="6" fill="hsl(var(--primary))" className="animate-pulse" style={{ animationDelay: "0.6s" }} />
    
    {/* Typing indicator */}
    <g className="animate-bounce" style={{ animationDuration: "1s" }}>
      <circle cx="80" cy="105" r="3" fill="hsl(var(--accent))" />
      <circle cx="92" cy="105" r="3" fill="hsl(var(--accent))" style={{ opacity: 0.7 }} />
      <circle cx="104" cy="105" r="3" fill="hsl(var(--accent))" style={{ opacity: 0.4 }} />
    </g>
    
    {/* Connection lines radiating out */}
    <g stroke="hsl(var(--primary))" strokeWidth="2" strokeDasharray="4 4" className="animate-dash">
      <line x1="145" y1="60" x2="175" y2="40" />
      <line x1="145" y1="80" x2="180" y2="80" />
      <line x1="145" y1="100" x2="175" y2="120" />
    </g>
    
    {/* Dots at end of lines */}
    <circle cx="178" cy="38" r="6" fill="hsl(var(--accent))" className="animate-pulse" />
    <circle cx="183" cy="80" r="6" fill="hsl(var(--primary))" className="animate-pulse" style={{ animationDelay: "0.2s" }} />
    <circle cx="178" cy="122" r="6" fill="hsl(var(--accent))" className="animate-pulse" style={{ animationDelay: "0.4s" }} />
  </svg>
);

// Step 2: AI Matching - network nodes connecting
const Step2Illustration = () => (
  <svg viewBox="0 0 200 160" className="w-full h-full" fill="none">
    {/* Central AI hub */}
    <g className="animate-pulse-glow">
      <circle cx="100" cy="80" r="30" fill="hsl(var(--primary))" />
      <circle cx="100" cy="80" r="22" fill="hsl(var(--background))" />
      <text x="100" y="86" textAnchor="middle" fontSize="16" fontWeight="bold" fill="hsl(var(--primary))">AI</text>
    </g>
    
    {/* Pulsing rings */}
    <circle cx="100" cy="80" r="42" stroke="hsl(var(--primary) / 0.3)" strokeWidth="2" fill="none" className="animate-ping" style={{ animationDuration: "2s" }} />
    <circle cx="100" cy="80" r="55" stroke="hsl(var(--accent) / 0.2)" strokeWidth="1" fill="none" className="animate-ping" style={{ animationDuration: "3s" }} />
    
    {/* Connection lines */}
    <g strokeDasharray="4 2" className="animate-dash">
      <line x1="70" y1="80" x2="30" y2="45" stroke="hsl(var(--accent))" strokeWidth="2" />
      <line x1="70" y1="80" x2="30" y2="115" stroke="hsl(var(--accent))" strokeWidth="2" />
      <line x1="130" y1="80" x2="170" y2="45" stroke="hsl(var(--primary))" strokeWidth="2" />
      <line x1="130" y1="80" x2="170" y2="115" stroke="hsl(var(--primary))" strokeWidth="2" />
    </g>
    
    {/* Provider nodes */}
    <g>
      <circle cx="25" cy="40" r="18" fill="hsl(var(--muted))" stroke="hsl(var(--accent))" strokeWidth="2" />
      <text x="25" y="44" textAnchor="middle" fontSize="10" fill="hsl(var(--foreground))">Dr</text>
    </g>
    <g>
      <circle cx="25" cy="120" r="18" fill="hsl(var(--muted))" stroke="hsl(var(--accent))" strokeWidth="2" />
      <text x="25" y="124" textAnchor="middle" fontSize="10" fill="hsl(var(--foreground))">Lab</text>
    </g>
    <g>
      <circle cx="175" cy="40" r="18" fill="hsl(var(--muted))" stroke="hsl(var(--primary))" strokeWidth="2" />
      <text x="175" y="44" textAnchor="middle" fontSize="8" fill="hsl(var(--foreground))">Hosp</text>
    </g>
    <g>
      <circle cx="175" cy="120" r="18" fill="hsl(var(--muted))" stroke="hsl(var(--primary))" strokeWidth="2" />
      <text x="175" y="124" textAnchor="middle" fontSize="10" fill="hsl(var(--foreground))">Rx</text>
    </g>
  </svg>
);

// Step 3: Video consultation
const Step3Illustration = () => (
  <svg viewBox="0 0 200 160" className="w-full h-full" fill="none">
    {/* Laptop/Device */}
    <rect x="25" y="25" width="150" height="95" rx="8" fill="hsl(var(--card))" stroke="hsl(var(--border))" strokeWidth="2" />
    <rect x="32" y="32" width="136" height="81" rx="4" fill="hsl(var(--muted))" />
    
    {/* Split screen video call */}
    <rect x="36" y="36" width="62" height="52" rx="3" fill="hsl(var(--background))" stroke="hsl(var(--primary) / 0.3)" strokeWidth="1" />
    <rect x="102" y="36" width="62" height="52" rx="3" fill="hsl(var(--background))" stroke="hsl(var(--accent) / 0.3)" strokeWidth="1" />
    
    {/* Patient icon on left */}
    <circle cx="67" cy="55" r="12" fill="hsl(var(--primary) / 0.2)" />
    <circle cx="67" cy="52" r="5" fill="hsl(var(--primary))" />
    <ellipse cx="67" cy="68" rx="8" ry="5" fill="hsl(var(--primary))" />
    
    {/* Doctor icon on right */}
    <circle cx="133" cy="55" r="12" fill="hsl(var(--accent) / 0.2)" />
    <circle cx="133" cy="52" r="5" fill="hsl(var(--accent))" />
    <ellipse cx="133" cy="68" rx="8" ry="5" fill="hsl(var(--accent))" />
    {/* Stethoscope hint */}
    <path d="M128 65 Q133 63 138 65" stroke="hsl(var(--foreground))" strokeWidth="2" fill="none" />
    
    {/* Call controls */}
    <g>
      <circle cx="67" cy="100" r="6" fill="hsl(var(--destructive))" />
      <rect x="95" y="96" width="10" height="8" rx="2" fill="hsl(var(--muted-foreground))" />
      <circle cx="133" cy="100" r="6" fill="hsl(var(--accent))" />
    </g>
    
    {/* Laptop base */}
    <path d="M15 120 L25 125 L175 125 L185 120 Z" fill="hsl(var(--muted))" />
    
    {/* Connection indicator */}
    <circle cx="158" cy="42" r="4" fill="hsl(var(--accent))" className="animate-pulse" />
    
    {/* Sound waves */}
    <g stroke="hsl(var(--accent))" strokeWidth="1.5" fill="none" className="animate-pulse">
      <path d="M168 55 Q175 60 168 65" strokeLinecap="round" />
      <path d="M173 50 Q183 60 173 70" strokeLinecap="round" style={{ animationDelay: "0.2s" }} />
    </g>
  </svg>
);

// Step 4: Complete care journey
const Step4Illustration = () => (
  <svg viewBox="0 0 200 160" className="w-full h-full" fill="none">
    {/* Journey path */}
    <path 
      d="M20 130 C45 130 50 80 85 80 C120 80 120 40 155 40 C175 40 185 20 195 20" 
      stroke="url(#gradient-path)" 
      strokeWidth="3" 
      fill="none" 
      strokeDasharray="8 4"
      className="animate-dash"
      strokeLinecap="round"
    />
    
    <defs>
      <linearGradient id="gradient-path" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="hsl(var(--primary))" />
        <stop offset="100%" stopColor="hsl(var(--accent))" />
      </linearGradient>
    </defs>
    
    {/* Start - Diagnosis (clipboard) */}
    <g>
      <circle cx="20" cy="130" r="16" fill="hsl(var(--muted))" stroke="hsl(var(--primary))" strokeWidth="2" />
      <rect x="12" y="122" width="16" height="18" rx="2" fill="hsl(var(--primary))" />
      <line x1="15" y1="128" x2="25" y2="128" stroke="hsl(var(--primary-foreground))" strokeWidth="1.5" />
      <line x1="15" y1="132" x2="25" y2="132" stroke="hsl(var(--primary-foreground))" strokeWidth="1.5" />
      <line x1="15" y1="136" x2="22" y2="136" stroke="hsl(var(--primary-foreground))" strokeWidth="1.5" />
    </g>
    
    {/* Mid - Treatment */}
    <g>
      <circle cx="85" cy="80" r="16" fill="hsl(var(--muted))" stroke="hsl(var(--accent))" strokeWidth="2" />
      <path d="M79 80 H91 M85 74 V86" stroke="hsl(var(--accent))" strokeWidth="3" strokeLinecap="round" />
    </g>
    
    {/* Medication point */}
    <g>
      <circle cx="155" cy="40" r="16" fill="hsl(var(--muted))" stroke="hsl(var(--primary))" strokeWidth="2" />
      <rect x="147" y="32" width="16" height="16" rx="3" fill="hsl(var(--primary))" />
      <path d="M151 40 H159 M155 36 V44" stroke="hsl(var(--primary-foreground))" strokeWidth="2" strokeLinecap="round" />
    </g>
    
    {/* End - Success checkmark */}
    <g className="animate-bounce" style={{ animationDuration: "2s" }}>
      <circle cx="185" cy="20" r="14" fill="hsl(var(--accent))" />
      <path d="M178 20 L182 24 L192 14" stroke="hsl(var(--accent-foreground))" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
    
    {/* Heart pulse */}
    <g className="animate-pulse">
      <path d="M50 110 L55 110 L58 100 L61 120 L64 110 L70 110" stroke="hsl(var(--accent))" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  </svg>
);

const steps = [
  {
    number: "01",
    title: "Tell Imisi What You Need",
    description: "Describe your symptoms, medical concern, emergency level, or healthcare need using \"Imisi\" your personal health assistant. Whether it's a consultation, lab test, medication, or insurance support, Imisi understands your intent instantly.",
    Illustration: Step1Illustration,
  },
  {
    number: "02",
    title: "Get Matched in Real Time",
    description: "Imisi matches you with verified doctors, laboratories, pharmacies, hospitals, and insurers based on urgency, location, availability, and care requirements—ensuring the fastest and most relevant response.",
    Illustration: Step2Illustration,
  },
  {
    number: "03",
    title: "Connect and Take Action",
    description: "Consult a healthcare professional via chat, voice, or video, book diagnostic tests, locate medicines, or activate insurance support—all within a single platform and without delays.",
    Illustration: Step3Illustration,
  },
  {
    number: "04",
    title: "Receive End-to-End Care",
    description: "From diagnosis to treatment and medication fulfillment, Imisi coordinates your entire care journey—online or in person—so you receive prompt, reliable, and continuous healthcare support.",
    Illustration: Step4Illustration,
  },
];

const HowItWorksSection = () => {
  return (
    <section id="how-it-works" className="min-h-screen pt-24 md:pt-32 pb-16 bg-background relative overflow-hidden">
      {/* Background Elements - Blockradar inspired */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 right-10 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-40 left-10 w-80 h-80 bg-accent/5 rounded-full blur-3xl" />
      </div>

      <div className="container mx-auto px-4 relative z-10">
        {/* Hero Headline - Blockradar style with alternating colors */}
        <div className="max-w-5xl mx-auto text-center mb-16">
          <h1 className="text-4xl md:text-5xl lg:text-7xl font-extrabold leading-tight mb-8 tracking-tight">
            <span className="text-foreground">Fast, </span>
            <span className="text-primary">Trusted </span>
            <span className="text-foreground">Healthcare—</span>
            <br />
            <span className="text-foreground">When </span>
            <span className="text-accent">Every Minute </span>
            <span className="text-foreground">Matters.</span>
          </h1>
          
          <p className="text-lg md:text-xl text-muted-foreground max-w-4xl mx-auto leading-relaxed">
            Imisi Health is an AI-powered healthcare marketplace that enables patients to find, connect, and access verified healthcare services in under 10 minutes, even during medical emergencies—across consultation, diagnostics, treatment, pharmaceuticals, and health insurance.
          </p>
        </div>

        {/* Steps Grid */}
        <div className="relative max-w-6xl mx-auto mb-16">
          {/* Connection Line for desktop */}
          <div className="hidden lg:block absolute top-40 left-[10%] right-[10%] h-0.5 bg-gradient-to-r from-primary/20 via-accent to-primary/20" />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((step) => (
              <div
                key={step.title}
                className="relative text-center group"
              >
                {/* Illustration Container */}
                <div className="relative mb-6">
                  <div className="w-full h-44 rounded-2xl bg-card border border-border/50 flex items-center justify-center shadow-soft group-hover:shadow-glow transition-all duration-500 overflow-hidden web3-glow">
                    <step.Illustration />
                  </div>
                  <span className="absolute -top-3 -right-3 w-10 h-10 rounded-full gradient-primary text-primary-foreground text-sm font-bold flex items-center justify-center shadow-glow">
                    {step.number}
                  </span>
                </div>

                <h3 className="text-lg font-semibold text-foreground mb-3">
                  {step.title}
                </h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* CTA Section */}
        <div className="max-w-3xl mx-auto text-center mb-12">
          <p className="text-lg text-muted-foreground mb-8">
            Join patients who have found better, faster healthcare through Imisi Health. Your journey to wellness starts now.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-6">
            <Button size="lg" className="gradient-primary text-primary-foreground border-0 shadow-glow hover:shadow-glow-accent transition-shadow">
              Find Care Now
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
            <Button variant="outline" size="lg" className="border-border hover:bg-muted">
              Join as Provider
            </Button>
          </div>

          <p className="text-sm text-muted-foreground">
            No subscription required • Pay only for services you use
          </p>
        </div>
      </div>
    </section>
  );
};

export default HowItWorksSection;
