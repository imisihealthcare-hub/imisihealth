import { Button } from "@/components/ui/button";
import { Star, MapPin, Clock, ArrowRight } from "lucide-react";

const providers = [
  {
    name: "Dr. Adaeze Okoro",
    specialty: "General Physician",
    location: "Lagos, Nigeria",
    rating: 4.9,
    reviews: 234,
    availability: "Available Today",
    image: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=300&h=300&fit=crop&crop=face",
  },
  {
    name: "Dr. Chukwuemeka Eze",
    specialty: "Cardiologist",
    location: "Abuja, Nigeria",
    rating: 4.8,
    reviews: 189,
    availability: "Next Available: Tomorrow",
    image: "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=300&h=300&fit=crop&crop=face",
  },
  {
    name: "Dr. Folake Adeyemi",
    specialty: "Dermatologist",
    location: "Port Harcourt, Nigeria",
    rating: 4.9,
    reviews: 312,
    availability: "Available Today",
    image: "https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=300&h=300&fit=crop&crop=face",
  },
];

const ProvidersSection = () => {
  return (
    <section id="providers" className="py-20 md:py-28 bg-background">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-12">
          <div className="max-w-xl">
            <span className="inline-block px-4 py-1.5 bg-secondary/10 rounded-full text-secondary text-sm font-medium mb-4">
              Top Providers
            </span>
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              Connect with Trusted Professionals
            </h2>
            <p className="text-muted-foreground text-lg">
              All our healthcare providers are verified and licensed. Browse top-rated professionals ready to help.
            </p>
          </div>
          <Button variant="outline" className="self-start md:self-auto">
            View All Providers
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>

        {/* Providers Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {providers.map((provider, index) => (
            <div
              key={provider.name}
              className="group bg-card rounded-2xl border border-border/50 shadow-soft hover:shadow-card transition-all duration-300 overflow-hidden"
            >
              <div className="p-6">
                <div className="flex items-start gap-4 mb-4">
                  <img
                    src={provider.image}
                    alt={provider.name}
                    className="w-16 h-16 rounded-xl object-cover shadow-soft"
                  />
                  <div className="flex-1">
                    <h3 className="font-semibold text-foreground text-lg group-hover:text-primary transition-colors">
                      {provider.name}
                    </h3>
                    <p className="text-muted-foreground text-sm">
                      {provider.specialty}
                    </p>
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
                    <Clock className="w-4 h-4 text-primary" />
                    <span className="text-primary font-medium">{provider.availability}</span>
                  </div>
                </div>

                <Button variant="hero" className="w-full">
                  Book Appointment
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ProvidersSection;
