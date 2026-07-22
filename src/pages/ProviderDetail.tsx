import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import DashboardFAB from "@/components/DashboardFAB";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  MapPin, Clock, Phone, ArrowLeft, Star, Verified, Award,
  MessageCircle, DollarSign, Calendar, Loader2, User,
} from "lucide-react";
import { getProviderIcon, typeColors } from "@/lib/providerIcons";
import { supabase } from "@/integrations/supabase/client";
import { providerDirectory, mapServiceType, mapServiceLabel, getServicesList } from "@/data/providerDirectory";
import { useProviderRatings } from "@/hooks/useProviderRatings";
import StarRating from "@/components/marketplace/StarRating";
import RateProviderDialog from "@/components/marketplace/RateProviderDialog";
import BookAppointmentModal from "@/components/BookAppointmentModal";
import { useToast } from "@/hooks/use-toast";

interface ProviderService {
  id: string;
  service_name: string;
  description: string | null;
  price: number | null;
  currency: string;
  duration_minutes: number | null;
  is_active: boolean;
}

interface ReviewItem {
  id: string;
  rating: number;
  review_text: string | null;
  created_at: string;
  user_id: string;
}

type AvailableHours = Record<string, { enabled?: boolean; start: string; end: string }>;

// typeIcons and typeColors imported from @/lib/providerIcons

const DAY_LABELS: Record<string, string> = {
  monday: "Mon", tuesday: "Tue", wednesday: "Wed",
  thursday: "Thu", friday: "Fri", saturday: "Sat", sunday: "Sun",
};
const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

const ProviderDetail = () => {
  const { providerId } = useParams<{ providerId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { getRating, refetch: refetchRatings } = useProviderRatings();

  const [loading, setLoading] = useState(true);
  const [provider, setProvider] = useState<any>(null);
  const [services, setServices] = useState<ProviderService[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [showRateDialog, setShowRateDialog] = useState(false);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [isDbProvider, setIsDbProvider] = useState(false);

  const identifier = providerId || "";

  useEffect(() => {
    const fetchProvider = async () => {
      setLoading(true);

      if (identifier.startsWith("db-")) {
        // DB provider
        const dbId = identifier.replace("db-", "");
        setIsDbProvider(true);

        const { data: { session } } = await supabase.auth.getSession();
        const providerSelect = session
          ? "id, full_name, provider_type, address, phone_number, latitude, longitude, verification_status, available_hours"
          : "id, full_name, provider_type, latitude, longitude, verification_status, available_hours";
        const ratingsSelect = session
          ? "id, rating, review_text, created_at, user_id"
          : "id, rating, review_text, created_at";

        const [providerRes, servicesRes, reviewsRes] = await Promise.all([
          supabase.from("providers")
            .select(providerSelect)
            .eq("id", dbId)
            .single(),
          supabase.from("provider_services")
            .select("*")
            .eq("provider_id", dbId)
            .eq("is_active", true)
            .order("price", { ascending: true }),
          supabase.from("provider_ratings")
            .select(ratingsSelect)
            .eq("provider_identifier", identifier)
            .order("created_at", { ascending: false }),
        ]);

        if (providerRes.error || !providerRes.data) {
          setLoading(false);
          return;
        }

        const p = providerRes.data as any;
        setProvider({
          id: identifier,
          name: p.full_name,
          type: p.provider_type,
          specialty: `Verified ${p.provider_type.charAt(0).toUpperCase() + p.provider_type.slice(1)}`,
          location: p.address ?? "Sign in to view address",
          phone: p.phone_number ?? "",
          lat: Number(p.latitude) || 0,
          lng: Number(p.longitude) || 0,
          verified: p.verification_status === "approved",
          availableHours: (p.available_hours as AvailableHours) || null,
          isFromDb: true,
        });

        setServices((servicesRes.data || []) as ProviderService[]);
        setReviews(((reviewsRes.data as any[]) || []) as ReviewItem[]);
      } else if (identifier.startsWith("dir-")) {
        // Directory provider
        const idx = parseInt(identifier.replace("dir-", ""));
        const dirProvider = providerDirectory[idx];
        if (!dirProvider) {
          setLoading(false);
          return;
        }

        setProvider({
          id: identifier,
          name: dirProvider.name,
          type: mapServiceType(dirProvider.serviceType),
          specialty: mapServiceLabel(dirProvider.serviceType),
          location: `${dirProvider.address}, ${dirProvider.city}, ${dirProvider.state}`,
          phone: "",
          verified: true,
          availableHours: null,
          isFromDb: false,
          tier: dirProvider.tier,
          defaultServices: getServicesList(dirProvider.serviceType),
        });

        // Fetch reviews for directory providers
        const { data: { session: dirSession } } = await supabase.auth.getSession();
        const dirRatingsSelect = dirSession
          ? "id, rating, review_text, created_at, user_id"
          : "id, rating, review_text, created_at";
        const { data: reviewData } = await supabase
          .from("provider_ratings")
          .select(dirRatingsSelect)
          .eq("provider_identifier", identifier)
          .order("created_at", { ascending: false });

        setReviews(((reviewData as any[]) || []) as ReviewItem[]);
      }

      setLoading(false);
    };

    fetchProvider();
  }, [identifier]);

  const ratingData = getRating(identifier);
  const Icon = provider ? getProviderIcon(provider.specialty || "", provider.type) : null;

  const handleConnectNow = () => {
    if (!provider) return;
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

  const formatPrice = (price: number | null) => {
    if (!price) return "Free";
    return new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", minimumFractionDigits: 0 }).format(price);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-US", {
      year: "numeric", month: "short", day: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="pt-24 flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
        <Footer />
      </div>
    );
  }

  if (!provider) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="pt-24 flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
          <h2 className="text-2xl font-bold text-foreground mb-2">Provider Not Found</h2>
          <p className="text-muted-foreground mb-6">This provider may have been removed or the link is invalid.</p>
          <Button onClick={() => navigate("/marketplace")}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Marketplace
          </Button>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="pt-20 md:pt-24 pb-16">
        {/* Breadcrumb */}
        <div className="container mx-auto px-4 py-4">
          <Button variant="ghost" size="sm" onClick={() => navigate("/marketplace")} className="text-muted-foreground hover:text-foreground">
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back to Marketplace
          </Button>
        </div>

        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Column */}
            <div className="lg:col-span-2 space-y-6">
              {/* Provider Header Card */}
              <Card className="overflow-hidden">
                <div className={`h-2 ${typeColors[provider.type] || "bg-primary"}`} />
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className={`w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 ${typeColors[provider.type]}`}>
                      <Icon className="w-8 h-8" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <h1 className="text-2xl font-bold text-foreground">{provider.name}</h1>
                        {provider.verified && <Verified className="w-5 h-5 text-primary shrink-0" />}
                        {provider.isFromDb && (
                          <Badge variant="secondary" className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border-0">
                            Live
                          </Badge>
                        )}
                        {ratingData.avgRating > 4.0 && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 text-xs font-semibold">
                            <Award className="w-3.5 h-3.5" />
                            Top Rated
                          </span>
                        )}
                      </div>
                      <p className="text-muted-foreground mb-3">{provider.specialty}</p>
                      <StarRating rating={ratingData.avgRating} reviewCount={ratingData.reviewCount} size="md" />
                      <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground flex-wrap">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-4 h-4" />
                          {provider.location}
                        </span>
                        {provider.phone && (
                          <span className="flex items-center gap-1">
                            <Phone className="w-4 h-4" />
                            {provider.phone}
                          </span>
                        )}
                      </div>
                      {provider.tier && (
                        <Badge variant="outline" className="mt-2 text-xs">{provider.tier}</Badge>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Services Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <DollarSign className="w-5 h-5 text-primary" />
                    Services & Pricing
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {services.length > 0 ? (
                    <div className="space-y-3">
                      {services.map((service) => (
                        <div key={service.id} className="flex items-start justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                          <div className="flex-1 min-w-0 mr-4">
                            <h4 className="font-medium text-foreground text-sm">{service.service_name}</h4>
                            {service.description && (
                              <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{service.description}</p>
                            )}
                            {service.duration_minutes && (
                              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground mt-1">
                                <Clock className="w-3 h-3" />
                                {service.duration_minutes} minutes
                              </span>
                            )}
                          </div>
                          <span className="text-sm font-semibold text-foreground whitespace-nowrap">
                            {formatPrice(service.price)}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : provider.defaultServices ? (
                    <div className="flex flex-wrap gap-2">
                      {provider.defaultServices.map((s: string) => (
                        <Badge key={s} variant="secondary" className="text-xs">{s}</Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No services listed yet. Contact this provider for pricing information.</p>
                  )}
                </CardContent>
              </Card>

              {/* Reviews Section */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Star className="w-5 h-5 text-primary" />
                      Reviews ({ratingData.reviewCount})
                    </CardTitle>
                    <Button variant="outline" size="sm" onClick={() => setShowRateDialog(true)}>
                      <Star className="w-3.5 h-3.5 mr-1" />
                      Write a Review
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {reviews.length > 0 ? (
                    <div className="space-y-4">
                      {reviews.map((review) => (
                        <div key={review.id} className="pb-4 border-b border-border/50 last:border-0 last:pb-0">
                          <div className="flex items-center gap-3 mb-2">
                            <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                              <User className="w-4 h-4 text-muted-foreground" />
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium text-foreground">Patient</span>
                                <span className="text-xs text-muted-foreground">{formatDate(review.created_at)}</span>
                              </div>
                              <div className="flex items-center gap-0.5">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <Star
                                    key={star}
                                    className={`w-3 h-3 ${star <= review.rating ? "text-yellow-500 fill-yellow-500" : "text-muted-foreground/30"}`}
                                  />
                                ))}
                              </div>
                            </div>
                          </div>
                          {review.review_text && (
                            <p className="text-sm text-muted-foreground ml-11">{review.review_text}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <Star className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                      <p className="text-sm text-muted-foreground mb-3">No reviews yet. Be the first to review this provider.</p>
                      <Button variant="outline" size="sm" onClick={() => setShowRateDialog(true)}>
                        Write a Review
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Connect Card */}
              <Card className="border-primary/20 bg-primary/5 sticky top-24">
                <CardContent className="p-6 space-y-4">
                  {isDbProvider && (
                    <Button className="w-full" size="lg" onClick={() => setShowBookingModal(true)}>
                      <Calendar className="w-5 h-5 mr-2" />
                      Book Appointment
                    </Button>
                  )}
                  <Button variant={isDbProvider ? "outline" : "hero"} className="w-full" size={isDbProvider ? "default" : "lg"} onClick={handleConnectNow}>
                    <MessageCircle className="w-5 h-5 mr-2" />
                    Connect Now
                  </Button>
                  {provider.phone && (
                    <Button variant="outline" className="w-full" onClick={() => window.open(`tel:${provider.phone}`)}>
                      <Phone className="w-4 h-4 mr-2" />
                      Call Provider
                    </Button>
                  )}
                  <Button variant="outline" className="w-full" onClick={() => setShowRateDialog(true)}>
                    <Star className="w-4 h-4 mr-2" />
                    Rate This Provider
                  </Button>
                </CardContent>
              </Card>

              {/* Availability Schedule */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Calendar className="w-5 h-5 text-primary" />
                    Availability
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {provider.availableHours ? (
                    <div className="space-y-2">
                      {DAYS.map((day) => {
                        const hours = provider.availableHours?.[day];
                        const isEnabled = hours?.enabled !== false;
                        const now = new Date();
                        const todayName = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"][now.getDay()];
                        const isToday = day === todayName;

                        return (
                          <div
                            key={day}
                            className={`flex items-center justify-between py-2 px-3 rounded-lg text-sm ${
                              isToday ? "bg-primary/10 font-medium" : ""
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              {isToday && <div className="w-1.5 h-1.5 rounded-full bg-primary" />}
                              <span className={isEnabled ? "text-foreground" : "text-muted-foreground"}>
                                {DAY_LABELS[day]}
                              </span>
                            </div>
                            {isEnabled && hours ? (
                              <span className="text-foreground">{hours.start} – {hours.end}</span>
                            ) : (
                              <span className="text-muted-foreground">Closed</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-4">
                      <Clock className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">
                        Availability schedule not set. Contact the provider for their hours.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Quick Info */}
              <Card>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 rounded-full bg-green-500" />
                    <span className="text-foreground font-medium">Verified Provider</span>
                  </div>
                  <Separator />
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MapPin className="w-4 h-4" />
                    <span>{provider.location}</span>
                  </div>
                  {provider.phone && (
                    <>
                      <Separator />
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Phone className="w-4 h-4" />
                        <span>{provider.phone}</span>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
      <Footer />
      <DashboardFAB />
      {showRateDialog && (
        <RateProviderDialog
          open={showRateDialog}
          onOpenChange={setShowRateDialog}
          providerIdentifier={identifier}
          providerName={provider.name}
          onRated={refetchRatings}
        />
      )}
      {isDbProvider && provider && (
        <BookAppointmentModal
          isOpen={showBookingModal}
          onClose={() => setShowBookingModal(false)}
          provider={{
            id: identifier.replace("db-", ""),
            full_name: provider.name,
            provider_type: provider.type,
            address: provider.location,
            phone_number: provider.phone,
          }}
        />
      )}
    </div>
  );
};

export default ProviderDetail;
