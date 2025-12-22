import { Clock, ShieldCheck, Video, TestTube, Heart, Pill, Shield, Store } from "lucide-react";

const steps = [
  {
    number: "01",
    title: "Tell Imisi What You Need",
    description: "Describe your symptoms, medical concern, emergency level, or healthcare need using \"Imisi\" your personal health assistant. Whether it's a consultation, lab test, medication, or insurance support, Imisi understands your intent instantly.",
  },
  {
    number: "02",
    title: "Get Matched in Real Time",
    description: "Imisi matches you with verified doctors, laboratories, pharmacies, hospitals, and insurers based on urgency, location, availability, and care requirements—ensuring the fastest and most relevant response.",
  },
  {
    number: "03",
    title: "Connect and Take Action",
    description: "Consult a healthcare professional via chat, voice, or video, book diagnostic tests, locate medicines, or activate insurance support—all within a single platform and without delays.",
  },
  {
    number: "04",
    title: "Receive End-to-End Care",
    description: "From diagnosis to treatment and medication fulfillment, Imisi coordinates your entire care journey—online or in person—so you receive prompt, reliable, and continuous healthcare support.",
  },
];

// Step 1: Patient typing on phone/chat - Animated chat illustration
const Step1Illustration = () => (
  <svg viewBox="0 0 200 160" className="w-full h-full" fill="none">
    {/* Phone body */}
    <rect x="55" y="20" width="90" height="120" rx="12" fill="hsl(var(--primary))" className="drop-shadow-lg" />
    <rect x="60" y="30" width="80" height="100" rx="8" fill="hsl(var(--background))" />
    
    {/* Chat bubbles with animation */}
    <g className="animate-pulse">
      <rect x="68" y="40" width="50" height="16" rx="8" fill="hsl(var(--muted))" />
      <rect x="68" y="42" width="40" height="4" rx="2" fill="hsl(var(--muted-foreground)/0.3)" />
      <rect x="68" y="48" width="30" height="4" rx="2" fill="hsl(var(--muted-foreground)/0.3)" />
    </g>
    
    {/* User message bubble */}
    <g>
      <rect x="82" y="62" width="52" height="20" rx="10" fill="hsl(var(--secondary))" className="animate-[fade-in_1s_ease-out]" />
      <rect x="88" y="68" width="40" height="3" rx="1.5" fill="hsl(var(--secondary-foreground)/0.8)" />
      <rect x="88" y="74" width="28" height="3" rx="1.5" fill="hsl(var(--secondary-foreground)/0.6)" />
    </g>
    
    {/* Typing indicator */}
    <g className="animate-bounce" style={{ animationDelay: "0.5s" }}>
      <circle cx="76" cy="95" r="3" fill="hsl(var(--primary))" />
      <circle cx="86" cy="95" r="3" fill="hsl(var(--primary))" className="opacity-70" />
      <circle cx="96" cy="95" r="3" fill="hsl(var(--primary))" className="opacity-40" />
    </g>
    
    {/* Patient figure */}
    <g className="animate-[fade-in_0.8s_ease-out]">
      <circle cx="30" cy="80" r="12" fill="hsl(var(--secondary))" />
      <circle cx="30" cy="75" r="6" fill="hsl(var(--secondary-foreground)/0.3)" />
      <ellipse cx="30" cy="88" rx="8" ry="5" fill="hsl(var(--secondary))" />
    </g>
    
    {/* Signal waves */}
    <path d="M160 50 Q170 60 160 70" stroke="hsl(var(--primary))" strokeWidth="2" fill="none" className="animate-pulse" strokeLinecap="round" />
    <path d="M168 45 Q182 60 168 75" stroke="hsl(var(--primary))" strokeWidth="2" fill="none" className="animate-pulse" style={{ animationDelay: "0.3s" }} strokeLinecap="round" />
  </svg>
);

// Step 2: Matching animation - AI connecting patient to providers
const Step2Illustration = () => (
  <svg viewBox="0 0 200 160" className="w-full h-full" fill="none">
    {/* Central AI hub */}
    <g className="animate-pulse">
      <circle cx="100" cy="80" r="25" fill="hsl(var(--primary))" />
      <circle cx="100" cy="80" r="18" fill="hsl(var(--background))" />
      <text x="100" y="85" textAnchor="middle" fontSize="12" fontWeight="bold" fill="hsl(var(--primary))">AI</text>
    </g>
    
    {/* Connection lines with animation */}
    <g stroke="hsl(var(--secondary))" strokeWidth="2" strokeDasharray="4 2">
      <line x1="75" y1="80" x2="45" y2="50" className="animate-[dash_1.5s_linear_infinite]" />
      <line x1="75" y1="80" x2="45" y2="110" className="animate-[dash_1.5s_linear_infinite]" style={{ animationDelay: "0.3s" }} />
      <line x1="125" y1="80" x2="155" y2="50" className="animate-[dash_1.5s_linear_infinite]" style={{ animationDelay: "0.6s" }} />
      <line x1="125" y1="80" x2="155" y2="110" className="animate-[dash_1.5s_linear_infinite]" style={{ animationDelay: "0.9s" }} />
    </g>
    
    {/* Patient icon (left) */}
    <g className="animate-[fade-in_0.5s_ease-out]">
      <circle cx="35" cy="45" r="12" fill="hsl(var(--muted))" />
      <circle cx="35" cy="41" r="5" fill="hsl(var(--foreground)/0.2)" />
      <ellipse cx="35" cy="51" rx="6" ry="4" fill="hsl(var(--foreground)/0.2)" />
    </g>
    
    {/* Doctor icon (top right) */}
    <g className="animate-[fade-in_0.7s_ease-out]">
      <circle cx="165" cy="45" r="12" fill="hsl(var(--secondary))" />
      <circle cx="165" cy="41" r="5" fill="hsl(var(--secondary-foreground)/0.3)" />
      <rect x="159" y="47" width="12" height="6" rx="2" fill="hsl(var(--secondary-foreground)/0.3)" />
      <path d="M160 35 L165 30 L170 35" stroke="hsl(var(--background))" strokeWidth="2" fill="none" />
    </g>
    
    {/* Lab icon (bottom left) */}
    <g className="animate-[fade-in_0.6s_ease-out]">
      <circle cx="35" cy="115" r="12" fill="hsl(var(--primary)/0.3)" />
      <rect x="30" y="108" width="10" height="14" rx="2" fill="hsl(var(--primary))" />
      <ellipse cx="35" cy="109" rx="5" ry="2" fill="hsl(var(--primary-foreground)/0.5)" />
    </g>
    
    {/* Pharmacy icon (bottom right) */}
    <g className="animate-[fade-in_0.8s_ease-out]">
      <circle cx="165" cy="115" r="12" fill="hsl(var(--secondary)/0.5)" />
      <rect x="160" y="109" width="10" height="12" rx="1" fill="hsl(var(--secondary))" />
      <path d="M162 115 H168 M165 112 V118" stroke="hsl(var(--background))" strokeWidth="2" />
    </g>
    
    {/* Pulsing rings */}
    <circle cx="100" cy="80" r="35" stroke="hsl(var(--primary)/0.3)" strokeWidth="1" fill="none" className="animate-ping" style={{ animationDuration: "2s" }} />
    <circle cx="100" cy="80" r="45" stroke="hsl(var(--primary)/0.2)" strokeWidth="1" fill="none" className="animate-ping" style={{ animationDuration: "2.5s" }} />
  </svg>
);

// Step 3: Video call / consultation illustration
const Step3Illustration = () => (
  <svg viewBox="0 0 200 160" className="w-full h-full" fill="none">
    {/* Laptop/Screen */}
    <rect x="35" y="25" width="130" height="85" rx="8" fill="hsl(var(--foreground)/0.1)" />
    <rect x="40" y="30" width="120" height="75" rx="4" fill="hsl(var(--background))" />
    
    {/* Video call split screen */}
    <rect x="45" y="35" width="55" height="45" rx="3" fill="hsl(var(--muted))" />
    <rect x="105" y="35" width="50" height="45" rx="3" fill="hsl(var(--primary)/0.2)" />
    
    {/* Patient on call */}
    <g className="animate-[fade-in_0.5s_ease-out]">
      <circle cx="72" cy="50" r="10" fill="hsl(var(--secondary))" />
      <circle cx="72" cy="47" r="4" fill="hsl(var(--secondary-foreground)/0.3)" />
      <ellipse cx="72" cy="56" rx="6" ry="4" fill="hsl(var(--secondary-foreground)/0.3)" />
    </g>
    
    {/* Doctor on call */}
    <g className="animate-[fade-in_0.7s_ease-out]">
      <circle cx="130" cy="50" r="10" fill="hsl(var(--primary))" />
      <circle cx="130" cy="47" r="4" fill="hsl(var(--primary-foreground)/0.5)" />
      <ellipse cx="130" cy="56" rx="6" ry="4" fill="hsl(var(--primary-foreground)/0.5)" />
      <path d="M125 41 L130 37 L135 41" stroke="hsl(var(--background))" strokeWidth="2" fill="none" />
    </g>
    
    {/* Call controls */}
    <g className="animate-pulse">
      <circle cx="70" cy="92" r="6" fill="hsl(var(--destructive))" />
      <rect x="85" y="88" width="30" height="8" rx="4" fill="hsl(var(--muted))" />
      <circle cx="130" cy="92" r="6" fill="hsl(var(--secondary))" />
    </g>
    
    {/* Laptop base */}
    <path d="M25 110 L35 115 L165 115 L175 110 Z" fill="hsl(var(--foreground)/0.15)" />
    <ellipse cx="100" cy="115" rx="70" ry="5" fill="hsl(var(--foreground)/0.1)" />
    
    {/* Sound waves */}
    <g stroke="hsl(var(--secondary))" strokeWidth="1.5" fill="none">
      <path d="M165 50 Q172 55 165 60" className="animate-pulse" strokeLinecap="round" />
      <path d="M170 45 Q180 55 170 65" className="animate-pulse" style={{ animationDelay: "0.2s" }} strokeLinecap="round" />
    </g>
    
    {/* Connection indicator */}
    <g className="animate-bounce" style={{ animationDuration: "2s" }}>
      <circle cx="155" cy="35" r="4" fill="hsl(var(--secondary))" />
    </g>
  </svg>
);

// Step 4: Care journey / medicine delivery
const Step4Illustration = () => (
  <svg viewBox="0 0 200 160" className="w-full h-full" fill="none">
    {/* Journey path */}
    <path 
      d="M20 120 C40 120 50 80 80 80 C110 80 110 50 140 50 C160 50 170 30 190 30" 
      stroke="hsl(var(--primary))" 
      strokeWidth="3" 
      fill="none" 
      strokeDasharray="8 4"
      className="animate-[dash_3s_linear_infinite]"
      strokeLinecap="round"
    />
    
    {/* Start point - Diagnosis */}
    <g className="animate-[fade-in_0.3s_ease-out]">
      <circle cx="20" cy="120" r="15" fill="hsl(var(--muted))" />
      <rect x="14" y="113" width="12" height="14" rx="2" fill="hsl(var(--foreground)/0.3)" />
      <line x1="17" y1="117" x2="23" y2="117" stroke="hsl(var(--background))" strokeWidth="1.5" />
      <line x1="17" y1="121" x2="23" y2="121" stroke="hsl(var(--background))" strokeWidth="1.5" />
      <line x1="17" y1="125" x2="21" y2="125" stroke="hsl(var(--background))" strokeWidth="1.5" />
    </g>
    
    {/* Mid point - Treatment */}
    <g className="animate-[fade-in_0.5s_ease-out]">
      <circle cx="80" cy="80" r="15" fill="hsl(var(--secondary)/0.3)" />
      <circle cx="80" cy="76" r="6" fill="hsl(var(--secondary))" />
      <ellipse cx="80" cy="87" rx="8" ry="5" fill="hsl(var(--secondary))" />
      <path d="M76 70 L80 66 L84 70" stroke="hsl(var(--background))" strokeWidth="2" fill="none" />
    </g>
    
    {/* Medication point */}
    <g className="animate-[fade-in_0.7s_ease-out]">
      <circle cx="140" cy="50" r="15" fill="hsl(var(--primary)/0.3)" />
      <rect x="133" y="43" width="14" height="14" rx="2" fill="hsl(var(--primary))" />
      <path d="M136 50 H144 M140 46 V54" stroke="hsl(var(--background))" strokeWidth="2" />
    </g>
    
    {/* End point - Healthy patient */}
    <g className="animate-[scale-in_0.8s_ease-out]">
      <circle cx="190" cy="30" r="15" fill="hsl(var(--secondary))" />
      <circle cx="190" cy="26" r="6" fill="hsl(var(--secondary-foreground)/0.3)" />
      <ellipse cx="190" cy="37" rx="7" ry="4" fill="hsl(var(--secondary-foreground)/0.3)" />
      {/* Happy expression */}
      <path d="M186 26 Q190 30 194 26" stroke="hsl(var(--background))" strokeWidth="1.5" fill="none" strokeLinecap="round" />
    </g>
    
    {/* Heart pulse effect */}
    <g className="animate-pulse">
      <path d="M165 70 L170 70 L173 60 L176 80 L179 70 L185 70" stroke="hsl(var(--primary))" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
    
    {/* Delivery/Movement indicator */}
    <g>
      <circle cx="110" cy="65" r="5" fill="hsl(var(--secondary))" className="animate-ping" style={{ animationDuration: "1.5s" }} />
    </g>
    
    {/* Success checkmark at end */}
    <g className="animate-bounce" style={{ animationDuration: "2s" }}>
      <circle cx="195" cy="15" r="8" fill="hsl(var(--primary))" />
      <path d="M191 15 L194 18 L200 12" stroke="hsl(var(--background))" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  </svg>
);

const illustrations = [Step1Illustration, Step2Illustration, Step3Illustration, Step4Illustration];

const HowItWorksSection = () => {
  return (
    <section id="how-it-works" className="py-20 md:py-28 bg-muted/50">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="inline-block px-4 py-1.5 bg-secondary/10 rounded-full text-secondary text-sm font-medium mb-4">
            How It Works
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Fast, Trusted Healthcare—When Every Minute Matters
          </h2>
          <p className="text-muted-foreground text-lg leading-relaxed">
            Imisi Health is an AI-powered healthcare marketplace that enables patients to find, connect, and access verified healthcare services in under 10 minutes, even during medical emergencies—across consultation, diagnostics, treatment, pharmaceuticals, and health insurance.
          </p>
        </div>

        {/* Steps */}
        <div className="relative max-w-6xl mx-auto">
          {/* Connection Line */}
          <div className="hidden lg:block absolute top-32 left-[10%] right-[10%] h-0.5 bg-gradient-to-r from-primary/20 via-primary to-primary/20" />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((step, index) => {
              const Illustration = illustrations[index];
              return (
                <div
                  key={step.title}
                  className="relative text-center group"
                >
                  {/* Illustration Container */}
                  <div className="relative mb-6">
                    <div className="w-full h-40 rounded-2xl bg-gradient-to-br from-background via-background to-muted/50 border border-border/50 flex items-center justify-center shadow-soft group-hover:shadow-card transition-all duration-300 group-hover:scale-[1.02] overflow-hidden">
                      <Illustration />
                    </div>
                    <span className="absolute -top-3 -right-3 w-10 h-10 rounded-full gradient-primary text-primary-foreground text-sm font-bold flex items-center justify-center shadow-elevated">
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
              );
            })}
          </div>
        </div>

        {/* Trust Indicators */}
        <div className="flex flex-wrap justify-center gap-6 mt-16">
          <div className="flex items-center gap-2 px-4 py-2 bg-background rounded-full shadow-soft">
            <Clock className="w-5 h-5 text-primary" />
            <span className="text-sm font-medium text-foreground">Average connection time: under 10 minutes</span>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-background rounded-full shadow-soft">
            <ShieldCheck className="w-5 h-5 text-primary" />
            <span className="text-sm font-medium text-foreground">All providers and facilities are verified</span>
          </div>
        </div>

        {/* Services Section - Complete Healthcare Solutions */}
        <div className="mt-24">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-block px-4 py-1.5 bg-secondary/10 rounded-full text-secondary text-sm font-medium mb-4">
              Complete Healthcare Solutions
            </span>
            <p className="text-muted-foreground text-lg">
              From consultations to insurance, we connect you with every healthcare service you need, all in one place.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: Video,
                title: "Telemedicine",
                description: "Connect with specialist doctors for virtual consultations within minutes from anywhere.",
                color: "bg-primary/10 text-primary",
              },
              {
                icon: TestTube,
                title: "Diagnostics",
                description: "Book lab tests and diagnostic services with home sample collection available.",
                color: "bg-accent/10 text-accent",
              },
              {
                icon: Heart,
                title: "Treatment",
                description: "Access treatment facilities and hospitals for all your healthcare needs.",
                color: "bg-pink-500/10 text-pink-500",
              },
              {
                icon: Pill,
                title: "Pharmaceuticals",
                description: "Order medications online with verified pharmacies and fast delivery.",
                color: "bg-emerald-500/10 text-emerald-500",
              },
              {
                icon: Shield,
                title: "Health Insurance",
                description: "Compare and purchase health insurance plans that fit your needs and budget.",
                color: "bg-blue-500/10 text-blue-500",
              },
              {
                icon: Store,
                title: "Marketplace",
                description: "Find all healthcare products and services — ambulances, oxygen, blood, caregivers, and more.",
                color: "bg-purple-500/10 text-purple-500",
              },
            ].map((service, index) => (
              <div
                key={service.title}
                className="group p-6 bg-background rounded-2xl border border-border/50 shadow-soft hover:shadow-card transition-all duration-300 hover:-translate-y-1 cursor-pointer"
              >
                <div className={`w-14 h-14 rounded-xl ${service.color} flex items-center justify-center mb-5 group-hover:scale-110 transition-transform`}>
                  <service.icon className="w-7 h-7" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-2">
                  {service.title}
                </h3>
                <p className="text-muted-foreground">
                  {service.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Add keyframes for dash animation */}
      <style>{`
        @keyframes dash {
          to {
            stroke-dashoffset: -20;
          }
        }
      `}</style>
    </section>
  );
};

export default HowItWorksSection;
