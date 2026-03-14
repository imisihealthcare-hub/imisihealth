import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Loader2,
  Clock,
  CheckCircle,
  XCircle,
  Stethoscope,
  ArrowRight,
  ArrowRightLeft,
  Circle,
  Shield,
  MapPin,
  User,
  Phone,
  FileText,
  HeartPulse,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface ReferralData {
  id: string;
  patient_name: string;
  patient_phone: string | null;
  patient_notes: string | null;
  reason: string;
  status: string;
  created_at: string;
  updated_at: string;
  tracking_token: string;
  referring_provider_id: string;
  receiving_provider_id: string;
}

interface StatusHistoryEntry {
  id: string;
  status: string;
  notes: string | null;
  created_at: string;
}

interface ProviderInfo {
  full_name: string;
  provider_type: string;
  address: string;
}

const STATUS_CONFIG: Record<string, { label: string; color: string; bgClass: string; icon: typeof Clock; description: string }> = {
  pending: {
    label: "Pending",
    color: "text-yellow-600",
    bgClass: "bg-yellow-500/10 border-yellow-500/20",
    icon: Clock,
    description: "Your referral has been sent and is awaiting response from the receiving facility.",
  },
  accepted: {
    label: "Accepted",
    color: "text-green-600",
    bgClass: "bg-green-500/10 border-green-500/20",
    icon: CheckCircle,
    description: "The receiving facility has accepted your referral. You may be contacted shortly.",
  },
  in_progress: {
    label: "In Progress",
    color: "text-primary",
    bgClass: "bg-primary/10 border-primary/20",
    icon: Stethoscope,
    description: "You are currently receiving care at the referred facility.",
  },
  completed: {
    label: "Completed",
    color: "text-primary",
    bgClass: "bg-primary/10 border-primary/20",
    icon: CheckCircle,
    description: "Your referral journey has been completed successfully.",
  },
  rejected: {
    label: "Declined",
    color: "text-destructive",
    bgClass: "bg-destructive/10 border-destructive/20",
    icon: XCircle,
    description: "The receiving facility was unable to accept this referral. Please contact your referring provider.",
  },
};

const TIMELINE_ORDER = ["pending", "accepted", "in_progress", "completed"];

const TrackReferral = () => {
  const { token } = useParams<{ token: string }>();
  const [referral, setReferral] = useState<ReferralData | null>(null);
  const [history, setHistory] = useState<StatusHistoryEntry[]>([]);
  const [referringProvider, setReferringProvider] = useState<ProviderInfo | null>(null);
  const [receivingProvider, setReceivingProvider] = useState<ProviderInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) {
      setError("Invalid tracking link.");
      setLoading(false);
      return;
    }
    loadReferral(token);
  }, [token]);

  const loadReferral = async (trackingToken: string) => {
    try {
      // Fetch referral by tracking token
      const { data: refData, error: refError } = await supabase
        .from("provider_referrals")
        .select("*")
        .eq("tracking_token", trackingToken)
        .maybeSingle();

      if (refError) throw refError;
      if (!refData) {
        setError("Referral not found. Please check your tracking link.");
        setLoading(false);
        return;
      }

      const referralData = refData as ReferralData;
      setReferral(referralData);

      // Fetch status history and provider info in parallel
      const [historyResult, referringResult, receivingResult] = await Promise.all([
        supabase
          .from("referral_status_history")
          .select("id, status, notes, created_at")
          .eq("referral_id", referralData.id)
          .order("created_at", { ascending: true }),
        supabase
          .from("providers")
          .select("full_name, provider_type, address")
          .eq("id", referralData.referring_provider_id)
          .maybeSingle(),
        supabase
          .from("providers")
          .select("full_name, provider_type, address")
          .eq("id", referralData.receiving_provider_id)
          .maybeSingle(),
      ]);

      if (historyResult.data) setHistory(historyResult.data as StatusHistoryEntry[]);
      if (referringResult.data) setReferringProvider(referringResult.data as ProviderInfo);
      if (receivingResult.data) setReceivingProvider(receivingResult.data as ProviderInfo);
    } catch (err) {
      console.error("Error loading referral:", err);
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const formatType = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="flex items-center justify-center pt-32">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (error || !referral) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="flex flex-col items-center justify-center pt-32 px-4 text-center">
          <Shield className="w-12 h-12 text-muted-foreground/40 mb-4" />
          <h1 className="text-xl font-bold text-foreground mb-2">Referral Not Found</h1>
          <p className="text-muted-foreground max-w-md">{error}</p>
        </div>
        <Footer />
      </div>
    );
  }

  const currentConfig = STATUS_CONFIG[referral.status] || STATUS_CONFIG.pending;
  const CurrentIcon = currentConfig.icon;
  const currentIdx = TIMELINE_ORDER.indexOf(referral.status);
  const isRejected = referral.status === "rejected";

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="pt-20 md:pt-24 pb-12">
        <div className="container mx-auto px-4 max-w-2xl">
          {/* Page Header */}
          <div className="text-center mb-8">
            <Badge className="mb-3 bg-primary/10 text-primary border-primary/20">
              <HeartPulse className="w-3 h-3 mr-1" />
              Referral Tracker
            </Badge>
            <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-2">
              Your Referral Journey
            </h1>
            <p className="text-muted-foreground text-sm">
              Track the status of your healthcare referral in real time.
            </p>
          </div>

          {/* Current Status Hero */}
          <Card className={`mb-6 border-2 ${currentConfig.bgClass}`}>
            <CardContent className="pt-6 text-center">
              <div className={`w-16 h-16 rounded-full mx-auto flex items-center justify-center mb-3 ${
                isRejected ? "bg-destructive/10" : "bg-primary/10"
              }`}>
                <CurrentIcon className={`w-8 h-8 ${currentConfig.color}`} />
              </div>
              <h2 className={`text-xl font-bold mb-1 ${currentConfig.color}`}>
                {currentConfig.label}
              </h2>
              <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                {currentConfig.description}
              </p>
            </CardContent>
          </Card>

          {/* Visual Progress Steps */}
          {!isRejected && (
            <div className="flex items-center justify-between mb-8 px-2">
              {TIMELINE_ORDER.map((step, i) => {
                const config = STATUS_CONFIG[step];
                const Icon = config.icon;
                const isReached = i <= currentIdx;
                const isCurrent = i === currentIdx;

                return (
                  <div key={step} className="flex items-center flex-1">
                    <div className="flex flex-col items-center relative">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all ${
                        isCurrent
                          ? "border-primary bg-primary text-primary-foreground shadow-md scale-110"
                          : isReached
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-muted bg-card text-muted-foreground"
                      }`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className={`text-[10px] mt-1.5 font-medium text-center leading-tight ${
                        isCurrent ? "text-primary" : isReached ? "text-foreground" : "text-muted-foreground"
                      }`}>
                        {config.label}
                      </span>
                    </div>
                    {i < TIMELINE_ORDER.length - 1 && (
                      <div className={`h-0.5 flex-1 mx-1.5 rounded mt-[-14px] ${
                        i < currentIdx ? "bg-primary" : "bg-muted"
                      }`} />
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {isRejected && (
            <div className="bg-destructive/5 border border-destructive/20 rounded-xl p-4 text-center mb-6">
              <XCircle className="w-6 h-6 text-destructive mx-auto mb-2" />
              <p className="text-sm font-medium text-destructive">
                This referral was declined by the receiving facility.
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Please contact your referring provider for next steps.
              </p>
            </div>
          )}

          {/* Referral Details */}
          <Card className="mb-6">
            <CardContent className="pt-6 space-y-4">
              <h3 className="font-semibold text-foreground flex items-center gap-2">
                <FileText className="w-4 h-4 text-primary" />
                Referral Details
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <User className="w-3 h-3" /> Patient
                  </p>
                  <p className="text-sm font-medium">{referral.patient_name}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">Reason</p>
                  <p className="text-sm font-medium">{referral.reason}</p>
                </div>
              </div>

              {/* Provider Flow */}
              <div className="bg-muted/30 rounded-lg p-3">
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="flex-1 min-w-[120px]">
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wide mb-0.5">From</p>
                    <p className="text-sm font-semibold text-foreground">
                      {referringProvider?.full_name || "Provider"}
                    </p>
                    {referringProvider && (
                      <>
                        <p className="text-xs text-muted-foreground">{formatType(referringProvider.provider_type)}</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-0.5 mt-0.5">
                          <MapPin className="w-2.5 h-2.5" /> {referringProvider.address}
                        </p>
                      </>
                    )}
                  </div>
                  <ArrowRight className="w-5 h-5 text-primary shrink-0" />
                  <div className="flex-1 min-w-[120px]">
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wide mb-0.5">To</p>
                    <p className="text-sm font-semibold text-foreground">
                      {receivingProvider?.full_name || "Provider"}
                    </p>
                    {receivingProvider && (
                      <>
                        <p className="text-xs text-muted-foreground">{formatType(receivingProvider.provider_type)}</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-0.5 mt-0.5">
                          <MapPin className="w-2.5 h-2.5" /> {receivingProvider.address}
                        </p>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {referral.patient_notes && (
                <div className="bg-muted/20 border border-border/30 rounded-lg p-3">
                  <p className="text-xs font-medium text-muted-foreground mb-1">Clinical Notes</p>
                  <p className="text-sm text-foreground">{referral.patient_notes}</p>
                </div>
              )}

              <p className="text-xs text-muted-foreground">
                Referral created: {new Date(referral.created_at).toLocaleDateString("en-NG", {
                  day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit",
                })}
              </p>
            </CardContent>
          </Card>

          {/* Activity Timeline */}
          <Card>
            <CardContent className="pt-6">
              <h3 className="font-semibold text-foreground flex items-center gap-2 mb-4">
                <ArrowRightLeft className="w-4 h-4 text-primary" />
                Activity Timeline
              </h3>

              {history.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">No activity recorded yet.</p>
              ) : (
                <div className="relative pl-7">
                  {/* Vertical line */}
                  <div className="absolute left-[11px] top-2 bottom-2 w-px bg-border" />

                  {history.map((entry, i) => {
                    const config = STATUS_CONFIG[entry.status] || STATUS_CONFIG.pending;
                    const Icon = config.icon;
                    const isLast = i === history.length - 1;

                    return (
                      <div key={entry.id} className="relative flex gap-3 pb-5 last:pb-0">
                        {/* Timeline dot */}
                        <div className={`absolute -left-7 w-[22px] h-[22px] rounded-full flex items-center justify-center border-2 bg-card z-10 ${
                          isLast ? "border-primary shadow-sm" : "border-muted-foreground/20"
                        }`}>
                          {isLast ? (
                            <Circle className="w-2.5 h-2.5 fill-primary text-primary" />
                          ) : (
                            <Circle className="w-2.5 h-2.5 fill-muted-foreground/30 text-muted-foreground/30" />
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${config.bgClass} ${config.color}`}>
                              <Icon className="w-2.5 h-2.5 mr-0.5" />
                              {config.label}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {config.description}
                          </p>
                          <p className="text-[10px] text-muted-foreground/60 mt-0.5">
                            {new Date(entry.created_at).toLocaleDateString("en-NG", {
                              day: "numeric", month: "short", year: "numeric",
                              hour: "2-digit", minute: "2-digit",
                            })}
                          </p>
                          {entry.notes && (
                            <p className="text-xs text-foreground mt-1 bg-muted/50 p-2 rounded border border-border/30">
                              {entry.notes}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Footer note */}
          <p className="text-center text-xs text-muted-foreground mt-6">
            <Shield className="w-3 h-3 inline mr-1" />
            This page is accessible only via your unique tracking link. Your data is secure.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default TrackReferral;
