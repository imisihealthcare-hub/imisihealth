import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import DashboardFAB from "@/components/DashboardFAB";
import SEO from "@/components/SEO";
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
  ShieldCheck,
  Stethoscope,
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
  Map,
  Award,
} from "lucide-react";
import { getProviderIcon, typeColors } from "@/lib/providerIcons";
import { lazy, Suspense } from "react";

const ProviderMap = lazy(() => import("@/components/marketplace/ProviderMap"));
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { providerDirectory, mapServiceType, mapServiceLabel, getServicesList } from "@/data/providerDirectory";
import { useProviderRatings } from "@/hooks/useProviderRatings";
import StarRating from "@/components/marketplace/StarRating";
import RateProviderDialog from "@/components/marketplace/RateProviderDialog";
import DotHmoPlans from "@/components/marketplace/DotHmoPlans";
import { hmoProviders } from "@/data/hmoProviders";
import dotHmoLogo from "@/assets/dot-hmo-logo.webp";

// Convert PDF directory providers to display format
const directoryProviders: ProviderDisplay[] = providerDirectory.map((p, i) => ({
  id: `dir-${i}`,
  name: p.name,
  type: mapServiceType(p.serviceType),
  specialty: mapServiceLabel(p.serviceType),
  location: `${p.address}, ${p.city}, ${p.state}`,
  state: p.state === "ABUJA" ? "FCT" : p.state.charAt(0) + p.state.slice(1).toLowerCase(),
  rating: 0,
  reviews: 0,
  availability: "Available",
  isAvailableNow: true,
  services: getServicesList(p.serviceType),
  verified: true,
  lat: 9.0820,
  lng: 7.4914,
  phone: "",
  isFromDb: false,
  tier: p.tier,
}));

// HMO providers (Health Maintenance Organizations)
const hmoDisplayProviders: ProviderDisplay[] = hmoProviders.map((h, i) => ({
  id: `hmo-${i}-${h.name.replace(/\s+/g, "-").toLowerCase()}`,
  name: h.name,
  type: "hmo",
  specialty: h.isIntegrated ? "Integrated Health Insurance (HMO)" : "Health Insurance (HMO)",
  location: h.address,
  state: h.state,
  rating: 0,
  reviews: 0,
  availability: h.isIntegrated ? "Enroll Now" : "Contact for plans",
  isAvailableNow: true,
  services: h.services,
  verified: true,
  lat: 9.0820,
  lng: 7.4914,
  phone: h.phone || "",
  isFromDb: !!h.isIntegrated,
  logoUrl: h.name === "DOT HMO" ? dotHmoLogo : undefined,
}));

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

function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  if (km < 10) return `${km.toFixed(1)} km`;
  return `${Math.round(km)} km`;
}

function estimateCabTime(km: number): string {
  // Average cab speed in Nigerian urban areas: ~25 km/h (accounting for traffic)
  const avgSpeedKmH = 25;
  const minutes = Math.round((km / avgSpeedKmH) * 60);
  if (minutes < 1) return "< 1 min";
  if (minutes < 60) return `~${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainMins = minutes % 60;
  return remainMins > 0 ? `~${hours}h ${remainMins}m` : `~${hours}h`;
}

async function getLocationByIP(): Promise<{ lat: number; lng: number } | null> {
  try {
    const res = await fetch("https://ipapi.co/json/", { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const data = await res.json();
    if (data.latitude && data.longitude) {
      return { lat: data.latitude, lng: data.longitude };
    }
    return null;
  } catch {
    return null;
  }
}

// typeIcons and typeColors imported from @/lib/providerIcons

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
  dbServices?: { service_name: string; price: number; currency: string; duration_minutes: number }[];
  logoUrl?: string;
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
  const [viewMode, setViewMode] = useState<"grid" | "list" | "map">("grid");
  const [dbProviders, setDbProviders] = useState<ProviderDisplay[]>([]);
  const [loadingDb, setLoadingDb] = useState(true);
  const { getRating, refetch: refetchRatings } = useProviderRatings();
  const [rateProvider, setRateProvider] = useState<ProviderDisplay | null>(null);
  const [visibleCount, setVisibleCount] = useState(20);

  // Fetch verified providers from database
  useEffect(() => {
    const fetchProviders = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const selectCols = session
          ? "id, full_name, provider_type, address, phone_number, latitude, longitude, verification_status, available_hours"
          : "id, full_name, provider_type, latitude, longitude, verification_status, available_hours";
        const { data: rawData, error } = await supabase
          .from("providers")
          .select(selectCols)
          .eq("verification_status", "approved");
        const data = rawData as any[] | null;

        if (error) throw error;

        // Fetch all active services for display
        const { data: allServices } = await supabase
          .from("provider_services")
          .select("provider_id, service_name, price, currency, duration_minutes")
          .eq("is_active", true);

        type ServiceRow = { provider_id: string; service_name: string; price: number | null; currency: string; duration_minutes: number | null };
        const servicesByProvider: Record<string, ServiceRow[]> = {};
        allServices?.forEach((s) => {
          if (!servicesByProvider[s.provider_id]) servicesByProvider[s.provider_id] = [];
          servicesByProvider[s.provider_id].push(s);
        });

        if (data && data.length > 0) {
          const mapped: ProviderDisplay[] = data.map((p) => {
            const typeLabel = p.provider_type.charAt(0).toUpperCase() + p.provider_type.slice(1);
            const providerServices = servicesByProvider[p.id] || [];
            const hours = p.available_hours as Record<string, any> | null;
            const now = new Date();
            const dayName = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"][now.getDay()];
            let isAvailable = true;
            let availText = "Available";
            if (hours && hours[dayName]) {
              if (hours[dayName].enabled === false) {
                isAvailable = false;
                availText = "Closed Today";
              } else {
                const currentTime = `${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}`;
                if (currentTime < hours[dayName].start || currentTime > hours[dayName].end) {
                  isAvailable = false;
                  availText = `Open ${hours[dayName].start} - ${hours[dayName].end}`;
                } else {
                  availText = `Open until ${hours[dayName].end}`;
                }
              }
            }

            return {
              id: `db-${p.id}`,
              name: p.full_name,
              type: p.provider_type,
              specialty: `Verified ${typeLabel}`,
              location: p.address ?? "Sign in to view",
              state: extractState(p.address ?? ""),
              rating: 0,
              reviews: 0,
              availability: availText,
              isAvailableNow: isAvailable,
              services: providerServices.length > 0
                ? providerServices.map((s) => s.service_name)
                : getDefaultServices(p.provider_type),
              verified: true,
              lat: Number(p.latitude) || 6.5244,
              lng: Number(p.longitude) || 3.3792,
              phone: p.phone_number ?? "",
              isFromDb: true,
              dbServices: providerServices.length > 0 ? providerServices : undefined,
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
    // Merge DB providers (priority) with directory providers, dedup by name
    const dbNames = new Set(dbProviders.map((p) => p.name.toLowerCase()));
    const filtered = directoryProviders.filter((p) => !dbNames.has(p.name.toLowerCase()));
    return [...dbProviders, ...filtered, ...hmoDisplayProviders];
  }, [dbProviders]);

  const requestLocation = async () => {
    setLocating(true);
    setLocationError("");
    
    // Try browser geolocation first
    const tryBrowserGeo = (): Promise<{ lat: number; lng: number } | null> =>
      new Promise((resolve) => {
        if (!("geolocation" in navigator)) {
          resolve(null);
          return;
        }
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
          () => resolve(null),
          { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
        );
      });

    let loc = await tryBrowserGeo();
    
    // Fallback to IP-based geolocation
    if (!loc) {
      loc = await getLocationByIP();
    }

    if (loc) {
      setUserLocation(loc);
      setSortBy("distance");
      setLocating(false);
      toast({
        title: "📍 Location found",
        description: "Showing providers closest to you with estimated travel times.",
      });
    } else {
      setLocationError("Unable to detect your location. Please check your browser's location permissions and try again.");
      setLocating(false);
    }
  };

  // Auto-detect location on mount
  useEffect(() => {
    const autoDetect = async () => {
      if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
            setSortBy("distance");
          },
          async () => {
            // Silent IP fallback on mount
            const ipLoc = await getLocationByIP();
            if (ipLoc) {
              setUserLocation(ipLoc);
              setSortBy("distance");
            }
          },
          { timeout: 10000, maximumAge: 300000 }
        );
      } else {
        const ipLoc = await getLocationByIP();
        if (ipLoc) {
          setUserLocation(ipLoc);
          setSortBy("distance");
        }
      }
    };
    autoDetect();
  }, []);

  const categories = useMemo(() => [
    { type: "all", label: "All Providers", icon: Grid3X3, count: allProviders.length },
    { type: "hospital", label: "Hospitals", icon: Building2, count: allProviders.filter(p => p.type === "hospital").length },
    { type: "doctor", label: "Doctors", icon: Stethoscope, count: allProviders.filter(p => p.type === "doctor").length },
    { type: "lab", label: "Diagnostic Labs", icon: FlaskConical, count: allProviders.filter(p => p.type === "lab").length },
    { type: "pharmacy", label: "Pharmacies", icon: Pill, count: allProviders.filter(p => p.type === "pharmacy").length },
    { type: "caregiver", label: "Caregivers", icon: HeartHandshake, count: allProviders.filter(p => p.type === "caregiver").length },
    { type: "chemist", label: "Chemists", icon: Pill, count: allProviders.filter(p => p.type === "chemist").length },
    { type: "hmo", label: "HMOs", icon: ShieldCheck, count: allProviders.filter(p => p.type === "hmo").length },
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
      results = [...results].sort((a, b) => getRating(b.id).avgRating - getRating(a.id).avgRating);
    } else if (sortBy === "reviews") {
      results = [...results].sort((a, b) => getRating(b.id).reviewCount - getRating(a.id).reviewCount);
    }
    return results;
  }, [searchQuery, selectedType, selectedState, sortBy, userLocation, allProviders, getRating]);

  // Reset visible count when filters change
  useEffect(() => {
    setVisibleCount(20);
  }, [searchQuery, selectedType, selectedState, sortBy]);

  const visibleProviders = useMemo(() => filteredProviders.slice(0, visibleCount), [filteredProviders, visibleCount]);
  const hasMore = visibleCount < filteredProviders.length;

  const handleConnectNow = (provider: ProviderDisplay) => {
    // HMOs route to enrollment / plan listings rather than chat
    if (provider.type === "hmo") {
      if (provider.id.includes("dot-hmo") || provider.name.toLowerCase().includes("dot hmo")) {
        const el = document.getElementById("hmo-plans");
        if (el) {
          el.scrollIntoView({ behavior: "smooth" });
        } else {
          window.location.hash = "hmo-plans";
        }
        toast({
          title: `Enroll in ${provider.name}`,
          description: "Choose a plan below to get started.",
        });
        return;
      }
      toast({
        title: provider.name,
        description: "Contact this HMO directly to learn more about their plans.",
      });
      return;
    }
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

  const ProviderIcon = (provider: ProviderDisplay) => getProviderIcon(provider.specialty, provider.type);

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Healthcare Marketplace — Verified Nigerian Doctors, Labs & Pharmacies"
        description="Search verified hospitals, doctors, labs, pharmacies and HMO plans across Nigeria. Book consultations and pay securely with imisi Health."
        path="/marketplace"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "MedicalBusiness",
          name: "imisi Health Marketplace",
          url: "https://www.imisihealth.com/marketplace",
          areaServed: "Nigeria",
        }}
      />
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
                Discover <strong className="text-foreground">verified hospitals, doctors, labs, pharmacies, HMOs and caregivers</strong> closest to you. Connect and access care in under 10 minutes—even during emergencies.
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
              {userLocation && <p className="text-xs text-muted-foreground mt-2 text-center">📍 Showing top 20 closest providers with estimated cab travel time</p>}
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
                  Showing {visibleProviders.length} of {filteredProviders.length} provider{filteredProviders.length !== 1 ? "s" : ""}
                </span>
                <div className="flex border border-border rounded-lg overflow-hidden">
                  <button onClick={() => setViewMode("grid")} className={`p-2 ${viewMode === "grid" ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:bg-muted"}`} title="Grid view">
                    <Grid3X3 className="w-4 h-4" />
                  </button>
                  <button onClick={() => setViewMode("list")} className={`p-2 ${viewMode === "list" ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:bg-muted"}`} title="List view">
                    <List className="w-4 h-4" />
                  </button>
                  <button onClick={() => setViewMode("map")} className={`p-2 ${viewMode === "map" ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:bg-muted"}`} title="Map view">
                    <Map className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {viewMode === "map" ? (
              <Suspense fallback={<div className="flex items-center justify-center h-96"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>}>
                <ProviderMap
                  providers={visibleProviders}
                  userLocation={userLocation}
                  onConnectNow={handleConnectNow}
                />
              </Suspense>
            ) : filteredProviders.length === 0 ? (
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
                {visibleProviders.map((provider) => {
                  const Icon = ProviderIcon(provider);
                  const dist = userLocation ? getDistanceKm(userLocation.lat, userLocation.lng, provider.lat, provider.lng) : null;

                  if (viewMode === "list") {
                    return (
                      <div key={provider.id} className="group bg-card rounded-xl border border-border/50 hover:border-primary/30 hover:shadow-md transition-all p-4 flex flex-col sm:flex-row gap-4">
                        <div className="flex items-start gap-4 flex-1">
                          {provider.logoUrl ? (
                            <div className="w-12 h-12 rounded-xl shrink-0 bg-white border border-border/50 flex items-center justify-center overflow-hidden">
                              <img src={provider.logoUrl} alt={`${provider.name} logo`} className="w-full h-full object-contain p-1" />
                            </div>
                          ) : (
                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${typeColors[provider.type]}`}>
                              <Icon className="w-6 h-6" />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="font-semibold text-foreground truncate group-hover:text-primary transition-colors cursor-pointer" onClick={() => navigate(`/marketplace/provider/${provider.id}`)}>{provider.name}</h3>
                              {provider.verified && <Verified className="w-4 h-4 text-primary shrink-0" />}
                              {provider.isFromDb && <Badge variant="secondary" className="text-[10px] px-1.5 py-0 bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border-0">Live</Badge>}
                              {getRating(provider.id).avgRating > 4.0 && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 text-[10px] font-semibold shrink-0">
                                  <Award className="w-3 h-3" />Top Rated
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground mb-1">{provider.specialty}</p>
                            <div className="flex items-center gap-4 text-sm flex-wrap">
                              <span className="flex items-center gap-1 text-muted-foreground">
                                <MapPin className="w-3 h-3" /> {provider.location}
                              </span>
                              {dist !== null && (
                                <span className="inline-flex items-center gap-1.5 text-primary font-medium">
                                  <Navigation className="w-3 h-3" />
                                  {formatDistance(dist)} · 🚕 {estimateCabTime(dist)}
                                </span>
                              )}
                              <StarRating
                                rating={getRating(provider.id).avgRating}
                                reviewCount={getRating(provider.id).reviewCount}
                              />
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 sm:flex-col sm:items-end sm:justify-center">
                          <span className={`text-xs font-medium px-2 py-1 rounded-full ${provider.isAvailableNow ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" : "bg-muted text-muted-foreground"}`}>
                            {provider.availability}
                          </span>
                          <Button size="sm" variant="outline" className="rounded-lg" onClick={() => navigate(`/marketplace/provider/${provider.id}`)}>
                            View Details
                          </Button>
                          <Button size="sm" variant="outline" className="rounded-lg" onClick={() => setRateProvider(provider)}>
                            <Star className="w-3 h-3 mr-1" /> Rate
                          </Button>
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
                          {provider.logoUrl ? (
                            <div className="w-11 h-11 rounded-xl shrink-0 bg-white border border-border/50 flex items-center justify-center overflow-hidden">
                              <img src={provider.logoUrl} alt={`${provider.name} logo`} className="w-full h-full object-contain p-1" />
                            </div>
                          ) : (
                            <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${typeColors[provider.type]}`}>
                              <Icon className="w-5 h-5" />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 mb-0.5">
                              <h3 className="font-semibold text-foreground text-sm truncate group-hover:text-primary transition-colors cursor-pointer" onClick={() => navigate(`/marketplace/provider/${provider.id}`)}>{provider.name}</h3>
                              {provider.verified && <Verified className="w-3.5 h-3.5 text-primary shrink-0" />}
                              {getRating(provider.id).avgRating > 4.0 && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 text-[9px] font-semibold shrink-0">
                                  <Award className="w-2.5 h-2.5" />Top Rated
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5">
                              <p className="text-xs text-muted-foreground">{provider.specialty}</p>
                              {provider.isFromDb && <Badge variant="secondary" className="text-[9px] px-1 py-0 bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border-0">Live</Badge>}
                            </div>
                          </div>
                        </div>

                        <StarRating
                          rating={getRating(provider.id).avgRating}
                          reviewCount={getRating(provider.id).reviewCount}
                        />

                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span className="truncate">{provider.location}</span>
                        </div>
                        {dist !== null && (
                          <div className="flex items-center gap-1.5 text-xs mb-2">
                            <Navigation className="w-3 h-3 text-primary shrink-0" />
                            <span className="text-primary font-medium">{formatDistance(dist)}</span>
                            <span className="text-muted-foreground">·</span>
                            <span className="text-muted-foreground">🚕 {estimateCabTime(dist)}</span>
                          </div>
                        )}

                        <div className="flex items-center gap-1.5 text-xs mb-3">
                          <Clock className="w-3 h-3 text-primary" />
                          <span className={`font-medium ${provider.isAvailableNow ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>
                            {provider.availability}
                          </span>
                        </div>

                        {provider.dbServices && provider.dbServices.length > 0 ? (
                          <div className="space-y-1 mb-3">
                            {provider.dbServices.slice(0, 2).map((s) => (
                              <div key={s.service_name} className="flex items-center justify-between text-[10px]">
                                <span className="text-muted-foreground truncate mr-2">{s.service_name}</span>
                                <span className="font-medium text-foreground whitespace-nowrap">
                                  {s.price ? `₦${Number(s.price).toLocaleString()}` : "Free"}
                                  {s.duration_minutes ? ` · ${s.duration_minutes}min` : ""}
                                </span>
                              </div>
                            ))}
                            {provider.dbServices.length > 2 && (
                              <span className="text-[10px] text-primary font-medium">+{provider.dbServices.length - 2} more services</span>
                            )}
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-1 mb-3">
                            {provider.services.slice(0, 3).map((s) => (
                              <span key={s} className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{s}</span>
                            ))}
                            {provider.services.length > 3 && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground">+{provider.services.length - 3} more</span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="mt-auto p-4 pt-0">
                        <div className="flex gap-2">
                          <Button variant="hero" size="sm" className="flex-1 rounded-lg text-xs" onClick={() => handleConnectNow(provider)}>
                            <MessageCircle className="w-3 h-3 mr-1" />
                            Connect Now
                          </Button>
                          <Button variant="outline" size="sm" className="rounded-lg text-xs" onClick={() => navigate(`/marketplace/provider/${provider.id}`)} title="View Details">
                            <ArrowRight className="w-3 h-3" />
                          </Button>
                          <Button variant="outline" size="sm" className="rounded-lg text-xs" onClick={() => setRateProvider(provider)}>
                            <Star className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {viewMode !== "map" && hasMore && (
              <div className="flex justify-center mt-8">
                <Button
                  variant="outline"
                  size="lg"
                  className="rounded-xl gap-2"
                  onClick={() => setVisibleCount((c) => c + 20)}
                >
                  Load More Providers ({filteredProviders.length - visibleCount} remaining)
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            )}
          </div>
        </section>

        {/* DOT HMO Health Insurance Plans */}
        <div id="hmo-plans" className="scroll-mt-24">
          <DotHmoPlans />
        </div>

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
      {rateProvider && (
        <RateProviderDialog
          open={!!rateProvider}
          onOpenChange={(open) => !open && setRateProvider(null)}
          providerIdentifier={rateProvider.id}
          providerName={rateProvider.name}
          onRated={refetchRatings}
        />
      )}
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
