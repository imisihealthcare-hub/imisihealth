import { Store, TestTube, Pill, Heart, Shield, Video } from "lucide-react";

const services = [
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
];

const ServicesSection = () => {
  return (
    <section id="marketplace" className="py-20 md:py-28 bg-background">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-16">
          <span className="inline-block px-4 py-1.5 bg-white rounded-full text-sm font-medium mb-4 shadow-soft border border-border/30" style={{ color: '#000ec3' }}>
            Our Services
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Complete Healthcare Solutions
          </h2>
          <p className="text-muted-foreground text-lg">
            From consultations to insurance, we connect you with every healthcare service you need, all in one place.
          </p>
        </div>

        {/* Services Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((service, index) => (
            <div
              key={service.title}
              className="group p-6 bg-card rounded-2xl border border-border/50 shadow-soft hover:shadow-card transition-all duration-300 hover:-translate-y-1 cursor-pointer"
              style={{ animationDelay: `${index * 0.1}s` }}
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
    </section>
  );
};

export default ServicesSection;
