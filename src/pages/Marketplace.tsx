import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import DashboardFAB from "@/components/DashboardFAB";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Search,
  MapPin,
  Star,
  Clock,
  Filter,
  Navigation,
  Building2,
  FlaskConical,
  Pill,
  HeartHandshake,
  Stethoscope,
  Shield,
  Phone,
  ArrowRight,
  Loader2,
  LocateFixed,
  X,
  Verified,
  Zap,
  Grid3X3,
  List,
  MessageCircle,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

// Static fallback providers for display richness
const staticProviders = [
  {
    id: "h1", name: "Reddington Multispecialist Hospital", type: "hospital",
    specialty: "Multispecialist Hospital", location: "Victoria Island, Lagos", state: "Lagos",
    rating: 4.8, reviews: 412, availability: "24/7 Emergency", isAvailableNow: true,
    services: ["Emergency Care", "Surgery", "ICU", "Radiology", "Pharmacy"],
    verified: true, lat: 6.4281, lng: 3.4219, phone: "+234 1 270 1880",
  },
  {
    id: "h2", name: "Evercare Hospital Lekki", type: "hospital",
    specialty: "Tertiary Hospital", location: "Lekki Phase 1, Lagos", state: "Lagos",
    rating: 4.9, reviews: 587, availability: "24/7 Emergency", isAvailableNow: true,
    services: ["Cardiology", "Oncology", "Neurosurgery", "Paediatrics", "Maternity"],
    verified: true, lat: 6.4478, lng: 3.4723, phone: "+234 1 291 0100",
  },
  {
    id: "h3", name: "National Hospital Abuja", type: "hospital",
    specialty: "Federal Tertiary Hospital", location: "Central District, Abuja", state: "FCT",
    rating: 4.5, reviews: 892, availability: "24/7 Emergency", isAvailableNow: true,
    services: ["Emergency Care", "Orthopaedics", "Ophthalmology", "ENT", "Dialysis"],
    verified: true, lat: 9.0375, lng: 7.4891, phone: "+234 9 461 1111",
  },
  {
    id: "h4", name: "University College Hospital", type: "hospital",
    specialty: "Teaching Hospital", location: "Ibadan, Oyo State", state: "Oyo",
    rating: 4.4, reviews: 723, availability: "24/7 Emergency", isAvailableNow: true,
    services: ["General Medicine", "Surgery", "Psychiatry", "Paediatrics", "Radiology"],
    verified: true, lat: 7.4019, lng: 3.9035, phone: "+234 2 241 1768",
  },
  {
    id: "h5", name: "Lagos University Teaching Hospital", type: "hospital",
    specialty: "Teaching Hospital", location: "Idi-Araba, Surulere, Lagos", state: "Lagos",
    rating: 4.3, reviews: 1024, availability: "24/7 Emergency", isAvailableNow: true,
    services: ["Emergency", "Oncology", "Cardiology", "Nephrology", "Obstetrics"],
    verified: true, lat: 6.5095, lng: 3.3547, phone: "+234 1 580 3752",
  },
  {
    id: "d1", name: "Dr. Adaeze Okoro", type: "doctor",
    specialty: "General Physician", location: "Ikeja, Lagos", state: "Lagos",
    rating: 4.9, reviews: 234, availability: "Available Now", isAvailableNow: true,
    services: ["Consultation", "Health Screening", "Chronic Disease Management"],
    verified: true, lat: 6.6018, lng: 3.3515, phone: "+234 803 123 4567",
  },
  {
    id: "d2", name: "Dr. Chukwuemeka Eze", type: "doctor",
    specialty: "Cardiologist", location: "Wuse 2, Abuja", state: "FCT",
    rating: 4.8, reviews: 189, availability: "Next: Tomorrow 9AM", isAvailableNow: false,
    services: ["ECG", "Echocardiography", "Cardiac Consultation", "Stress Test"],
    verified: true, lat: 9.0765, lng: 7.4891, phone: "+234 806 234 5678",
  },
  {
    id: "d3", name: "Dr. Folake Adeyemi", type: "doctor",
    specialty: "Dermatologist", location: "Lekki, Lagos", state: "Lagos",
    rating: 4.9, reviews: 312, availability: "Available Now", isAvailableNow: true,
    services: ["Skin Consultation", "Acne Treatment", "Cosmetic Dermatology"],
    verified: true, lat: 6.4478, lng: 3.4723, phone: "+234 809 345 6789",
  },
  {
    id: "l1", name: "Synlab Nigeria", type: "lab",
    specialty: "Full-Service Diagnostic Lab", location: "Yaba, Lagos", state: "Lagos",
    rating: 4.7, reviews: 523, availability: "Open Now", isAvailableNow: true,
    services: ["Blood Tests", "Urinalysis", "PCR Testing", "Hormonal Assays"],
    verified: true, lat: 6.5095, lng: 3.3795, phone: "+234 1 700 7890",
  },
  {
    id: "p1", name: "HealthPlus Pharmacy", type: "pharmacy",
    specialty: "Retail & Clinical Pharmacy", location: "Ikeja City Mall, Lagos", state: "Lagos",
    rating: 4.6, reviews: 678, availability: "Open Now", isAvailableNow: true,
    services: ["Prescription Drugs", "OTC Medicines", "Health Supplements", "Vaccinations"],
    verified: true, lat: 6.6187, lng: 3.3427, phone: "+234 1 700 0000",
  },
  {
    id: "c1", name: "CareConnect Nigeria", type: "caregiver",
    specialty: "Home Care Services", location: "Ikeja, Lagos", state: "Lagos",
    rating: 4.7, reviews: 198, availability: "Available Now", isAvailableNow: true,
    services: ["Elderly Care", "Post-Surgery Care", "Physiotherapy", "Nursing"],
    verified: true, lat: 6.6018, lng: 3.3515, phone: "+234 812 345 6789",
  },
  {
    id: "ch1", name: "Ojuelegba Chemist", type: "chemist",
    specialty: "Patent Medicine Store", location: "Ojuelegba, Lagos", state: "Lagos",
    rating: 4.2, reviews: 234, availability: "Open Now", isAvailableNow: true,
    services: ["OTC Medicines", "First Aid", "Basic Health Supplies"],
    verified: true, lat: 6.5095, lng: 3.3622, phone: "+234 803 111 2222",
  },
];

function getDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const typeIcons: Record<string, typeof Building2> = {
  hospital: Building2, doctor: Stethoscope, lab: FlaskConical,
  pharmacy: Pill, caregiver: HeartHandshake, chemist: Pill, others: Shield,
};

const typeColors: Record<string, string> = {
  hospital: "bg-primary text-primary-foreground",
  doctor: "bg-emerald-600 text-white",
  lab: "bg-amber-600 text-white",
  pharmacy: "bg-rose-600 text-white",
  caregiver: "bg-violet-600 text-white",
  chemist: "bg-teal-600 text-white",
  others: "bg-muted text-foreground",
};

interface ProviderDisplay {
  id: string;
  name: string;
  type: string;
  specialty: string;
  location: string;
  state: string;
  rating: number;
  reviews: number;
  availability: string;
  isAvailableNow: boolean;
  services: string[];
  verified: boolean;
  lat: number;
  lng: number;
  phone: string;
  isFromDb?: boolean;
}

const Marketplace = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState("all");
  const [selectedState, setSelectedState] = useState("all");
  const [sortBy, setSortBy] = useState("relevance");
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [dbProviders, setDbProviders] = useState<ProviderDisplay[]>([]);
  const [loadingDb, setLoadingDb] = useState(true);

  // Fetch verified providers from database
  useEffect(() => {
    const fetchProviders = async () => {
      try {
        const { data, error } = await supabase
          .from("providers")
          .select("id, full_name, provider_type, address, phone_number, latitude, longitude, verification_status")
          .eq("verification_status", "approved");

        if (error) throw error;

        if (data && data.length > 0) {
          const mapped: ProviderDisplay[] = data.map((p) => {
            const typeLabel = p.provider_type.charAt(0).toUpperCase() + p.provider_type.slice(1);
            return {
              id: `db-${p.id}`,
              name: p.full_name,
              type: p.provider_type,
              specialty: `Verified ${typeLabel}`,
              location: p.address,
              state: extractState(p.address),
              rating: 4.5,
              reviews: 0,
              availability: "Available",
              isAvailableNow: true,
              services: getDefaultServices(p.provider_type),
              verified: true,
              lat: Number(p.latitude) || 6.5244,
              lng: Number(p.longitude) || 3.3792,
              phone: p.phone_number,
              isFromDb: true,
            };
          });
          setDbProviders(mapped);
        }
      } catch (err) {
        console.error("Error fetching providers:", err);
      } finally {
        setLoadingDb(false);
      }
    };
    fetchProviders();
  }, []);

  const allProviders: ProviderDisplay[] = useMemo(() => {
    // Merge DB providers (priority) with static fallback, dedup by name
    const dbNames = new Set(dbProviders.map((p) => p.name.toLowerCase()));
    const filtered: ProviderDisplay[] = staticProviders.map(p => ({ ...p, isFromDb: false })).filter((p) => !dbNames.has(p.name.toLowerCase()));
    return [...dbProviders, ...filtered];
  }, [dbProviders]);

  const requestLocation = () => {
    setLocating(true);
    setLocationError("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
        setSortBy("distance");
      },
      () => {
        setLocationError("Unable to get your location. Please enable location services.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          setSortBy("distance");
        },
        () => {}
      );
    }
  }, []);

  const categories = useMemo(() => [
    { type: "all", label: "All Providers", icon: Grid3X3, count: allProviders.length },
    { type: "hospital", label: "Hospitals", icon: Building2, count: allProviders.filter(p => p.type === "hospital").length },
    { type: "doctor", label: "Doctors", icon: Stethoscope, count: allProviders.filter(p => p.type === "doctor").length },
    { type: "lab", label: "Diagnostic Labs", icon: FlaskConical, count: allProviders.filter(p => p.type === "lab").length },
    { type: "pharmacy", label: "Pharmacies", icon: Pill, count: allProviders.filter(p => p.type === "pharmacy").length },
    { type: "caregiver", label: "Caregivers", icon: HeartHandshake, count: allProviders.filter(p => p.type === "caregiver").length },
    { type: "chemist", label: "Chemists", icon: Pill, count: allProviders.filter(p => p.type === "chemist").length },
  ], [allProviders]);

  const states = useMemo(() => [...new Set(allProviders.map((p) => p.state))].sort(), [allProviders]);

  const filteredProviders = useMemo(() => {
    let results = allProviders;
    if (selectedType !== "all") results = results.filter((p) => p.type === selectedType);
    if (selectedState !== "all") results = results.filter((p) => p.state === selectedState);
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      results = results.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.specialty.toLowerCase().includes(q) ||
          p.location.toLowerCase().includes(q) ||
          p.services.some((s) => s.toLowerCase().includes(q))
      );
    }
    if (sortBy === "distance" && userLocation) {
      results = [...results].sort(
        (a, b) =>
          getDistanceKm(userLocation.lat, userLocation.lng, a.lat, a.lng) -
          getDistanceKm(userLocation.lat, userLocation.lng, b.lat, b.lng)
      );
    } else if (sortBy === "rating") {
      results = [...results].sort((a, b) => b.rating - a.rating);
    } else if (sortBy === "reviews") {
      results = [...results].sort((a, b) => b.reviews - a.reviews);
    }
    return results;
  }, [searchQuery, selectedType, selectedState, sortBy, userLocation, allProviders]);

  const handleConnectNow = (provider: ProviderDisplay) => {
    const params = new URLSearchParams({
      provider_name: provider.name,
      provider_type: provider.type,
      provider_location: provider.location,
    });
    navigate(`/?connect=${encodeURIComponent(provider.name)}&${params.toString()}#ai-assistant`);
    toast({
      title: "Connecting you to " + provider.name,
      description: "The health assistant will help you book an appointment.",
    });
  };

  const ProviderIcon = (type: string) => typeIcons[type] || Shield;

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="pt-20 md:pt-24">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-br from-primary/5 via-background to-primary/3 border-b border-border/30">
          <div className="absolute inset-0 opacity-5">
            <div className="absolute top-10 right-10 w-64 h-64 rounded-full bg-primary/20 blur-3xl" />
            <div className="absolute bottom-10 left-10 w-48 h-48 rounded-full bg-accent/20 blur-3xl" />
          </div>
          <div className="container mx-auto px-4 py-10 md:py-16 relative z-10">
            <div className="max-w-3xl mx-auto text-center mb-8">
              <Badge className="mb-4 bg-primary/10 text-primary border-primary/20 hover:bg-primary/20">
                <Zap className="w-3 h-3 mr-1" />
                AI-Powered Healthcare Marketplace
              </Badge>
              <h1 className="text-3xl md:text-5xl font-bold text-foreground mb-4 leading-tight">
                Find Verified Care Near You
              </h1>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                Discover <strong className="text-foreground">verified hospitals, doctors, labs, pharmacies and caregivers</strong> closest to you. Connect and access care in under 10 minutes—even during emergencies.
              </p>
              {loadingDb && (
                <p className="text-xs text-muted-foreground mt-2 flex items-center justify-center gap-1">
                  <Loader2 className="w-3 h-3 animate-spin" /> Loading verified providers...
                </p>
              )}
            </div>

            {/* Search Bar */}
            <div className="max-w-3xl mx-auto">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input
                    placeholder="Search by provider name, specialty, or service..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-12 h-12 rounded-xl border-border/50 bg-card shadow-sm text-base"
                  />
                  {searchQuery && (
                    <button onClick={() => setSearchQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <Button
                  variant={userLocation ? "default" : "outline"}
                  className="h-12 rounded-xl gap-2 px-5 shrink-0"
                  onClick={requestLocation}
                  disabled={locating}
                >
                  {locating ? <Loader2 className="w-4 h-4 animate-spin" /> : userLocation ? <LocateFixed className="w-4 h-4" /> : <Navigation className="w-4 h-4" />}
                  {userLocation ? "Location On" : "Use My Location"}
                </Button>
              </div>
              {locationError && <p className="text-sm text-destructive mt-2 text-center">{locationError}</p>}
              {userLocation && <p className="text-xs text-muted-foreground mt-2 text-center">📍 Showing providers sorted by distance from your location</p>}
            </div>
          </div>
        </section>

        {/* Categories Strip */}
        <section className="border-b border-border/30 bg-card/50 sticky top-16 md:top-20 z-30 backdrop-blur-md">
          <div className="container mx-auto px-4">
            <div className="flex gap-1 overflow-x-auto py-3 scrollbar-hide">
              {categories.map((cat) => {
                const Icon = cat.icon;
                const isActive = selectedType === cat.type;
                return (
                  <button
                    key={cat.type}
                    onClick={() => setSelectedType(cat.type)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                      isActive ? "bg-primary text-primary-foreground shadow-sm" : "bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {cat.label}
                    <span className={`text-xs ${isActive ? "text-primary-foreground/80" : "text-muted-foreground"}`}>({cat.count})</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Filters & Results */}
        <section className="py-6 md:py-8">
          <div className="container mx-auto px-4">
            <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between mb-6">
              <div className="flex items-center gap-3 flex-wrap">
                <Select value={selectedState} onValueChange={setSelectedState}>
                  <SelectTrigger className="w-44 rounded-lg">
                    <MapPin className="w-4 h-4 mr-2 text-muted-foreground" />
                    <SelectValue placeholder="All States" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All States</SelectItem>
                    {states.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-44 rounded-lg">
                    <Filter className="w-4 h-4 mr-2 text-muted-foreground" />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="relevance">Relevance</SelectItem>
                    <SelectItem value="distance" disabled={!userLocation}>Nearest First</SelectItem>
                    <SelectItem value="rating">Highest Rated</SelectItem>
                    <SelectItem value="reviews">Most Reviewed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">
                  {filteredProviders.length} provider{filteredProviders.length !== 1 ? "s" : ""} found
                </span>
                <div className="hidden sm:flex border border-border rounded-lg overflow-hidden">
                  <button onClick={() => setViewMode("grid")} className={`p-2 ${viewMode === "grid" ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:bg-muted"}`}>
                    <Grid3X3 className="w-4 h-4" />
                  </button>
                  <button onClick={() => setViewMode("list")} className={`p-2 ${viewMode === "list" ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:bg-muted"}`}>
                    <List className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {filteredProviders.length === 0 ? (
              <div className="text-center py-20">
                <Search className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">No providers found</h3>
                <p className="text-muted-foreground mb-4">Try adjusting your search or filters</p>
                <Button variant="outline" onClick={() => { setSearchQuery(""); setSelectedType("all"); setSelectedState("all"); }}>
                  Clear All Filters
                </Button>
              </div>
            ) : (
              <div className={viewMode === "grid" ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4" : "flex flex-col gap-3"}>
                {filteredProviders.map((provider) => {
                  const Icon = ProviderIcon(provider.type);
                  const dist = userLocation ? getDistanceKm(userLocation.lat, userLocation.lng, provider.lat, provider.lng) : null;

                  if (viewMode === "list") {
                    return (
                      <div key={provider.id} className="group bg-card rounded-xl border border-border/50 hover:border-primary/30 hover:shadow-md transition-all p-4 flex flex-col sm:flex-row gap-4">
                        <div className="flex items-start gap-4 flex-1">
                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${typeColors[provider.type]}`}>
                            <Icon className="w-6 h-6" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="font-semibold text-foreground truncate group-hover:text-primary transition-colors">{provider.name}</h3>
                              {provider.verified && <Verified className="w-4 h-4 text-primary shrink-0" />}
                              {provider.isFromDb && <Badge variant="secondary" className="text-[10px] px-1.5 py-0 bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border-0">Live</Badge>}
                            </div>
                            <p className="text-sm text-muted-foreground mb-1">{provider.specialty}</p>
                            <div className="flex items-center gap-4 text-sm">
                              <span className="flex items-center gap-1 text-muted-foreground">
                                <MapPin className="w-3 h-3" /> {provider.location}
                                {dist !== null && <span className="text-primary font-medium ml-1">({dist.toFixed(1)} km)</span>}
                              </span>
                              <span className="flex items-center gap-1">
                                <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                                <span className="font-medium text-foreground">{provider.rating}</span>
                                <span className="text-muted-foreground">({provider.reviews})</span>
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 sm:flex-col sm:items-end sm:justify-center">
                          <span className={`text-xs font-medium px-2 py-1 rounded-full ${provider.isAvailableNow ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" : "bg-muted text-muted-foreground"}`}>
                            {provider.availability}
                          </span>
                          <Button size="sm" variant="hero" className="rounded-lg" onClick={() => handleConnectNow(provider)}>
                            <MessageCircle className="w-3 h-3 mr-1" />
                            Connect
                            <ArrowRight className="w-3 h-3 ml-1" />
                          </Button>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={provider.id} className="group bg-card rounded-2xl border border-border/50 hover:border-primary/30 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden flex flex-col">
                      <div className="p-4 pb-0">
                        <div className="flex items-start gap-3 mb-3">
                          <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${typeColors[provider.type]}`}>
                            <Icon className="w-5 h-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 mb-0.5">
                              <h3 className="font-semibold text-foreground text-sm truncate group-hover:text-primary transition-colors">{provider.name}</h3>
                              {provider.verified && <Verified className="w-3.5 h-3.5 text-primary shrink-0" />}
                            </div>
                            <div className="flex items-center gap-1.5">
                              <p className="text-xs text-muted-foreground">{provider.specialty}</p>
                              {provider.isFromDb && <Badge variant="secondary" className="text-[9px] px-1 py-0 bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border-0">Live</Badge>}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 mb-2">
                          <Star className="w-3.5 h-3.5 text-yellow-500 fill-yellow-500" />
                          <span className="text-sm font-semibold text-foreground">{provider.rating}</span>
                          <span className="text-xs text-muted-foreground">({provider.reviews} reviews)</span>
                        </div>

                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-2">
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span className="truncate">{provider.location}</span>
                          {dist !== null && (
                            <Badge variant="secondary" className="text-[10px] px-1.5 py-0 shrink-0 bg-primary/10 text-primary border-0">
                              {dist.toFixed(1)} km
                            </Badge>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 text-xs mb-3">
                          <Clock className="w-3 h-3 text-primary" />
                          <span className={`font-medium ${provider.isAvailableNow ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>
                            {provider.availability}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-1 mb-3">
                          {provider.services.slice(0, 3).map((s) => (
                            <span key={s} className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{s}</span>
                          ))}
                          {provider.services.length > 3 && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground">+{provider.services.length - 3} more</span>
                          )}
                        </div>
                      </div>

                      <div className="mt-auto p-4 pt-0">
                        <div className="flex gap-2">
                          <Button variant="hero" size="sm" className="flex-1 rounded-lg text-xs" onClick={() => handleConnectNow(provider)}>
                            <MessageCircle className="w-3 h-3 mr-1" />
                            Connect Now
                          </Button>
                          <Button variant="outline" size="sm" className="rounded-lg text-xs" onClick={() => window.open(`tel:${provider.phone}`)}>
                            <Phone className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* CTA Banner */}
        <section className="py-12 bg-primary/5 border-t border-border/30">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-3">
              Not sure which provider you need?
            </h2>
            <p className="text-muted-foreground mb-6 max-w-xl mx-auto">
              Chat with <strong className="text-foreground">imisi</strong>, your personal health assistant. Describe your symptoms and get matched with the right provider instantly.
            </p>
            <Button variant="hero" size="lg" onClick={() => navigate("/#ai-assistant")} className="rounded-xl">
              <Stethoscope className="w-5 h-5 mr-2" />
              Talk to imisi Health Assistant
            </Button>
          </div>
        </section>
      </main>
      <Footer />
      <DashboardFAB />
    </div>
  );
};

// Helper to extract state from address string
function extractState(address: string): string {
  const stateMap: Record<string, string> = {
    lagos: "Lagos", abuja: "FCT", oyo: "Oyo", ibadan: "Oyo",
    kano: "Kano", rivers: "Rivers", "port harcourt": "Rivers",
    edo: "Edo", benin: "Edo", anambra: "Anambra", nnewi: "Anambra",
    benue: "Benue", makurdi: "Benue",
  };
  const lower = address.toLowerCase();
  for (const [key, val] of Object.entries(stateMap)) {
    if (lower.includes(key)) return val;
  }
  return "Nigeria";
}

function getDefaultServices(type: string): string[] {
  const map: Record<string, string[]> = {
    doctor: ["Consultation", "Diagnosis", "Treatment"],
    hospital: ["Emergency Care", "Inpatient", "Surgery", "Diagnostics"],
    lab: ["Blood Tests", "Urinalysis", "PCR Testing"],
    pharmacy: ["Prescription Drugs", "OTC Medicines", "Delivery"],
    caregiver: ["Elderly Care", "Post-Surgery Care", "Nursing"],
    chemist: ["OTC Medicines", "First Aid", "Basic Health Supplies"],
    others: ["General Healthcare Services"],
  };
  return map[type] || map.others;
}

export default Marketplace;
