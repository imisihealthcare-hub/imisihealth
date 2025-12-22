import { Button } from "@/components/ui/button";
import { Star, MapPin, Clock, ArrowRight, Building2, FlaskConical, Pill, HeartHandshake, Wind, Ambulance, Droplets, Package, Shield } from "lucide-react";

// Nigerian-style avatar SVG components matching the uploaded style
const DoctorAvatar1 = () => (
  <svg viewBox="0 0 100 100" className="w-16 h-16">
    {/* Background circle */}
    <circle cx="50" cy="50" r="48" fill="hsl(var(--primary)/0.15)" />
    
    {/* Hair */}
    <path d="M30 40 C30 22 70 22 70 40 C70 35 30 35 30 40" fill="#1a1a1a" />
    
    {/* Face - warm brown Nigerian skin tone */}
    <ellipse cx="50" cy="45" rx="22" ry="24" fill="#8B5A2B" />
    
    {/* Ears */}
    <ellipse cx="28" cy="45" rx="4" ry="6" fill="#8B5A2B" />
    <ellipse cx="72" cy="45" rx="4" ry="6" fill="#8B5A2B" />
    
    {/* Eyes */}
    <ellipse cx="40" cy="42" rx="4" ry="3" fill="white" />
    <ellipse cx="60" cy="42" rx="4" ry="3" fill="white" />
    <circle cx="41" cy="42" r="2" fill="#2D1810" />
    <circle cx="61" cy="42" r="2" fill="#2D1810" />
    
    {/* Eyebrows */}
    <path d="M35 36 Q40 34 45 36" stroke="#1a1a1a" strokeWidth="1.5" fill="none" />
    <path d="M55 36 Q60 34 65 36" stroke="#1a1a1a" strokeWidth="1.5" fill="none" />
    
    {/* Nose */}
    <path d="M50 45 L48 52 Q50 54 52 52 L50 45" fill="#6B4423" />
    
    {/* Smile */}
    <path d="M40 58 Q50 65 60 58" stroke="#5D3A1A" strokeWidth="2" fill="none" strokeLinecap="round" />
    
    {/* Doctor coat collar */}
    <path d="M28 75 L35 68 L50 72 L65 68 L72 75 L72 100 L28 100 Z" fill="white" />
    
    {/* Stethoscope */}
    <path d="M42 72 Q50 80 58 72" stroke="hsl(var(--primary))" strokeWidth="3" fill="none" />
    <circle cx="50" cy="82" r="4" fill="hsl(var(--primary))" />
    
    {/* Neck */}
    <rect x="42" y="66" width="16" height="8" fill="#8B5A2B" />
  </svg>
);

const DoctorAvatar2 = () => (
  <svg viewBox="0 0 100 100" className="w-16 h-16">
    {/* Background circle */}
    <circle cx="50" cy="50" r="48" fill="hsl(var(--secondary)/0.15)" />
    
    {/* Hair - short curly style */}
    <path d="M28 42 C28 18 72 18 72 42 C72 30 28 30 28 42" fill="#1a1a1a" />
    <circle cx="32" cy="35" r="4" fill="#1a1a1a" />
    <circle cx="42" cy="30" r="5" fill="#1a1a1a" />
    <circle cx="55" cy="28" r="5" fill="#1a1a1a" />
    <circle cx="65" cy="32" r="4" fill="#1a1a1a" />
    <circle cx="70" cy="38" r="3" fill="#1a1a1a" />
    
    {/* Face - darker Nigerian skin tone */}
    <ellipse cx="50" cy="48" rx="22" ry="22" fill="#6B4423" />
    
    {/* Ears */}
    <ellipse cx="28" cy="48" rx="4" ry="6" fill="#6B4423" />
    <ellipse cx="72" cy="48" rx="4" ry="6" fill="#6B4423" />
    
    {/* Eyes */}
    <ellipse cx="40" cy="45" rx="4" ry="3" fill="white" />
    <ellipse cx="60" cy="45" rx="4" ry="3" fill="white" />
    <circle cx="41" cy="45" r="2" fill="#2D1810" />
    <circle cx="61" cy="45" r="2" fill="#2D1810" />
    
    {/* Eyebrows */}
    <path d="M34 39 Q40 37 46 39" stroke="#1a1a1a" strokeWidth="2" fill="none" />
    <path d="M54 39 Q60 37 66 39" stroke="#1a1a1a" strokeWidth="2" fill="none" />
    
    {/* Nose */}
    <path d="M50 48 L47 55 Q50 57 53 55 L50 48" fill="#4A2C17" />
    
    {/* Warm smile */}
    <path d="M42 60 Q50 68 58 60" stroke="#3D2011" strokeWidth="2" fill="none" strokeLinecap="round" />
    
    {/* Doctor coat */}
    <path d="M25 78 L38 70 L50 75 L62 70 L75 78 L75 100 L25 100 Z" fill="white" />
    
    {/* Stethoscope */}
    <path d="M40 75 Q50 82 60 75" stroke="hsl(var(--secondary))" strokeWidth="3" fill="none" />
    <circle cx="50" cy="85" r="4" fill="hsl(var(--secondary))" />
    
    {/* Neck */}
    <rect x="42" y="68" width="16" height="8" fill="#6B4423" />
  </svg>
);

const DoctorAvatar3 = () => (
  <svg viewBox="0 0 100 100" className="w-16 h-16">
    {/* Background circle */}
    <circle cx="50" cy="50" r="48" fill="hsl(var(--accent)/0.15)" />
    
    {/* Hijab/Head covering */}
    <path d="M20 50 C20 25 80 25 80 50 L80 70 C80 85 70 95 50 95 C30 95 20 85 20 70 Z" fill="hsl(var(--primary))" />
    <path d="M25 55 C25 35 75 35 75 55" fill="hsl(var(--primary))" />
    
    {/* Face - Nigerian skin tone */}
    <ellipse cx="50" cy="52" rx="20" ry="20" fill="#A0522D" />
    
    {/* Eyes */}
    <ellipse cx="42" cy="48" rx="4" ry="3" fill="white" />
    <ellipse cx="58" cy="48" rx="4" ry="3" fill="white" />
    <circle cx="43" cy="48" r="2" fill="#2D1810" />
    <circle cx="59" cy="48" r="2" fill="#2D1810" />
    
    {/* Eyebrows */}
    <path d="M36 42 Q42 40 48 43" stroke="#2D1810" strokeWidth="1.5" fill="none" />
    <path d="M52 43 Q58 40 64 42" stroke="#2D1810" strokeWidth="1.5" fill="none" />
    
    {/* Nose */}
    <path d="M50 50 L48 56 Q50 58 52 56 L50 50" fill="#8B4513" />
    
    {/* Gentle smile */}
    <path d="M43 62 Q50 68 57 62" stroke="#6B4423" strokeWidth="2" fill="none" strokeLinecap="round" />
    
    {/* Doctor coat showing at bottom */}
    <path d="M30 85 L40 80 L50 82 L60 80 L70 85 L70 100 L30 100 Z" fill="white" />
    
    {/* Stethoscope visible */}
    <circle cx="50" cy="92" r="4" fill="hsl(var(--primary))" />
    <path d="M46 88 L50 92 L54 88" stroke="hsl(var(--primary))" strokeWidth="2" fill="none" />
  </svg>
);

const providers = [
  {
    name: "Dr. Adaeze Okoro",
    specialty: "General Physician",
    location: "Lagos, Nigeria",
    rating: 4.9,
    reviews: 234,
    availability: "Available Now",
    isAvailableNow: true,
    Avatar: DoctorAvatar1,
  },
  {
    name: "Dr. Chukwuemeka Eze",
    specialty: "Cardiologist",
    location: "Abuja, Nigeria",
    rating: 4.8,
    reviews: 189,
    availability: "Next Available: Tomorrow",
    isAvailableNow: false,
    Avatar: DoctorAvatar2,
  },
  {
    name: "Dr. Folake Adeyemi",
    specialty: "Dermatologist",
    location: "Port Harcourt, Nigeria",
    rating: 4.9,
    reviews: 312,
    availability: "Available Now",
    isAvailableNow: true,
    Avatar: DoctorAvatar3,
  },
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
    <section id="providers" className="py-20 md:py-28 bg-background">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center mb-12">
          <span className="inline-block px-4 py-1.5 bg-secondary/10 rounded-full text-secondary text-sm font-medium mb-4">
            Real-Time Healthcare Marketplace
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Find and Connect to Care—Fast
          </h2>
          <p className="text-muted-foreground text-lg mb-4 max-w-3xl mx-auto">
            Imisi helps you <strong className="text-foreground">find, connect, and access verified healthcare providers and facilities in under 10 minutes</strong>, even during medical emergencies.
          </p>
          <p className="text-muted-foreground text-lg max-w-3xl mx-auto mb-6">
            All providers and facilities on Imisi Health are <strong className="text-foreground">verified, licensed, quality-checked and rated by real users like you</strong>, ensuring you receive reliable care when it matters most.
          </p>
          <Button variant="outline">
            View All Providers
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>

        {/* Providers Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {providers.map((provider) => (
            <div
              key={provider.name}
              className="group bg-card rounded-2xl border border-border/50 shadow-soft hover:shadow-card transition-all duration-300 overflow-hidden"
            >
              <div className="p-6">
                <div className="flex items-start gap-4 mb-4">
                  <div className="shadow-soft rounded-xl overflow-hidden bg-background">
                    <provider.Avatar />
                  </div>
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
          ))}
        </div>

        {/* Facilities Section */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-foreground">Healthcare Facilities</h3>
            <Button variant="outline" size="sm">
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

        {/* Products and Services Section */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-foreground">Products & Services</h3>
            <Button variant="outline" size="sm">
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
                <div className="w-12 h-12 rounded-xl bg-secondary/10 flex items-center justify-center group-hover:bg-secondary/20 transition-colors">
                  <item.icon className="w-6 h-6 text-secondary" />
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
