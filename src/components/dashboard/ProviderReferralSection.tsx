import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ArrowRightLeft,
  Send,
  Loader2,
  Clock,
  CheckCircle,
  XCircle,
  Building2,
  User,
  Phone,
  FileText,
  Bell,
  ChevronRight,
  Circle,
  ArrowRight,
  Stethoscope,
  Link2,
  Copy,
} from "lucide-react";

interface ProviderOption {
  id: string;
  full_name: string;
  provider_type: string;
  address: string;
}

interface Referral {
  id: string;
  patient_name: string;
  patient_phone: string | null;
  patient_notes: string | null;
  reason: string;
  status: string;
  created_at: string;
  updated_at: string;
  receiving_provider_id: string;
  referring_provider_id: string;
  tracking_token: string;
}

interface StatusHistoryEntry {
  id: string;
  referral_id: string;
  status: string;
  notes: string | null;
  changed_by: string | null;
  created_at: string;
}

interface ProviderReferralSectionProps {
  providerId: string;
}

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: typeof Clock; description: string }> = {
  pending: {
    label: "Pending",
    color: "text-yellow-600 bg-yellow-500/10 border-yellow-500/20",
    icon: Clock,
    description: "Referral sent and awaiting response",
  },
  accepted: {
    label: "Accepted",
    color: "text-green-600 bg-green-500/10 border-green-500/20",
    icon: CheckCircle,
    description: "Receiving provider has accepted the referral",
  },
  in_progress: {
    label: "In Progress",
    color: "text-primary bg-primary/10 border-primary/20",
    icon: Stethoscope,
    description: "Patient is receiving care at the referred facility",
  },
  completed: {
    label: "Completed",
    color: "text-primary bg-primary/10 border-primary/20",
    icon: CheckCircle,
    description: "Referral journey completed successfully",
  },
  rejected: {
    label: "Declined",
    color: "text-destructive bg-destructive/10 border-destructive/20",
    icon: XCircle,
    description: "Receiving provider declined the referral",
  },
};

const TIMELINE_ORDER = ["pending", "accepted", "in_progress", "completed"];

const ProviderReferralSection = ({ providerId }: ProviderReferralSectionProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [providers, setProviders] = useState<ProviderOption[]>([]);
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [selectedReferral, setSelectedReferral] = useState<Referral | null>(null);
  const [statusHistory, setStatusHistory] = useState<StatusHistoryEntry[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Form state
  const [receivingProviderId, setReceivingProviderId] = useState("");
  const [patientName, setPatientName] = useState("");
  const [patientPhone, setPatientPhone] = useState("");
  const [reason, setReason] = useState("");
  const [patientNotes, setPatientNotes] = useState("");

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [{ data: providerData }, { data: referralData }] = await Promise.all([
        supabase
          .from("providers")
          .select("id, full_name, provider_type, address")
          .eq("verification_status", "approved")
          .neq("id", providerId),
        supabase
          .from("provider_referrals")
          .select("*")
          .order("created_at", { ascending: false }),
      ]);

      if (providerData) setProviders(providerData);
      if (referralData) setReferrals(referralData as Referral[]);
    } catch (err) {
      console.error("Error loading referral data:", err);
    } finally {
      setLoading(false);
    }
  }, [user, providerId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Real-time subscription for incoming referrals
  useEffect(() => {
    if (!providerId) return;

    const channel = supabase
      .channel("provider-referrals-realtime")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "provider_referrals",
        },
        (payload) => {
          const newReferral = payload.new as Referral;
          // Only notify if this provider is the receiver
          if (newReferral.receiving_provider_id === providerId) {
            toast({
              title: "🔔 New Patient Referral!",
              description: `You have a new referral for ${newReferral.patient_name}. Reason: ${newReferral.reason}`,
              duration: 10000,
            });
            // Play notification sound
            try {
              const audio = new Audio("data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbsGczHjdlp+bXqV0mFCpSjbq0lVMhBg==");
              audio.volume = 0.3;
              audio.play().catch(() => {});
            } catch {}
          }
          // Refresh data for any new referral (sent or received)
          setReferrals((prev) => [newReferral, ...prev]);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "provider_referrals",
        },
        (payload) => {
          const updated = payload.new as Referral;
          // Notify referring provider of status changes
          if (updated.referring_provider_id === providerId) {
            const config = STATUS_CONFIG[updated.status];
            toast({
              title: `Referral ${config?.label || updated.status}`,
              description: `Your referral for ${updated.patient_name} has been ${config?.label?.toLowerCase() || updated.status}.`,
              duration: 8000,
            });
          }
          setReferrals((prev) =>
            prev.map((r) => (r.id === updated.id ? updated : r))
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [providerId, toast]);

  const loadStatusHistory = async (referralId: string) => {
    setLoadingHistory(true);
    try {
      const { data } = await supabase
        .from("referral_status_history")
        .select("*")
        .eq("referral_id", referralId)
        .order("created_at", { ascending: true });

      if (data) setStatusHistory(data as StatusHistoryEntry[]);
    } catch (err) {
      console.error("Error loading history:", err);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleViewTimeline = (referral: Referral) => {
    setSelectedReferral(referral);
    loadStatusHistory(referral.id);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!receivingProviderId || !patientName || !reason) {
      toast({ title: "Missing fields", description: "Please fill in all required fields.", variant: "destructive" });
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.from("provider_referrals").insert({
        referring_provider_id: providerId,
        receiving_provider_id: receivingProviderId,
        patient_name: patientName,
        patient_phone: patientPhone || null,
        patient_notes: patientNotes || null,
        reason,
        status: "pending",
      });

      if (error) throw error;

      toast({ title: "Referral sent!", description: `Patient ${patientName} has been referred successfully.` });
      setShowForm(false);
      setReceivingProviderId("");
      setPatientName("");
      setPatientPhone("");
      setReason("");
      setPatientNotes("");
    } catch (err) {
      console.error("Referral error:", err);
      toast({ title: "Error", description: "Failed to submit referral. Please try again.", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (referralId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from("provider_referrals")
        .update({ status: newStatus })
        .eq("id", referralId);

      if (error) throw error;
      toast({ title: "Status updated" });
    } catch (err) {
      console.error("Update error:", err);
    }
  };

  const getStatusBadge = (status: string) => {
    const config = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
    const Icon = config.icon;
    return (
      <Badge className={config.color}>
        <Icon className="w-3 h-3 mr-1" />
        {config.label}
      </Badge>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  const sentReferrals = referrals.filter((r) => r.referring_provider_id === providerId);
  const receivedReferrals = referrals.filter((r) => r.receiving_provider_id === providerId);

  const getProviderName = (id: string) => providers.find((p) => p.id === id)?.full_name || "Provider";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
            <ArrowRightLeft className="w-5 h-5 text-primary" />
            Patient Referrals
          </h2>
          <p className="text-sm text-muted-foreground">
            Refer patients to other verified facilities • Real-time updates enabled
            <Bell className="w-3 h-3 inline ml-1 text-primary" />
          </p>
        </div>
        <Button onClick={() => setShowForm(!showForm)} variant={showForm ? "outline" : "default"}>
          {showForm ? "Cancel" : "New Referral"}
        </Button>
      </div>

      {/* New Referral Form */}
      {showForm && (
        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="text-lg">Refer a Patient</CardTitle>
            <CardDescription>Send a patient referral to another verified provider or facility</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center gap-1">
                    <User className="w-3.5 h-3.5" /> Patient Name *
                  </label>
                  <Input value={patientName} onChange={(e) => setPatientName(e.target.value)} placeholder="Full name" required />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5" /> Patient Phone
                  </label>
                  <Input value={patientPhone} onChange={(e) => setPatientPhone(e.target.value)} placeholder="+234..." />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5" /> Refer To *
                </label>
                <Select value={receivingProviderId} onValueChange={setReceivingProviderId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a provider or facility" />
                  </SelectTrigger>
                  <SelectContent>
                    {providers.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.full_name} — {p.provider_type.charAt(0).toUpperCase() + p.provider_type.slice(1)} ({p.address})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Reason for Referral *</label>
                <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g., Requires specialist cardiology assessment" required />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5" /> Patient Context / Notes
                </label>
                <Textarea
                  value={patientNotes}
                  onChange={(e) => setPatientNotes(e.target.value)}
                  placeholder="Clinical history, current medications, test results, etc."
                  rows={3}
                />
              </div>

              <Button type="submit" disabled={submitting} className="w-full">
                {submitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Send className="w-4 h-4 mr-2" />}
                Send Referral
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Sent Referrals */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Sent Referrals ({sentReferrals.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {sentReferrals.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No referrals sent yet</p>
          ) : (
            <div className="space-y-3">
              {sentReferrals.map((ref) => (
                <div
                  key={ref.id}
                  className="group p-3 rounded-lg border border-border/50 bg-muted/20 hover:border-primary/30 transition-colors cursor-pointer"
                  onClick={() => handleViewTimeline(ref)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-medium text-sm">{ref.patient_name}</p>
                        {getStatusBadge(ref.status)}
                      </div>
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <ArrowRight className="w-3 h-3" />
                        To: {getProviderName(ref.receiving_provider_id)} • {ref.reason}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {new Date(ref.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs text-muted-foreground hover:text-primary"
                        onClick={(e) => {
                          e.stopPropagation();
                          const url = `${window.location.origin}/track-referral/${ref.tracking_token}`;
                          navigator.clipboard.writeText(url);
                          toast({ title: "Tracking link copied!", description: "Share this link with the patient so they can track their referral." });
                        }}
                      >
                        <Link2 className="w-3 h-3 mr-1" />
                        Share
                      </Button>
                      <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                    </div>
                  </div>

                  {/* Mini timeline progress bar */}
                  <div className="flex items-center gap-1 mt-2">
                    {TIMELINE_ORDER.map((step, i) => {
                      const currentIdx = TIMELINE_ORDER.indexOf(ref.status);
                      const isRejected = ref.status === "rejected";
                      const isReached = !isRejected && i <= currentIdx;
                      return (
                        <div key={step} className="flex items-center flex-1">
                          <div className={`h-1.5 w-full rounded-full transition-colors ${
                            isRejected && i === 0 ? "bg-destructive/40" :
                            isReached ? "bg-primary" : "bg-muted"
                          }`} />
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Received Referrals */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            Received Referrals ({receivedReferrals.length})
            {receivedReferrals.some((r) => r.status === "pending") && (
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {receivedReferrals.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No referrals received yet</p>
          ) : (
            <div className="space-y-3">
              {receivedReferrals.map((ref) => (
                <div key={ref.id} className="p-3 rounded-lg border border-border/50 bg-muted/20 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-medium text-sm">{ref.patient_name}</p>
                        {getStatusBadge(ref.status)}
                      </div>
                      <p className="text-xs text-muted-foreground">{ref.reason}</p>
                      {ref.patient_phone && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                          <Phone className="w-3 h-3" /> {ref.patient_phone}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground mt-0.5">
                        From: {getProviderName(ref.referring_provider_id)} •{" "}
                        {new Date(ref.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}
                      </p>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => handleViewTimeline(ref)}>
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                  {ref.patient_notes && (
                    <div className="bg-card p-2 rounded text-xs text-muted-foreground border border-border/30">
                      <strong>Clinical Notes:</strong> {ref.patient_notes}
                    </div>
                  )}
                  {ref.status === "pending" && (
                    <div className="flex gap-2 pt-1">
                      <Button size="sm" variant="default" onClick={() => handleUpdateStatus(ref.id, "accepted")}>
                        <CheckCircle className="w-3 h-3 mr-1" /> Accept
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleUpdateStatus(ref.id, "rejected")}>
                        <XCircle className="w-3 h-3 mr-1" /> Decline
                      </Button>
                    </div>
                  )}
                  {ref.status === "accepted" && (
                    <div className="flex gap-2 pt-1">
                      <Button size="sm" variant="default" onClick={() => handleUpdateStatus(ref.id, "in_progress")}>
                        <Stethoscope className="w-3 h-3 mr-1" /> Mark In Progress
                      </Button>
                    </div>
                  )}
                  {ref.status === "in_progress" && (
                    <div className="flex gap-2 pt-1">
                      <Button size="sm" variant="default" onClick={() => handleUpdateStatus(ref.id, "completed")}>
                        <CheckCircle className="w-3 h-3 mr-1" /> Mark Completed
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Timeline Dialog */}
      <Dialog open={!!selectedReferral} onOpenChange={(open) => !open && setSelectedReferral(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ArrowRightLeft className="w-5 h-5 text-primary" />
              Referral Journey
            </DialogTitle>
          </DialogHeader>

          {selectedReferral && (
            <div className="space-y-4">
              {/* Summary */}
              <div className="bg-muted/30 rounded-lg p-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-sm">{selectedReferral.patient_name}</p>
                  {getStatusBadge(selectedReferral.status)}
                </div>
                <p className="text-xs text-muted-foreground">{selectedReferral.reason}</p>
                <div className="flex items-center gap-1 text-xs text-muted-foreground pt-1">
                  <span className="font-medium text-foreground">{getProviderName(selectedReferral.referring_provider_id)}</span>
                  <ArrowRight className="w-3 h-3 text-primary" />
                  <span className="font-medium text-foreground">{getProviderName(selectedReferral.receiving_provider_id)}</span>
                </div>
                {selectedReferral.patient_notes && (
                  <div className="bg-card p-2 rounded text-xs text-muted-foreground border border-border/30 mt-2">
                    <strong>Notes:</strong> {selectedReferral.patient_notes}
                  </div>
                )}
              </div>

              {/* Visual Timeline Progress */}
              <div className="flex items-center gap-0 px-2">
                {TIMELINE_ORDER.map((step, i) => {
                  const currentIdx = TIMELINE_ORDER.indexOf(selectedReferral.status);
                  const isRejected = selectedReferral.status === "rejected";
                  const isReached = !isRejected && i <= currentIdx;
                  const isCurrent = !isRejected && i === currentIdx;
                  const config = STATUS_CONFIG[step];
                  const Icon = config.icon;

                  return (
                    <div key={step} className="flex items-center flex-1">
                      <div className="flex flex-col items-center">
                        <div className={`w-7 h-7 rounded-full flex items-center justify-center border-2 transition-all ${
                          isCurrent ? "border-primary bg-primary text-primary-foreground scale-110" :
                          isReached ? "border-primary bg-primary/10 text-primary" :
                          "border-muted bg-muted/50 text-muted-foreground"
                        }`}>
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <span className={`text-[10px] mt-1 font-medium text-center ${
                          isCurrent ? "text-primary" : isReached ? "text-foreground" : "text-muted-foreground"
                        }`}>
                          {config.label}
                        </span>
                      </div>
                      {i < TIMELINE_ORDER.length - 1 && (
                        <div className={`h-0.5 flex-1 mx-1 rounded transition-colors ${
                          !isRejected && i < currentIdx ? "bg-primary" : "bg-muted"
                        }`} />
                      )}
                    </div>
                  );
                })}
              </div>

              {selectedReferral.status === "rejected" && (
                <div className="bg-destructive/5 border border-destructive/20 rounded-lg p-3 text-center">
                  <XCircle className="w-5 h-5 text-destructive mx-auto mb-1" />
                  <p className="text-sm font-medium text-destructive">Referral was declined</p>
                </div>
              )}

              {/* Detailed Timeline */}
              <div className="space-y-0">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Activity Log</p>
                {loadingHistory ? (
                  <div className="flex justify-center py-4">
                    <Loader2 className="w-5 h-5 animate-spin text-primary" />
                  </div>
                ) : statusHistory.length === 0 ? (
                  <p className="text-xs text-muted-foreground text-center py-4">No activity recorded yet</p>
                ) : (
                  <div className="relative pl-6">
                    {/* Vertical line */}
                    <div className="absolute left-[9px] top-2 bottom-2 w-px bg-border" />

                    {statusHistory.map((entry, i) => {
                      const config = STATUS_CONFIG[entry.status] || STATUS_CONFIG.pending;
                      const Icon = config.icon;
                      const isLast = i === statusHistory.length - 1;

                      return (
                        <div key={entry.id} className="relative flex gap-3 pb-4 last:pb-0">
                          {/* Timeline dot */}
                          <div className={`absolute -left-6 w-[18px] h-[18px] rounded-full flex items-center justify-center border-2 bg-card z-10 ${
                            isLast ? "border-primary" : "border-muted-foreground/30"
                          }`}>
                            {isLast ? (
                              <Circle className="w-2 h-2 fill-primary text-primary" />
                            ) : (
                              <Circle className="w-2 h-2 fill-muted-foreground/40 text-muted-foreground/40" />
                            )}
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${config.color}`}>
                                <Icon className="w-2.5 h-2.5 mr-0.5" />
                                {config.label}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {config.description}
                            </p>
                            <p className="text-[10px] text-muted-foreground/70 mt-0.5">
                              {new Date(entry.created_at).toLocaleDateString("en-NG", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </p>
                            {entry.notes && (
                              <p className="text-xs text-muted-foreground mt-1 bg-muted/50 p-1.5 rounded">
                                {entry.notes}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ProviderReferralSection;
