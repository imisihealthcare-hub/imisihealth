import { Button } from "@/components/ui/button";
import { Star, MapPin, Clock, ArrowRight, Building2, FlaskConical, Pill, HeartHandshake, Wind, Ambulance, Droplets, Package, Shield } from "lucide-react";

const providers = [
  { name: "Dr. Adaeze Okoro", specialty: "General Physician", location: "Lagos, Nigeria", rating: 4.9, reviews: 234, availability: "Available Now", isAvailableNow: true, image: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=150&h=150&fit=crop&crop=face" },
  { name: "Dr. Chukwuemeka Eze", specialty: "Cardiologist", location: "Abuja, Nigeria", rating: 4.8, reviews: 189, availability: "Next Available: Tomorrow", isAvailableNow: false, image: "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=150&h=150&fit=crop&crop=face" },
  { name: "Dr. Folake Adeyemi", specialty: "Dermatologist", location: "Port Harcourt, Nigeria", rating: 4.9, reviews: 312, availability: "Available Now", isAvailableNow: true, image: "https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=150&h=150&fit=crop&crop=face" },
];

const facilities = [
  { name: "Hospitals", icon: Building2, count: "500+" },
  { name: "Diagnostic Labs", icon: FlaskConical, count: "1,200+" },
  { name: "Pharmacies", icon: Pill, count: "3,000+" },
];

const productsAndServices = [
  { name: "Caregivers", icon: HeartHandshake, count: "2,500+" },
  { name: "Oxygen Supply", icon: Wind, count: "150+" },
  { name: "Ambulances", icon: Ambulance, count: "300+" },
  { name: "Blood Banks", icon: Droplets, count: "80+" },
  { name: "Medications", icon: Package, count: "10,000+" },
  { name: "Insurance", icon: Shield, count: "50+" },
];

const ProvidersSection = () => {
  return (
    <section id="providers" className="py-20 md:py-28 bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <span className="inline-block px-4 py-1.5 bg-accent/10 border border-accent/30 rounded-full text-accent text-sm font-medium mb-4">
            Real-Time Healthcare Marketplace
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">Find and Connect to Care—Fast</h2>
          <p className="text-muted-foreground text-lg mb-4 max-w-3xl mx-auto">
            Imisi helps you <strong className="text-foreground">find, connect, and access verified healthcare providers and facilities in under 10 minutes</strong>, even during medical emergencies.
          </p>
          <Button variant="outline">
            View All Providers
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {providers.map((provider) => (
            <div key={provider.name} className="group bg-card rounded-2xl border border-border/50 shadow-soft hover:shadow-glow transition-all duration-300 overflow-hidden web3-glow">
              <div className="p-6">
                <div className="flex items-start gap-4 mb-4">
                  <img src={provider.image} alt={provider.name} className="w-16 h-16 rounded-xl object-cover shadow-soft" />
                  <div className="flex-1">
                    <h3 className="font-semibold text-foreground text-lg group-hover:text-primary transition-colors">{provider.name}</h3>
                    <p className="text-muted-foreground text-sm">{provider.specialty}</p>
                    <div className="flex items-center gap-1 mt-1">
                      <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                      <span className="font-medium text-foreground text-sm">{provider.rating}</span>
                      <span className="text-muted-foreground text-sm">({provider.reviews})</span>
                    </div>
                  </div>
                </div>
                <div className="space-y-2 mb-5">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MapPin className="w-4 h-4" />
                    {provider.location}
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="w-4 h-4 text-accent" />
                    <span className={`font-medium ${provider.isAvailableNow ? 'text-green-500' : 'text-accent'}`}>{provider.availability}</span>
                  </div>
                </div>
                <Button className="w-full gradient-primary text-primary-foreground border-0">{provider.isAvailableNow ? "Connect Now" : "Schedule"}</Button>
              </div>
            </div>
          ))}
        </div>

        <div className="mb-12">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-foreground">Healthcare Facilities</h3>
            <Button variant="outline" size="sm">View All<ArrowRight className="w-4 h-4 ml-2" /></Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {facilities.map((facility) => (
              <div key={facility.name} className="flex items-center gap-4 p-5 bg-card rounded-xl border border-border/50 hover:border-primary/30 hover:shadow-glow transition-all duration-300 cursor-pointer group">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                  <facility.icon className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h4 className="font-medium text-foreground">{facility.name}</h4>
                  <p className="text-sm text-muted-foreground">{facility.count} verified</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-foreground">Products & Services</h3>
            <Button variant="outline" size="sm">View All<ArrowRight className="w-4 h-4 ml-2" /></Button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {productsAndServices.map((item) => (
              <div key={item.name} className="flex flex-col items-center gap-3 p-5 bg-card rounded-xl border border-border/50 hover:border-accent/30 hover:shadow-glow-accent transition-all duration-300 cursor-pointer group text-center">
                <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center group-hover:bg-accent/20 transition-colors">
                  <item.icon className="w-6 h-6 text-accent" />
                </div>
                <div>
                  <h4 className="font-medium text-foreground text-sm">{item.name}</h4>
                  <p className="text-xs text-muted-foreground">{item.count}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default ProvidersSection;
