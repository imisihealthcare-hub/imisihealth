import { useState, useEffect } from "react";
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
  receiving_provider_id: string;
  referring_provider_id: string;
}

interface ProviderReferralSectionProps {
  providerId: string;
}

const ProviderReferralSection = ({ providerId }: ProviderReferralSectionProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [providers, setProviders] = useState<ProviderOption[]>([]);
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);

  // Form state
  const [receivingProviderId, setReceivingProviderId] = useState("");
  const [patientName, setPatientName] = useState("");
  const [patientPhone, setPatientPhone] = useState("");
  const [reason, setReason] = useState("");
  const [patientNotes, setPatientNotes] = useState("");

  useEffect(() => {
    if (!user) return;
    loadData();
  }, [user, providerId]);

  const loadData = async () => {
    setLoading(true);
    try {
      // Fetch other approved providers for referral targets
      const { data: providerData } = await supabase
        .from("providers")
        .select("id, full_name, provider_type, address")
        .eq("verification_status", "approved")
        .neq("id", providerId);

      if (providerData) setProviders(providerData);

      // Fetch referrals (sent and received)
      const { data: referralData } = await supabase
        .from("provider_referrals")
        .select("*")
        .order("created_at", { ascending: false });

      if (referralData) setReferrals(referralData as Referral[]);
    } catch (err) {
      console.error("Error loading referral data:", err);
    } finally {
      setLoading(false);
    }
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
      loadData();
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
      loadData();
    } catch (err) {
      console.error("Update error:", err);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "accepted":
        return <Badge className="bg-green-500/10 text-green-600 border-green-500/20"><CheckCircle className="w-3 h-3 mr-1" />Accepted</Badge>;
      case "rejected":
        return <Badge className="bg-red-500/10 text-red-600 border-red-500/20"><XCircle className="w-3 h-3 mr-1" />Declined</Badge>;
      case "completed":
        return <Badge className="bg-primary/10 text-primary border-primary/20"><CheckCircle className="w-3 h-3 mr-1" />Completed</Badge>;
      default:
        return <Badge className="bg-yellow-500/10 text-yellow-600 border-yellow-500/20"><Clock className="w-3 h-3 mr-1" />Pending</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  const sentReferrals = referrals.filter(r => r.referring_provider_id === providerId);
  const receivedReferrals = referrals.filter(r => r.receiving_provider_id === providerId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
            <ArrowRightLeft className="w-5 h-5 text-primary" />
            Patient Referrals
          </h2>
          <p className="text-sm text-muted-foreground">Refer patients to other verified facilities with pre-filled context</p>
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
              {sentReferrals.map((ref) => {
                const receivingProvider = providers.find(p => p.id === ref.receiving_provider_id);
                return (
                  <div key={ref.id} className="flex items-center justify-between p-3 rounded-lg border border-border/50 bg-muted/20">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm">{ref.patient_name}</p>
                      <p className="text-xs text-muted-foreground">
                        To: {receivingProvider?.full_name || "Provider"} • {ref.reason}
                      </p>
                      <p className="text-xs text-muted-foreground">{new Date(ref.created_at).toLocaleDateString()}</p>
                    </div>
                    {getStatusBadge(ref.status)}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Received Referrals */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Received Referrals ({receivedReferrals.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {receivedReferrals.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No referrals received yet</p>
          ) : (
            <div className="space-y-3">
              {receivedReferrals.map((ref) => (
                <div key={ref.id} className="p-3 rounded-lg border border-border/50 bg-muted/20 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm">{ref.patient_name}</p>
                      <p className="text-xs text-muted-foreground">{ref.reason}</p>
                      {ref.patient_phone && <p className="text-xs text-muted-foreground">📞 {ref.patient_phone}</p>}
                    </div>
                    {getStatusBadge(ref.status)}
                  </div>
                  {ref.patient_notes && (
                    <div className="bg-card p-2 rounded text-xs text-muted-foreground border border-border/30">
                      <strong>Notes:</strong> {ref.patient_notes}
                    </div>
                  )}
                  {ref.status === "pending" && (
                    <div className="flex gap-2">
                      <Button size="sm" variant="default" onClick={() => handleUpdateStatus(ref.id, "accepted")}>
                        <CheckCircle className="w-3 h-3 mr-1" /> Accept
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleUpdateStatus(ref.id, "rejected")}>
                        <XCircle className="w-3 h-3 mr-1" /> Decline
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ProviderReferralSection;
