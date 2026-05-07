import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Stethoscope,
  FlaskConical,
  HeartPulse,
  Pill,
  Plus,
  Loader2,
  Clock,
  MapPin,
  Phone,
  ArrowRight,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import EmergencyIntakeWizard from "@/components/EmergencyIntakeWizard";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";

type CareRequest = {
  id: string;
  category: "consultation" | "diagnostics" | "treatment" | "pharmacy";
  urgency: string;
  chief_complaint: string;
  status: string;
  next_step: string | null;
  location_text: string | null;
  contact_phone: string | null;
  matched_provider_id: string | null;
  created_at: string;
};

const categoryIcon = {
  consultation: Stethoscope,
  diagnostics: FlaskConical,
  treatment: HeartPulse,
  pharmacy: Pill,
};

const statusVariant: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  submitted: "secondary",
  matching: "default",
  provider_assigned: "default",
  in_progress: "default",
  completed: "outline",
  cancelled: "destructive",
};

const statusLabel: Record<string, string> = {
  submitted: "Submitted",
  matching: "Matching provider",
  provider_assigned: "Provider assigned",
  in_progress: "In progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

export default function DashboardCareRequests() {
  const { user } = useAuth();
  const [requests, setRequests] = useState<CareRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [wizardOpen, setWizardOpen] = useState(false);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("care_requests")
      .select("id, category, urgency, chief_complaint, status, next_step, location_text, contact_phone, matched_provider_id, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    setLoading(false);
    if (error) {
      toast.error("Could not load requests");
      return;
    }
    setRequests((data ?? []) as CareRequest[]);
  };

  useEffect(() => {
    load();
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel("care_requests_user")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "care_requests", filter: `user_id=eq.${user.id}` },
        () => load()
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const cancelRequest = async (id: string) => {
    const { error } = await supabase
      .from("care_requests")
      .update({ status: "cancelled" })
      .eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Request cancelled");
    load();
  };

  const active = requests.filter((r) => !["completed", "cancelled"].includes(r.status));
  const past = requests.filter((r) => ["completed", "cancelled"].includes(r.status));

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-foreground">My Care Requests</h1>
          <p className="text-muted-foreground text-sm">
            Track requests, connected providers, and next steps.
          </p>
        </div>
        <Button onClick={() => setWizardOpen(true)}>
          <Plus className="w-4 h-4 mr-2" /> New Request
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : requests.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center space-y-3">
            <HeartPulse className="w-10 h-10 text-primary mx-auto" />
            <p className="text-muted-foreground">
              No care requests yet. Get matched in under 10 minutes.
            </p>
            <Button onClick={() => setWizardOpen(true)}>
              <Plus className="w-4 h-4 mr-2" /> Start a Care Request
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {active.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-semibold text-foreground">Active</h2>
              {active.map((r) => (
                <RequestCard key={r.id} request={r} onCancel={cancelRequest} />
              ))}
            </section>
          )}
          {past.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-semibold text-foreground">Past</h2>
              {past.map((r) => (
                <RequestCard key={r.id} request={r} />
              ))}
            </section>
          )}
        </>
      )}

      <EmergencyIntakeWizard
        open={wizardOpen}
        onOpenChange={(o) => {
          setWizardOpen(o);
          if (!o) load();
        }}
      />
    </div>
  );
}

function RequestCard({
  request,
  onCancel,
}: {
  request: CareRequest;
  onCancel?: (id: string) => void;
}) {
  const Icon = categoryIcon[request.category];
  const isActive = !["completed", "cancelled"].includes(request.status);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
              <Icon className="w-5 h-5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-base capitalize">{request.category}</CardTitle>
              <p className="text-sm text-muted-foreground line-clamp-1">{request.chief_complaint}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1">
            <Badge variant={statusVariant[request.status] ?? "secondary"}>
              {statusLabel[request.status] ?? request.status}
            </Badge>
            <span className="text-xs text-muted-foreground capitalize">{request.urgency}</span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {request.next_step && (
          <div className="rounded-lg bg-primary/5 border border-primary/20 p-3 flex items-start gap-2">
            <ArrowRight className="w-4 h-4 text-primary mt-0.5 shrink-0" />
            <span>{request.next_step}</span>
          </div>
        )}
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground text-xs">
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {formatDistanceToNow(new Date(request.created_at), { addSuffix: true })}
          </span>
          {request.location_text && (
            <span className="flex items-center gap-1">
              <MapPin className="w-3 h-3" /> {request.location_text}
            </span>
          )}
          {request.contact_phone && (
            <span className="flex items-center gap-1">
              <Phone className="w-3 h-3" /> {request.contact_phone}
            </span>
          )}
        </div>
        <div className="rounded-lg border border-border p-3 text-xs">
          <div className="font-medium mb-1 text-foreground">Connected provider</div>
          {request.matched_provider_id ? (
            <span className="flex items-center gap-1 text-primary">
              <CheckCircle2 className="w-3 h-3" /> Provider assigned
            </span>
          ) : (
            <span className="text-muted-foreground">
              {isActive ? "Searching the network for the best match…" : "No provider was assigned."}
            </span>
          )}
        </div>
        {isActive && onCancel && (
          <div className="flex justify-end">
            <Button size="sm" variant="ghost" onClick={() => onCancel(request.id)}>
              <XCircle className="w-4 h-4 mr-1" /> Cancel
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
