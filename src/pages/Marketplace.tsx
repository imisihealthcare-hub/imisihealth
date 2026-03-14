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
  ChevronDown,
  Verified,
  Zap,
  Grid3X3,
  List,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Provider data based on Nigerian healthcare landscape
const allProviders = [
  // Hospitals
  {
    id: "h1",
    name: "Reddington Multispecialist Hospital",
    type: "hospital",
    specialty: "Multispecialist Hospital",
    location: "Victoria Island, Lagos",
    state: "Lagos",
    lga: "Eti-Osa",
    rating: 4.8,
    reviews: 412,
    availability: "24/7 Emergency",
    isAvailableNow: true,
    services: ["Emergency Care", "Surgery", "ICU", "Radiology", "Pharmacy"],
    verified: true,
    lat: 6.4281,
    lng: 3.4219,
    phone: "+234 1 270 1880",
  },
  {
    id: "h2",
    name: "Evercare Hospital Lekki",
    type: "hospital",
    specialty: "Tertiary Hospital",
    location: "Lekki Phase 1, Lagos",
    state: "Lagos",
    lga: "Eti-Osa",
    rating: 4.9,
    reviews: 587,
    availability: "24/7 Emergency",
    isAvailableNow: true,
    services: ["Cardiology", "Oncology", "Neurosurgery", "Paediatrics", "Maternity"],
    verified: true,
    lat: 6.4478,
    lng: 3.4723,
    phone: "+234 1 291 0100",
  },
  {
    id: "h3",
    name: "National Hospital Abuja",
    type: "hospital",
    specialty: "Federal Tertiary Hospital",
    location: "Central District, Abuja",
    state: "FCT",
    lga: "Municipal",
    rating: 4.5,
    reviews: 892,
    availability: "24/7 Emergency",
    isAvailableNow: true,
    services: ["Emergency Care", "Orthopaedics", "Ophthalmology", "ENT", "Dialysis"],
    verified: true,
    lat: 9.0375,
    lng: 7.4891,
    phone: "+234 9 461 1111",
  },
  {
    id: "h4",
    name: "University College Hospital",
    type: "hospital",
    specialty: "Teaching Hospital",
    location: "Ibadan, Oyo State",
    state: "Oyo",
    lga: "Ibadan North",
    rating: 4.4,
    reviews: 723,
    availability: "24/7 Emergency",
    isAvailableNow: true,
    services: ["General Medicine", "Surgery", "Psychiatry", "Paediatrics", "Radiology"],
    verified: true,
    lat: 7.4019,
    lng: 3.9035,
    phone: "+234 2 241 1768",
  },
  {
    id: "h5",
    name: "Lagos University Teaching Hospital",
    type: "hospital",
    specialty: "Teaching Hospital",
    location: "Idi-Araba, Surulere, Lagos",
    state: "Lagos",
    lga: "Surulere",
    rating: 4.3,
    reviews: 1024,
    availability: "24/7 Emergency",
    isAvailableNow: true,
    services: ["Emergency", "Oncology", "Cardiology", "Nephrology", "Obstetrics"],
    verified: true,
    lat: 6.5095,
    lng: 3.3547,
    phone: "+234 1 580 3752",
  },
  {
    id: "h6",
    name: "St. Nicholas Hospital",
    type: "hospital",
    specialty: "Private Hospital",
    location: "Lagos Island, Lagos",
    state: "Lagos",
    lga: "Lagos Island",
    rating: 4.6,
    reviews: 345,
    availability: "24/7 Emergency",
    isAvailableNow: true,
    services: ["General Surgery", "Maternity", "Paediatrics", "Dental", "Pharmacy"],
    verified: true,
    lat: 6.4541,
    lng: 3.4082,
    phone: "+234 1 263 0092",
  },
  {
    id: "h7",
    name: "University of Benin Teaching Hospital",
    type: "hospital",
    specialty: "Teaching Hospital",
    location: "Ugbowo, Benin City",
    state: "Edo",
    lga: "Egor",
    rating: 4.3,
    reviews: 567,
    availability: "24/7 Emergency",
    isAvailableNow: true,
    services: ["General Medicine", "Surgery", "Paediatrics", "Obstetrics", "ENT"],
    verified: true,
    lat: 6.3978,
    lng: 5.6123,
    phone: "+234 52 600 200",
  },
  {
    id: "h8",
    name: "Nnamdi Azikiwe University Teaching Hospital",
    type: "hospital",
    specialty: "Teaching Hospital",
    location: "Nnewi, Anambra State",
    state: "Anambra",
    lga: "Nnewi North",
    rating: 4.2,
    reviews: 389,
    availability: "24/7 Emergency",
    isAvailableNow: true,
    services: ["General Medicine", "Surgery", "Ophthalmology", "Orthopaedics", "Pharmacy"],
    verified: true,
    lat: 6.0191,
    lng: 6.9151,
    phone: "+234 46 461 067",
  },
  // Doctors
  {
    id: "d1",
    name: "Dr. Adaeze Okoro",
    type: "doctor",
    specialty: "General Physician",
    location: "Ikeja, Lagos",
    state: "Lagos",
    lga: "Ikeja",
    rating: 4.9,
    reviews: 234,
    availability: "Available Now",
    isAvailableNow: true,
    services: ["Consultation", "Health Screening", "Chronic Disease Management"],
    verified: true,
    lat: 6.6018,
    lng: 3.3515,
    phone: "+234 803 123 4567",
  },
  {
    id: "d2",
    name: "Dr. Chukwuemeka Eze",
    type: "doctor",
    specialty: "Cardiologist",
    location: "Wuse 2, Abuja",
    state: "FCT",
    lga: "Municipal",
    rating: 4.8,
    reviews: 189,
    availability: "Next: Tomorrow 9AM",
    isAvailableNow: false,
    services: ["ECG", "Echocardiography", "Cardiac Consultation", "Stress Test"],
    verified: true,
    lat: 9.0765,
    lng: 7.4891,
    phone: "+234 806 234 5678",
  },
  {
    id: "d3",
    name: "Dr. Folake Adeyemi",
    type: "doctor",
    specialty: "Dermatologist",
    location: "Lekki, Lagos",
    state: "Lagos",
    lga: "Eti-Osa",
    rating: 4.9,
    reviews: 312,
    availability: "Available Now",
    isAvailableNow: true,
    services: ["Skin Consultation", "Acne Treatment", "Cosmetic Dermatology"],
    verified: true,
    lat: 6.4478,
    lng: 3.4723,
    phone: "+234 809 345 6789",
  },
  {
    id: "d4",
    name: "Dr. Ibrahim Musa",
    type: "doctor",
    specialty: "Orthopaedic Surgeon",
    location: "Garki, Abuja",
    state: "FCT",
    lga: "Municipal",
    rating: 4.7,
    reviews: 156,
    availability: "Available Now",
    isAvailableNow: true,
    services: ["Joint Replacement", "Fracture Care", "Sports Medicine"],
    verified: true,
    lat: 9.0227,
    lng: 7.4897,
    phone: "+234 802 456 7890",
  },
  {
    id: "d5",
    name: "Dr. Ngozi Onyekwere",
    type: "doctor",
    specialty: "Paediatrician",
    location: "GRA, Port Harcourt",
    state: "Rivers",
    lga: "Port Harcourt",
    rating: 4.8,
    reviews: 278,
    availability: "Available Now",
    isAvailableNow: true,
    services: ["Child Health", "Immunisation", "Growth Monitoring", "Neonatal Care"],
    verified: true,
    lat: 4.8156,
    lng: 7.0498,
    phone: "+234 805 567 8901",
  },
  {
    id: "d6",
    name: "Dr. Amina Bello",
    type: "doctor",
    specialty: "Obstetrician & Gynaecologist",
    location: "Maitama, Abuja",
    state: "FCT",
    lga: "Municipal",
    rating: 4.9,
    reviews: 421,
    availability: "Next: Today 2PM",
    isAvailableNow: false,
    services: ["Prenatal Care", "Delivery", "Fertility", "Gynaecology"],
    verified: true,
    lat: 9.0834,
    lng: 7.4903,
    phone: "+234 807 678 9012",
  },
  {
    id: "d7",
    name: "Dr. Emeka Okafor",
    type: "doctor",
    specialty: "Neurologist",
    location: "Ikoyi, Lagos",
    state: "Lagos",
    lga: "Eti-Osa",
    rating: 4.7,
    reviews: 134,
    availability: "Next: Tomorrow 10AM",
    isAvailableNow: false,
    services: ["EEG", "Neurology Consultation", "Headache Clinic", "Stroke Management"],
    verified: true,
    lat: 6.4481,
    lng: 3.4312,
    phone: "+234 808 789 0123",
  },
  {
    id: "d8",
    name: "Dr. Fatima Abdullahi",
    type: "doctor",
    specialty: "Ophthalmologist",
    location: "Kano City, Kano",
    state: "Kano",
    lga: "Kano Municipal",
    rating: 4.6,
    reviews: 198,
    availability: "Available Now",
    isAvailableNow: true,
    services: ["Eye Examination", "Cataract Surgery", "Glaucoma Treatment", "LASIK"],
    verified: true,
    lat: 12.0022,
    lng: 8.5919,
    phone: "+234 803 890 1234",
  },
  // Diagnostic Labs
  {
    id: "l1",
    name: "Synlab Nigeria",
    type: "lab",
    specialty: "Full-Service Diagnostic Lab",
    location: "Yaba, Lagos",
    state: "Lagos",
    lga: "Yaba",
    rating: 4.7,
    reviews: 523,
    availability: "Open Now",
    isAvailableNow: true,
    services: ["Blood Tests", "Urinalysis", "PCR Testing", "Hormonal Assays", "Histopathology"],
    verified: true,
    lat: 6.5095,
    lng: 3.3795,
    phone: "+234 1 700 7890",
  },
  {
    id: "l2",
    name: "Clina-Lancet Laboratories",
    type: "lab",
    specialty: "Reference Laboratory",
    location: "Victoria Island, Lagos",
    state: "Lagos",
    lga: "Eti-Osa",
    rating: 4.8,
    reviews: 387,
    availability: "Open Now",
    isAvailableNow: true,
    services: ["Haematology", "Microbiology", "Biochemistry", "Genetic Testing"],
    verified: true,
    lat: 6.4281,
    lng: 3.4219,
    phone: "+234 1 460 0000",
  },
  {
    id: "l3",
    name: "PathCare Nigeria",
    type: "lab",
    specialty: "Diagnostic Lab",
    location: "Wuse, Abuja",
    state: "FCT",
    lga: "Municipal",
    rating: 4.6,
    reviews: 256,
    availability: "Open Now",
    isAvailableNow: true,
    services: ["Clinical Chemistry", "Haematology", "Serology", "Cytology"],
    verified: true,
    lat: 9.0765,
    lng: 7.4891,
    phone: "+234 9 291 3456",
  },
  {
    id: "l4",
    name: "54gene Labs",
    type: "lab",
    specialty: "Genomics & Diagnostics",
    location: "Ikoyi, Lagos",
    state: "Lagos",
    lga: "Eti-Osa",
    rating: 4.9,
    reviews: 178,
    availability: "Open Now",
    isAvailableNow: true,
    services: ["Genomic Testing", "COVID-19 PCR", "Genetic Counselling", "Research"],
    verified: true,
    lat: 6.4481,
    lng: 3.4312,
    phone: "+234 1 888 5432",
  },
  // Pharmacies
  {
    id: "p1",
    name: "HealthPlus Pharmacy",
    type: "pharmacy",
    specialty: "Retail & Clinical Pharmacy",
    location: "Ikeja City Mall, Lagos",
    state: "Lagos",
    lga: "Ikeja",
    rating: 4.6,
    reviews: 678,
    availability: "Open Now",
    isAvailableNow: true,
    services: ["Prescription Drugs", "OTC Medicines", "Health Supplements", "Vaccinations"],
    verified: true,
    lat: 6.6187,
    lng: 3.3427,
    phone: "+234 1 700 0000",
  },
  {
    id: "p2",
    name: "MedPlus Pharmacy",
    type: "pharmacy",
    specialty: "Community Pharmacy",
    location: "Surulere, Lagos",
    state: "Lagos",
    lga: "Surulere",
    rating: 4.5,
    reviews: 432,
    availability: "Open Now",
    isAvailableNow: true,
    services: ["Prescription Drugs", "Diabetes Supplies", "BP Monitors", "Delivery"],
    verified: true,
    lat: 6.5032,
    lng: 3.3517,
    phone: "+234 1 453 7890",
  },
  {
    id: "p3",
    name: "Alpha Pharmacy",
    type: "pharmacy",
    specialty: "Retail Pharmacy",
    location: "Garki, Abuja",
    state: "FCT",
    lga: "Municipal",
    rating: 4.4,
    reviews: 312,
    availability: "Open Now",
    isAvailableNow: true,
    services: ["Prescription Drugs", "Medical Devices", "Baby Care", "Skincare"],
    verified: true,
    lat: 9.0227,
    lng: 7.4897,
    phone: "+234 9 234 5678",
  },
  {
    id: "p4",
    name: "Benue Pharmacy",
    type: "pharmacy",
    specialty: "Community Pharmacy",
    location: "Makurdi, Benue State",
    state: "Benue",
    lga: "Makurdi",
    rating: 4.3,
    reviews: 145,
    availability: "Open Now",
    isAvailableNow: true,
    services: ["Prescription Drugs", "OTC Medicines", "Lab Tests", "Consultations"],
    verified: true,
    lat: 7.7337,
    lng: 8.5212,
    phone: "+234 44 533 123",
  },
  // Caregivers
  {
    id: "c1",
    name: "CareConnect Nigeria",
    type: "caregiver",
    specialty: "Home Care Services",
    location: "Ikeja, Lagos",
    state: "Lagos",
    lga: "Ikeja",
    rating: 4.7,
    reviews: 198,
    availability: "Available Now",
    isAvailableNow: true,
    services: ["Elderly Care", "Post-Surgery Care", "Physiotherapy", "Nursing"],
    verified: true,
    lat: 6.6018,
    lng: 3.3515,
    phone: "+234 812 345 6789",
  },
  {
    id: "c2",
    name: "HomeCare Plus",
    type: "caregiver",
    specialty: "Professional Caregiving",
    location: "Asokoro, Abuja",
    state: "FCT",
    lga: "Municipal",
    rating: 4.8,
    reviews: 167,
    availability: "Available Now",
    isAvailableNow: true,
    services: ["Palliative Care", "Dementia Care", "Child Care", "Rehabilitation"],
    verified: true,
    lat: 9.0422,
    lng: 7.5252,
    phone: "+234 815 456 7890",
  },
  // Chemists
  {
    id: "ch1",
    name: "Ojuelegba Chemist",
    type: "chemist",
    specialty: "Patent Medicine Store",
    location: "Ojuelegba, Lagos",
    state: "Lagos",
    lga: "Surulere",
    rating: 4.2,
    reviews: 234,
    availability: "Open Now",
    isAvailableNow: true,
    services: ["OTC Medicines", "First Aid", "Basic Health Supplies"],
    verified: true,
    lat: 6.5095,
    lng: 3.3622,
    phone: "+234 803 111 2222",
  },
  {
    id: "ch2",
    name: "Wuse Market Chemist",
    type: "chemist",
    specialty: "Patent Medicine Store",
    location: "Wuse Market, Abuja",
    state: "FCT",
    lga: "Municipal",
    rating: 4.1,
    reviews: 178,
    availability: "Open Now",
    isAvailableNow: true,
    services: ["OTC Medicines", "Malaria Testing", "Basic Drugs"],
    verified: true,
    lat: 9.0765,
    lng: 7.4891,
    phone: "+234 806 222 3333",
  },
];

const categories = [
  { type: "all", label: "All Providers", icon: Grid3X3, count: allProviders.length },
  { type: "hospital", label: "Hospitals", icon: Building2, count: allProviders.filter(p => p.type === "hospital").length },
  { type: "doctor", label: "Doctors", icon: Stethoscope, count: allProviders.filter(p => p.type === "doctor").length },
  { type: "lab", label: "Diagnostic Labs", icon: FlaskConical, count: allProviders.filter(p => p.type === "lab").length },
  { type: "pharmacy", label: "Pharmacies", icon: Pill, count: allProviders.filter(p => p.type === "pharmacy").length },
  { type: "caregiver", label: "Caregivers", icon: HeartHandshake, count: allProviders.filter(p => p.type === "caregiver").length },
  { type: "chemist", label: "Chemists", icon: Pill, count: allProviders.filter(p => p.type === "chemist").length },
];

const states = [...new Set(allProviders.map((p) => p.state))].sort();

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
  hospital: Building2,
  doctor: Stethoscope,
  lab: FlaskConical,
  pharmacy: Pill,
  caregiver: HeartHandshake,
  chemist: Pill,
  others: Shield,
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

const Marketplace = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState("all");
  const [selectedState, setSelectedState] = useState("all");
  const [sortBy, setSortBy] = useState("relevance");
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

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
    // Auto-request location on mount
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

  const filteredProviders = useMemo(() => {
    let results = allProviders;

    if (selectedType !== "all") {
      results = results.filter((p) => p.type === selectedType);
    }
    if (selectedState !== "all") {
      results = results.filter((p) => p.state === selectedState);
    }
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

    // Sort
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
  }, [searchQuery, selectedType, selectedState, sortBy, userLocation]);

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
                    <button
                      onClick={() => setSearchQuery("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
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
                  {locating ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : userLocation ? (
                    <LocateFixed className="w-4 h-4" />
                  ) : (
                    <Navigation className="w-4 h-4" />
                  )}
                  {userLocation ? "Location On" : "Use My Location"}
                </Button>
              </div>
              {locationError && (
                <p className="text-sm text-destructive mt-2 text-center">{locationError}</p>
              )}
              {userLocation && (
                <p className="text-xs text-muted-foreground mt-2 text-center">
                  📍 Showing providers sorted by distance from your location
                </p>
              )}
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
                      isActive
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {cat.label}
                    <span className={`text-xs ${isActive ? "text-primary-foreground/80" : "text-muted-foreground"}`}>
                      ({cat.count})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Filters & Results */}
        <section className="py-6 md:py-8">
          <div className="container mx-auto px-4">
            {/* Filter Row */}
            <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between mb-6">
              <div className="flex items-center gap-3 flex-wrap">
                <Select value={selectedState} onValueChange={setSelectedState}>
                  <SelectTrigger className="w-44 rounded-lg">
                    <MapPin className="w-4 h-4 mr-2 text-muted-foreground" />
                    <SelectValue placeholder="All States" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All States</SelectItem>
                    {states.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-44 rounded-lg">
                    <Filter className="w-4 h-4 mr-2 text-muted-foreground" />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="relevance">Relevance</SelectItem>
                    <SelectItem value="distance" disabled={!userLocation}>
                      Nearest First
                    </SelectItem>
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
                  <button
                    onClick={() => setViewMode("grid")}
                    className={`p-2 ${viewMode === "grid" ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:bg-muted"}`}
                  >
                    <Grid3X3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setViewMode("list")}
                    className={`p-2 ${viewMode === "list" ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:bg-muted"}`}
                  >
                    <List className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Results Grid */}
            {filteredProviders.length === 0 ? (
              <div className="text-center py-20">
                <Search className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">No providers found</h3>
                <p className="text-muted-foreground mb-4">
                  Try adjusting your search or filters
                </p>
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedType("all");
                    setSelectedState("all");
                  }}
                >
                  Clear All Filters
                </Button>
              </div>
            ) : (
              <div
                className={
                  viewMode === "grid"
                    ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
                    : "flex flex-col gap-3"
                }
              >
                {filteredProviders.map((provider) => {
                  const Icon = ProviderIcon(provider.type);
                  const dist = userLocation
                    ? getDistanceKm(userLocation.lat, userLocation.lng, provider.lat, provider.lng)
                    : null;

                  if (viewMode === "list") {
                    return (
                      <div
                        key={provider.id}
                        className="group bg-card rounded-xl border border-border/50 hover:border-primary/30 hover:shadow-md transition-all p-4 flex flex-col sm:flex-row gap-4"
                      >
                        <div className="flex items-start gap-4 flex-1">
                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${typeColors[provider.type]}`}>
                            <Icon className="w-6 h-6" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                                {provider.name}
                              </h3>
                              {provider.verified && <Verified className="w-4 h-4 text-primary shrink-0" />}
                            </div>
                            <p className="text-sm text-muted-foreground mb-1">{provider.specialty}</p>
                            <div className="flex items-center gap-4 text-sm">
                              <span className="flex items-center gap-1 text-muted-foreground">
                                <MapPin className="w-3 h-3" /> {provider.location}
                                {dist !== null && (
                                  <span className="text-primary font-medium ml-1">({dist.toFixed(1)} km)</span>
                                )}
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
                          <Button size="sm" variant="hero" className="rounded-lg">
                            Connect
                            <ArrowRight className="w-3 h-3 ml-1" />
                          </Button>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={provider.id}
                      className="group bg-card rounded-2xl border border-border/50 hover:border-primary/30 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden flex flex-col"
                    >
                      {/* Card Header */}
                      <div className="p-4 pb-0">
                        <div className="flex items-start gap-3 mb-3">
                          <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${typeColors[provider.type]}`}>
                            <Icon className="w-5 h-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 mb-0.5">
                              <h3 className="font-semibold text-foreground text-sm truncate group-hover:text-primary transition-colors">
                                {provider.name}
                              </h3>
                              {provider.verified && <Verified className="w-3.5 h-3.5 text-primary shrink-0" />}
                            </div>
                            <p className="text-xs text-muted-foreground">{provider.specialty}</p>
                          </div>
                        </div>

                        {/* Rating */}
                        <div className="flex items-center gap-1 mb-2">
                          <Star className="w-3.5 h-3.5 text-yellow-500 fill-yellow-500" />
                          <span className="text-sm font-semibold text-foreground">{provider.rating}</span>
                          <span className="text-xs text-muted-foreground">({provider.reviews} reviews)</span>
                        </div>

                        {/* Location & Distance */}
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-2">
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span className="truncate">{provider.location}</span>
                          {dist !== null && (
                            <Badge variant="secondary" className="text-[10px] px-1.5 py-0 shrink-0 bg-primary/10 text-primary border-0">
                              {dist.toFixed(1)} km
                            </Badge>
                          )}
                        </div>

                        {/* Availability */}
                        <div className="flex items-center gap-1.5 text-xs mb-3">
                          <Clock className="w-3 h-3 text-primary" />
                          <span className={`font-medium ${provider.isAvailableNow ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>
                            {provider.availability}
                          </span>
                        </div>

                        {/* Services Tags */}
                        <div className="flex flex-wrap gap-1 mb-3">
                          {provider.services.slice(0, 3).map((s) => (
                            <span key={s} className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                              {s}
                            </span>
                          ))}
                          {provider.services.length > 3 && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                              +{provider.services.length - 3} more
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Card Footer */}
                      <div className="mt-auto p-4 pt-0">
                        <div className="flex gap-2">
                          <Button variant="hero" size="sm" className="flex-1 rounded-lg text-xs">
                            Connect Now
                          </Button>
                          <Button variant="outline" size="sm" className="rounded-lg text-xs">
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
            <Button
              variant="hero"
              size="lg"
              onClick={() => navigate("/#ai-assistant")}
              className="rounded-xl"
            >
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

export default Marketplace;
