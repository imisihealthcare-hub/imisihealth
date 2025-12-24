import { Video, TestTube, Heart, Pill, Shield, Store } from "lucide-react";

// Web3 styled icon wrapper
const Web3Icon = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <div className={`relative ${className}`}>
    <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-accent/20 rounded-xl blur-md opacity-0 group-hover:opacity-100 transition-opacity" />
    <div className="relative w-14 h-14 rounded-xl bg-gradient-to-br from-primary/10 to-accent/10 border border-primary/20 flex items-center justify-center group-hover:border-accent/40 transition-all">
      {children}
    </div>
  </div>
);

const services = [
  { icon: Video, title: "Telemedicine", description: "Connect with specialist doctors for virtual consultations within minutes from anywhere.", gradient: "from-primary to-accent" },
  { icon: TestTube, title: "Diagnostics", description: "Book lab tests and diagnostic services with home sample collection available.", gradient: "from-accent to-primary" },
  { icon: Heart, title: "Treatment", description: "Access treatment facilities and hospitals for all your healthcare needs.", gradient: "from-primary to-accent" },
  { icon: Pill, title: "Pharmaceuticals", description: "Order medications online with verified pharmacies and fast delivery.", gradient: "from-accent to-primary" },
  { icon: Shield, title: "Health Insurance", description: "Compare and purchase health insurance plans that fit your needs and budget.", gradient: "from-primary to-accent" },
  { icon: Store, title: "Marketplace", description: "Find all healthcare products and services — ambulances, oxygen, blood, caregivers, and more.", gradient: "from-accent to-primary" },
];

const ServicesSection = () => {
  return (
    <section id="services" className="py-20 md:py-28 bg-background">
      <div className="container mx-auto px-4">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="inline-block px-4 py-1.5 bg-primary/10 border border-primary/30 rounded-full text-primary text-sm font-medium mb-4">
            Our Services
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Complete Healthcare Solutions
          </h2>
          <p className="text-muted-foreground text-lg">
            From consultations to insurance, we connect you with every healthcare service you need, all in one place.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
          {services.map((service) => (
            <div key={service.title} className="group p-6 bg-card rounded-2xl border border-border/50 hover:border-accent/30 shadow-soft hover:shadow-glow transition-all duration-300 hover:-translate-y-1 cursor-pointer web3-glow">
              <Web3Icon>
                <service.icon className={`w-7 h-7 bg-gradient-to-r ${service.gradient} bg-clip-text`} style={{ color: 'hsl(var(--primary))' }} />
              </Web3Icon>
              <h3 className="text-xl font-semibold text-foreground mb-2 mt-5">{service.title}</h3>
              <p className="text-muted-foreground">{service.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ServicesSection;
