import { Search, UserCheck, Calendar, CheckCircle } from "lucide-react";

const steps = [
  {
    number: "01",
    icon: Search,
    title: "Tell Us What You Need",
    description: "Use our AI-powered search to describe your symptoms, preferred provider type, or specific service you're looking for.",
  },
  {
    number: "02",
    icon: UserCheck,
    title: "Get Matched Instantly",
    description: "Our system matches you with verified healthcare providers and facilities based on your location, preferences, and urgency.",
  },
  {
    number: "03",
    icon: Calendar,
    title: "Book Your Appointment",
    description: "Choose your preferred time slot and book instantly. No long wait times or complicated processes.",
  },
  {
    number: "04",
    icon: CheckCircle,
    title: "Access Quality Care",
    description: "Connect with your provider via video call, chat, or visit in person. Get the care you need quickly.",
  },
];

const HowItWorksSection = () => {
  return (
    <section id="how-it-works" className="py-20 md:py-28 bg-secondary/30">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-16">
          <span className="inline-block px-4 py-1.5 bg-primary/10 rounded-full text-primary text-sm font-medium mb-4">
            How It Works
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Healthcare Access Made Simple
          </h2>
          <p className="text-muted-foreground text-lg">
            Get the care you need in just a few simple steps. Our AI-powered platform streamlines your entire healthcare journey.
          </p>
        </div>

        {/* Steps */}
        <div className="relative max-w-5xl mx-auto">
          {/* Connection Line */}
          <div className="hidden lg:block absolute top-24 left-[10%] right-[10%] h-0.5 bg-gradient-to-r from-primary/20 via-primary to-primary/20" />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((step, index) => (
              <div
                key={step.title}
                className="relative text-center group"
              >
                {/* Number Badge */}
                <div className="relative inline-block mb-6">
                  <div className="w-20 h-20 rounded-2xl gradient-primary flex items-center justify-center shadow-card group-hover:shadow-elevated transition-all group-hover:scale-105">
                    <step.icon className="w-8 h-8 text-primary-foreground" />
                  </div>
                  <span className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-accent text-accent-foreground text-sm font-bold flex items-center justify-center shadow-soft">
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
      </div>
    </section>
  );
};

export default HowItWorksSection;
