import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Star, MapPin, Clock, ArrowRight, Building2, FlaskConical, Pill, HeartHandshake, Wind, Ambulance, Droplets, Package, Shield, Loader2, Award } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { providerDirectory, mapServiceType, mapServiceLabel } from "@/data/providerDirectory";
import StarRating from "@/components/marketplace/StarRating";
import doctorFemale1 from "@/assets/providers/doctor-female-1.png";
import doctorMale1 from "@/assets/providers/doctor-male-1.png";
import doctorFemale2 from "@/assets/providers/doctor-female-2.png";

interface TopProvider {
  name: string;
  specialty: string;
  location: string;
  rating: number;
  reviews: number;
  availability: string;
  isAvailableNow: boolean;
  image: string;
}

const fallbackProviders: TopProvider[] = [
  {
    name: "Dr. Adaeze Okoro",
    specialty: "General Physician",
    location: "Lagos, Nigeria",
    rating: 0,
    reviews: 0,
    availability: "Available Now",
    isAvailableNow: true,
    image: "https://images.unsplash.com/photo-1622253694242-abeb37a33e97?w=300&h=300&fit=crop&crop=face",
  },
  {
    name: "Dr. Chukwuemeka Eze",
    specialty: "Cardiologist",
    location: "Abuja, Nigeria",
    rating: 0,
    reviews: 0,
    availability: "Next Available: Tomorrow",
    isAvailableNow: false,
    image: "https://images.unsplash.com/photo-1582750433449-648ed127bb54?w=300&h=300&fit=crop&crop=face",
  },
  {
    name: "Dr. Folake Adeyemi",
    specialty: "Dermatologist",
    location: "Port Harcourt, Nigeria",
    rating: 0,
    reviews: 0,
    availability: "Available Now",
    isAvailableNow: true,
    image: "https://images.unsplash.com/photo-1551884170-09fb70a3a2ed?w=300&h=300&fit=crop&crop=face",
  },
];

const providerImages = [
  "https://images.unsplash.com/photo-1622253694242-abeb37a33e97?w=300&h=300&fit=crop&crop=face",
  "https://images.unsplash.com/photo-1582750433449-648ed127bb54?w=300&h=300&fit=crop&crop=face",
  "https://images.unsplash.com/photo-1551884170-09fb70a3a2ed?w=300&h=300&fit=crop&crop=face",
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
  const navigate = useNavigate();
  const [topProviders, setTopProviders] = useState<TopProvider[]>(fallbackProviders);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTopRated = async () => {
      try {
        // Fetch all ratings and aggregate
        const { data: ratings, error } = await supabase
          .from("provider_ratings" as any)
          .select("provider_identifier, rating");

        if (error) throw error;
        if (!ratings || ratings.length === 0) {
          setLoading(false);
          return;
        }

        // Aggregate ratings per provider
        const agg: Record<string, { total: number; count: number }> = {};
        (ratings as any[]).forEach((r) => {
          if (!agg[r.provider_identifier]) agg[r.provider_identifier] = { total: 0, count: 0 };
          agg[r.provider_identifier].total += r.rating;
          agg[r.provider_identifier].count += 1;
        });

        // Sort by average rating desc, then by count desc
        const sorted = Object.entries(agg)
          .map(([id, val]) => ({ id, avg: val.total / val.count, count: val.count }))
          .sort((a, b) => b.avg - a.avg || b.count - a.count)
          .slice(0, 3);

        if (sorted.length === 0) {
          setLoading(false);
          return;
        }

        // Look up provider names from directory and DB
        const dirMap = new Map(providerDirectory.map((p, i) => [`dir-${i}`, p]));

        const topMapped: TopProvider[] = sorted.map((item, idx) => {
          const dirProvider = dirMap.get(item.id);
          if (dirProvider) {
            return {
              name: dirProvider.name,
              specialty: mapServiceLabel(dirProvider.serviceType),
              location: `${dirProvider.city}, ${dirProvider.state}`,
              rating: Math.round(item.avg * 10) / 10,
              reviews: item.count,
              availability: "Available",
              isAvailableNow: true,
              image: providerImages[idx % providerImages.length],
            };
          }
          // Fallback for DB providers
          return {
            name: item.id.replace("db-", "").slice(0, 20),
            specialty: "Healthcare Provider",
            location: "Nigeria",
            rating: Math.round(item.avg * 10) / 10,
            reviews: item.count,
            availability: "Available",
            isAvailableNow: true,
            image: providerImages[idx % providerImages.length],
          };
        });

        setTopProviders(topMapped);
      } catch (err) {
        console.error("Error fetching top rated:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchTopRated();
  }, []);
  return (
    <section id="providers" className="py-20 md:py-28 bg-background">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center mb-12">
          <span className="inline-block px-4 py-1.5 bg-secondary/10 dark:bg-white rounded-full text-secondary dark:text-[#000ec3] text-sm font-medium mb-4">
            Real-Time Healthcare Marketplace
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Find and Connect to Care—Fast
          </h2>
          <p className="text-muted-foreground text-lg mb-4 max-w-3xl mx-auto">
            imisi Health helps you <strong className="text-foreground">find, connect, and access verified healthcare providers and facilities in under 10 minutes</strong>, even during medical emergencies.
          </p>
          <p className="text-muted-foreground text-lg max-w-3xl mx-auto mb-6">
            All providers and facilities on imisi Health are <strong className="text-foreground">verified, licensed, quality-checked and rated by real users like you</strong>, ensuring you receive reliable care when it matters most.
          </p>
          <Button variant="outline" onClick={() => navigate('/marketplace')}>
            View All Providers
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>

        {/* Providers Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {loading ? (
            <div className="col-span-full flex justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : (
            topProviders.map((provider) => (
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
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-foreground text-lg group-hover:text-primary transition-colors">
                          {provider.name}
                        </h3>
                        {provider.rating > 4.0 && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 text-[10px] font-semibold">
                            <Award className="w-3 h-3" />
                            Top Rated
                          </span>
                        )}
                      </div>
                      <p className="text-muted-foreground text-sm">
                        {provider.specialty}
                      </p>
                      <div className="mt-1">
                        <StarRating rating={provider.rating} reviewCount={provider.reviews} />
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
                      <span className={`font-medium ${provider.isAvailableNow ? 'text-green-600' : 'text-primary'}`}>
                        {provider.availability}
                      </span>
                    </div>
                  </div>

                  <Button variant="hero" className="w-full">
                    {provider.isAvailableNow ? "Connect Now" : "Schedule or Connect"}
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Facilities Section */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-foreground">Healthcare Facilities</h3>
            <Button variant="outline" size="sm" onClick={() => navigate('/marketplace')}>
              View All Facilities
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {facilities.map((facility) => (
              <div
                key={facility.name}
                className="flex items-center gap-4 p-5 bg-card rounded-xl border border-border/50 hover:border-primary/30 hover:shadow-soft transition-all duration-300 cursor-pointer group"
              >
                <div className="w-12 h-12 rounded-xl bg-primary/10 dark:bg-[#000ec3] flex items-center justify-center group-hover:bg-primary/20 dark:group-hover:bg-[#000ec3]/90 transition-colors">
                  <facility.icon className="w-6 h-6 text-primary dark:text-white" />
                </div>
                <div>
                  <h4 className="font-medium text-foreground">{facility.name}</h4>
                  <p className="text-sm text-muted-foreground">{facility.count} verified</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Products and Services Section */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-foreground">Products & Services</h3>
            <Button variant="outline" size="sm" onClick={() => navigate('/marketplace')}>
              View All Products and Services
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {productsAndServices.map((item) => (
              <div
                key={item.name}
                className="flex flex-col items-center gap-3 p-5 bg-card rounded-xl border border-border/50 hover:border-primary/30 hover:shadow-soft transition-all duration-300 cursor-pointer group text-center"
              >
                <div className="w-12 h-12 rounded-xl bg-secondary/10 dark:bg-[#000ec3] flex items-center justify-center group-hover:bg-secondary/20 dark:group-hover:bg-[#000ec3]/90 transition-colors">
                  <item.icon className="w-6 h-6 text-secondary dark:text-white" />
                </div>
                <div>
                  <h4 className="font-medium text-foreground text-sm">{item.name}</h4>
                  <p className="text-xs text-muted-foreground">{item.count}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Trust Badge */}
        <div className="flex flex-wrap items-center justify-center gap-4 md:gap-8 py-6 px-4 bg-muted/30 rounded-2xl border border-border/30">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <div className="w-2 h-2 rounded-full bg-green-500"></div>
            <span className="font-medium text-foreground">Verified Providers</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <div className="w-2 h-2 rounded-full bg-primary"></div>
            <span className="font-medium text-foreground">Emergency-Ready</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="w-4 h-4 text-primary" />
            <span className="font-medium text-foreground">Average connection time under 10 minutes</span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ProvidersSection;
