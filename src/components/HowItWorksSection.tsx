import { Clock, ShieldCheck } from "lucide-react";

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

// Step 1: Patient typing on phone/chat - Chowdeck-inspired illustration
const Step1Illustration = () => (
  <svg viewBox="0 0 200 160" className="w-full h-full" fill="none">
    {/* Background shape */}
    <ellipse cx="100" cy="130" rx="70" ry="15" fill="hsl(var(--primary)/0.1)" />
    
    {/* Patient figure - Nigerian skin tone */}
    <g>
      {/* Body */}
      <path d="M65 95 C65 75 75 60 100 60 C125 60 135 75 135 95 L135 130 L65 130 Z" fill="hsl(var(--primary))" />
      {/* Head */}
      <circle cx="100" cy="45" r="25" fill="#8B5A2B" />
      {/* Hair */}
      <path d="M78 35 C78 20 122 20 122 35 C122 28 78 28 78 35" fill="#1a1a1a" />
      {/* Face */}
      <circle cx="92" cy="42" r="2" fill="#1a1a1a" />
      <circle cx="108" cy="42" r="2" fill="#1a1a1a" />
      <path d="M95 52 Q100 56 105 52" stroke="#1a1a1a" strokeWidth="2" fill="none" strokeLinecap="round" />
      {/* Arms holding phone */}
      <path d="M70 100 Q60 105 65 115" stroke="#8B5A2B" strokeWidth="8" fill="none" strokeLinecap="round" />
      <path d="M130 100 Q140 105 135 115" stroke="#8B5A2B" strokeWidth="8" fill="none" strokeLinecap="round" />
    </g>
    
    {/* Phone */}
    <rect x="85" y="95" width="30" height="45" rx="4" fill="hsl(var(--background))" stroke="hsl(var(--border))" strokeWidth="2" />
    <rect x="88" y="100" width="24" height="35" rx="2" fill="hsl(var(--muted))" />
    
    {/* Chat bubbles on phone */}
    <rect x="90" y="103" width="15" height="6" rx="3" fill="hsl(var(--secondary))" className="animate-pulse" />
    <rect x="95" y="112" width="15" height="6" rx="3" fill="hsl(var(--primary))" className="animate-pulse" style={{ animationDelay: "0.3s" }} />
    <rect x="90" y="121" width="12" height="6" rx="3" fill="hsl(var(--secondary))" className="animate-pulse" style={{ animationDelay: "0.6s" }} />
    
    {/* Typing dots */}
    <g className="animate-bounce" style={{ animationDuration: "1s" }}>
      <circle cx="93" cy="132" r="1.5" fill="hsl(var(--primary))" />
      <circle cx="98" cy="132" r="1.5" fill="hsl(var(--primary))" style={{ opacity: 0.7 }} />
      <circle cx="103" cy="132" r="1.5" fill="hsl(var(--primary))" style={{ opacity: 0.4 }} />
    </g>
    
    {/* Speech bubble */}
    <g className="animate-fade-in">
      <path d="M140 50 L160 40 L170 50 L170 70 L160 70 L155 80 L150 70 L140 70 Z" fill="hsl(var(--secondary))" />
      <text x="155" y="58" textAnchor="middle" fontSize="8" fill="hsl(var(--secondary-foreground))">Hi!</text>
    </g>
  </svg>
);

// Step 2: AI Matching - Multiple providers being connected
const Step2Illustration = () => (
  <svg viewBox="0 0 200 160" className="w-full h-full" fill="none">
    {/* Background */}
    <ellipse cx="100" cy="140" rx="80" ry="12" fill="hsl(var(--primary)/0.1)" />
    
    {/* Central AI hub */}
    <g className="animate-pulse">
      <circle cx="100" cy="80" r="28" fill="hsl(var(--primary))" />
      <circle cx="100" cy="80" r="20" fill="hsl(var(--background))" />
      <text x="100" y="85" textAnchor="middle" fontSize="14" fontWeight="bold" fill="hsl(var(--primary))">AI</text>
    </g>
    
    {/* Pulsing rings */}
    <circle cx="100" cy="80" r="38" stroke="hsl(var(--primary)/0.3)" strokeWidth="2" fill="none" className="animate-ping" style={{ animationDuration: "2s" }} />
    
    {/* Connection lines */}
    <g strokeDasharray="4 2" className="animate-[dash_2s_linear_infinite]">
      <line x1="72" y1="80" x2="35" y2="50" stroke="hsl(var(--secondary))" strokeWidth="2" />
      <line x1="72" y1="80" x2="35" y2="110" stroke="hsl(var(--secondary))" strokeWidth="2" />
      <line x1="128" y1="80" x2="165" y2="50" stroke="hsl(var(--secondary))" strokeWidth="2" />
      <line x1="128" y1="80" x2="165" y2="110" stroke="hsl(var(--secondary))" strokeWidth="2" />
    </g>
    
    {/* Doctor - top left */}
    <g>
      <circle cx="30" cy="45" r="18" fill="hsl(var(--secondary)/0.3)" />
      <circle cx="30" cy="40" r="8" fill="#6B4423" />
      <rect x="22" y="50" width="16" height="10" rx="3" fill="hsl(var(--background))" />
      <path d="M26 32 L30 28 L34 32" stroke="hsl(var(--background))" strokeWidth="2" fill="none" />
    </g>
    
    {/* Lab - bottom left */}
    <g>
      <circle cx="30" cy="115" r="18" fill="hsl(var(--primary)/0.3)" />
      <rect x="22" y="108" width="16" height="18" rx="2" fill="hsl(var(--primary))" />
      <ellipse cx="30" cy="109" rx="6" ry="3" fill="hsl(var(--primary-foreground)/0.5)" />
    </g>
    
    {/* Hospital - top right */}
    <g>
      <circle cx="170" cy="45" r="18" fill="hsl(var(--accent)/0.3)" />
      <rect x="160" y="35" width="20" height="20" rx="2" fill="hsl(var(--accent))" />
      <path d="M167 45 H173 M170 42 V48" stroke="hsl(var(--background))" strokeWidth="2" />
    </g>
    
    {/* Pharmacy - bottom right */}
    <g>
      <circle cx="170" cy="115" r="18" fill="hsl(var(--secondary)/0.5)" />
      <rect x="162" y="107" width="16" height="16" rx="2" fill="hsl(var(--secondary))" />
      <path d="M166 115 H174 M170 111 V119" stroke="hsl(var(--background))" strokeWidth="2" />
    </g>
  </svg>
);

// Step 3: Video consultation - Patient and doctor on call
const Step3Illustration = () => (
  <svg viewBox="0 0 200 160" className="w-full h-full" fill="none">
    {/* Background */}
    <ellipse cx="100" cy="145" rx="75" ry="10" fill="hsl(var(--primary)/0.1)" />
    
    {/* Laptop/Device */}
    <rect x="30" y="30" width="140" height="90" rx="8" fill="hsl(var(--foreground)/0.1)" />
    <rect x="35" y="35" width="130" height="80" rx="4" fill="hsl(var(--background))" />
    
    {/* Split screen video call */}
    <rect x="40" y="40" width="58" height="50" rx="3" fill="hsl(var(--muted))" />
    <rect x="102" y="40" width="58" height="50" rx="3" fill="hsl(var(--primary)/0.2)" />
    
    {/* Patient on left - Nigerian skin tone */}
    <g>
      <circle cx="69" cy="55" r="12" fill="#A0522D" />
      <circle cx="65" cy="53" r="1.5" fill="#1a1a1a" />
      <circle cx="73" cy="53" r="1.5" fill="#1a1a1a" />
      <path d="M65 60 Q69 64 73 60" stroke="#1a1a1a" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      <ellipse cx="69" cy="75" rx="10" ry="8" fill="hsl(var(--secondary))" />
      {/* Hair */}
      <path d="M58 50 C58 40 80 40 80 50" fill="#1a1a1a" />
    </g>
    
    {/* Doctor on right - Nigerian skin tone with coat */}
    <g>
      <circle cx="131" cy="55" r="12" fill="#8B4513" />
      <circle cx="127" cy="53" r="1.5" fill="#1a1a1a" />
      <circle cx="135" cy="53" r="1.5" fill="#1a1a1a" />
      <path d="M127 59 Q131 62 135 59" stroke="#1a1a1a" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      <ellipse cx="131" cy="75" rx="10" ry="8" fill="hsl(var(--background))" />
      {/* Stethoscope hint */}
      <path d="M125 70 Q131 68 137 70" stroke="hsl(var(--primary))" strokeWidth="2" fill="none" />
      {/* Hair */}
      <path d="M120 48 C120 38 142 38 142 48" fill="#1a1a1a" />
    </g>
    
    {/* Call controls */}
    <g>
      <circle cx="70" cy="100" r="6" fill="hsl(var(--destructive))" />
      <rect x="90" y="96" width="20" height="8" rx="4" fill="hsl(var(--muted))" />
      <circle cx="130" cy="100" r="6" fill="hsl(var(--secondary))" />
    </g>
    
    {/* Laptop base */}
    <path d="M20 120 L30 125 L170 125 L180 120 Z" fill="hsl(var(--foreground)/0.15)" />
    
    {/* Connection indicator */}
    <circle cx="155" cy="45" r="4" fill="hsl(var(--secondary))" className="animate-pulse" />
    
    {/* Sound waves */}
    <g stroke="hsl(var(--secondary))" strokeWidth="1.5" fill="none" className="animate-pulse">
      <path d="M165 55 Q172 60 165 65" strokeLinecap="round" />
      <path d="M170 50 Q180 60 170 70" strokeLinecap="round" style={{ animationDelay: "0.2s" }} />
    </g>
  </svg>
);

// Step 4: Complete care journey - Medicine delivery and healthy patient
const Step4Illustration = () => (
  <svg viewBox="0 0 200 160" className="w-full h-full" fill="none">
    {/* Background */}
    <ellipse cx="100" cy="145" rx="80" ry="10" fill="hsl(var(--primary)/0.1)" />
    
    {/* Journey path */}
    <path 
      d="M25 120 C50 120 55 80 85 80 C115 80 115 50 145 50 C165 50 175 30 185 30" 
      stroke="hsl(var(--primary))" 
      strokeWidth="3" 
      fill="none" 
      strokeDasharray="8 4"
      className="animate-[dash_3s_linear_infinite]"
      strokeLinecap="round"
    />
    
    {/* Start - Diagnosis (clipboard) */}
    <g>
      <circle cx="25" cy="120" r="16" fill="hsl(var(--muted))" />
      <rect x="17" y="112" width="16" height="18" rx="2" fill="hsl(var(--foreground)/0.3)" />
      <rect x="21" y="108" width="8" height="4" rx="1" fill="hsl(var(--foreground)/0.3)" />
      <line x1="20" y1="118" x2="28" y2="118" stroke="hsl(var(--background))" strokeWidth="1.5" />
      <line x1="20" y1="122" x2="28" y2="122" stroke="hsl(var(--background))" strokeWidth="1.5" />
      <line x1="20" y1="126" x2="25" y2="126" stroke="hsl(var(--background))" strokeWidth="1.5" />
    </g>
    
    {/* Mid - Doctor consultation */}
    <g>
      <circle cx="85" cy="80" r="16" fill="hsl(var(--secondary)/0.3)" />
      <circle cx="85" cy="75" r="8" fill="#6B4423" />
      <ellipse cx="85" cy="90" rx="8" ry="5" fill="hsl(var(--background))" />
      <path d="M80 68 L85 64 L90 68" stroke="hsl(var(--background))" strokeWidth="2" fill="none" />
    </g>
    
    {/* Medication point */}
    <g className="animate-[fade-in_0.7s_ease-out]">
      <circle cx="145" cy="50" r="16" fill="hsl(var(--primary)/0.3)" />
      <rect x="137" y="42" width="16" height="16" rx="2" fill="hsl(var(--primary))" />
      <path d="M141 50 H149 M145 46 V54" stroke="hsl(var(--background))" strokeWidth="2" />
    </g>
    
    {/* End - Happy healthy patient */}
    <g>
      <circle cx="185" cy="30" r="16" fill="hsl(var(--secondary))" />
      <circle cx="185" cy="25" r="8" fill="#A0522D" />
      {/* Happy face */}
      <circle cx="182" cy="23" r="1" fill="#1a1a1a" />
      <circle cx="188" cy="23" r="1" fill="#1a1a1a" />
      <path d="M181 27 Q185 31 189 27" stroke="#1a1a1a" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      {/* Arms raised */}
      <path d="M175 35 L170 25" stroke="#A0522D" strokeWidth="3" strokeLinecap="round" />
      <path d="M195 35 L200 25" stroke="#A0522D" strokeWidth="3" strokeLinecap="round" />
    </g>
    
    {/* Success checkmark */}
    <g className="animate-bounce" style={{ animationDuration: "2s" }}>
      <circle cx="195" cy="15" r="10" fill="hsl(var(--primary))" />
      <path d="M190 15 L193 18 L200 11" stroke="hsl(var(--background))" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
    
    {/* Heart pulse */}
    <g className="animate-pulse">
      <path d="M55 100 L60 100 L63 90 L66 110 L69 100 L75 100" stroke="hsl(var(--primary))" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  </svg>
);

const illustrations = [Step1Illustration, Step2Illustration, Step3Illustration, Step4Illustration];

const HowItWorksSection = () => {
  return (
    <section id="how-it-works" className="py-20 md:py-28 pt-28 md:pt-36 bg-muted/50">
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
      </div>

      {/* Add keyframes for dash animation */}
      <style>{`
        @keyframes dash {
          to {
            stroke-dashoffset: -24;
          }
        }
        .animate-\\[dash_1\\.5s_linear_infinite\\] {
          animation: dash 1.5s linear infinite;
        }
        .animate-\\[dash_2s_linear_infinite\\] {
          animation: dash 2s linear infinite;
        }
        .animate-\\[dash_3s_linear_infinite\\] {
          animation: dash 3s linear infinite;
        }
      `}</style>
    </section>
  );
};

export default HowItWorksSection;
