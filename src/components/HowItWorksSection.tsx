import { MessageSquare, Zap, Play, Heart, Clock, ShieldCheck } from "lucide-react";

const steps = [
  {
    number: "01",
    icon: MessageSquare,
    title: "Tell imisi What You Need",
    description: "Describe your symptoms, medical concern, emergency level, or healthcare need using \"imisi\" your personal health assistant. Whether it's a consultation, lab test, medication, or insurance support, imisi understands your intent instantly.",
  },
  {
    number: "02",
    icon: Zap,
    title: "Get Matched in Real Time",
    description: "imisi matches you with verified doctors, laboratories, pharmacies, hospitals, and insurers based on urgency, location, availability, and care requirements—ensuring the fastest and most relevant response.",
  },
  {
    number: "03",
    icon: (props: { className?: string }) => (
      <svg viewBox="0 0 24 24" className={props.className} fill="currentColor" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round">
        <path d="M8 5.5v13a1 1 0 0 0 1.55.83l10-6.5a1 1 0 0 0 0-1.66l-10-6.5A1 1 0 0 0 8 5.5Z" />
      </svg>
    ),
    title: "Connect and Take Action",
    description: "Consult a healthcare professional via chat, voice, or video, book diagnostic tests, locate medicines, or activate insurance support—all within a single platform and without delays.",
  },
  {
    number: "04",
    icon: Heart,
    title: "Receive End-to-End Care",
    description: "From diagnosis to treatment and medication fulfillment, imisi coordinates your entire care journey—online or in person—so you receive prompt, reliable, and continuous healthcare support.",
  },
];

const HowItWorksSection = () => {
  return (
    <section id="how-it-works" className="py-20 md:py-28 bg-muted/50">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="inline-block px-4 py-1.5 bg-secondary/10 dark:bg-white rounded-full text-secondary dark:text-[#000ec3] text-sm font-medium mb-4">
            How It Works
          </span>
          <h2 className="text-3xl md:text-4xl font-bold mb-4" style={{ color: '#000ec3' }}>
            Fast, Trusted Healthcare—When Every Minute Matters
          </h2>
          <p className="text-muted-foreground text-lg leading-relaxed">
            imisi Health is an AI-powered healthcare marketplace that enables patients to find, connect, and access verified healthcare services in under 10 minutes, even during medical emergencies—across consultation, diagnostics, treatment, pharmaceuticals, and health insurance.
          </p>
        </div>

        {/* Steps */}
        <div className="relative max-w-5xl mx-auto">
          {/* Connection Line */}
          <div className="hidden lg:block absolute top-24 left-[10%] right-[10%] h-0.5 bg-gradient-to-r from-primary/20 via-primary to-primary/20" />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((step) => (
              <div
                key={step.title}
                className="relative text-center group"
              >
                {/* Number Badge */}
                <div className="relative inline-block mb-6">
                  <div className="w-20 h-20 rounded-2xl gradient-primary flex items-center justify-center shadow-card group-hover:shadow-elevated transition-all group-hover:scale-105">
                    <step.icon className="w-8 h-8 text-primary-foreground" />
                  </div>
                  <span className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-secondary text-white text-sm font-bold flex items-center justify-center shadow-soft">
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
    </section>
  );
};

export default HowItWorksSection;
