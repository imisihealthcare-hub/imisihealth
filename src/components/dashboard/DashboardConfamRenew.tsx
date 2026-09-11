import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, ArrowLeft, ShieldCheck } from "lucide-react";
import PaymentMethodSelector from "@/components/payments/PaymentMethodSelector";
import { CONFAM_PLANS, type BillingCycle, type ConfamPlan } from "@/data/confamPlans";

const naira = (n: number) => `₦${Number(n).toLocaleString()}`;
const fmt = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" }) : "—";

interface LastEnrollment {
  id: string;
  full_name: string;
  email: string;
  phone_number: string;
  gender: string | null;
  date_of_birth: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  billing_cycle: BillingCycle;
  expires_at: string | null;
  status: string;
}

const DashboardConfamRenew = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [last, setLast] = useState<LastEnrollment | null>(null);
  const [cycle, setCycle] = useState<BillingCycle>("annual");
  const [renewalId, setRenewalId] = useState<string | null>(null);

  const plan: ConfamPlan = useMemo(
    () => CONFAM_PLANS.find((p) => p.id === cycle) ?? CONFAM_PLANS[CONFAM_PLANS.length - 1],
    [cycle]
  );

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from("confam_enrollments" as any)
        .select("id,full_name,email,phone_number,gender,date_of_birth,address,city,state,billing_cycle,expires_at,status")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      const row = data as unknown as LastEnrollment | null;
      if (row) {
        setLast(row);
        setCycle(row.billing_cycle);
      }
      setLoading(false);
    })();
  }, [user]);

  const startRenewal = async () => {
    if (!user || !last) return;
    setSaving(true);
    try {
      const { data, error } = await supabase
        .from("confam_enrollments" as any)
        .insert([
          {
            user_id: user.id,
            full_name: last.full_name,
            email: last.email,
            phone_number: last.phone_number,
            gender: last.gender,
            date_of_birth: last.date_of_birth,
            address: last.address,
            city: last.city,
            state: last.state,
            billing_cycle: plan.id,
            amount_naira: plan.price,
          },
        ])
        .select("id")
        .single();
      if (error) throw error;
      setRenewalId((data as any).id);
    } catch (e: any) {
      toast({ title: "Could not start renewal", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const onPaid = async (reference: string) => {
    if (renewalId) {
      await supabase.from("confam_enrollments" as any).update({ payment_reference: reference }).eq("id", renewalId);
    }
    navigate(`/confam-health/confirmation?reference=${encodeURIComponent(reference)}${renewalId ? `&enrollment=${renewalId}` : ""}`);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!last) {
    return (
      <Card>
        <CardContent className="py-12 text-center space-y-4">
          <ShieldCheck className="w-10 h-10 mx-auto text-primary" />
          <p className="text-muted-foreground">You don't have a Confam Health cover to renew yet.</p>
          <Button onClick={() => navigate("/confam-health")}>View plans</Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => navigate("/dashboard/confam")}>
          <ArrowLeft className="w-4 h-4 mr-1" /> Back
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Renew your cover</h1>
          <p className="text-sm text-muted-foreground">
            Your details are already on file — pick a cycle and pay. No re-enrollment needed.
          </p>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base">Current cover</CardTitle>
          <Badge variant={last.status === "active" ? "default" : "secondary"}>{last.status}</Badge>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-3 text-sm">
          <div>
            <p className="text-muted-foreground">Member</p>
            <p className="font-medium">{last.full_name}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Cycle</p>
            <p className="font-medium">{CONFAM_PLANS.find((p) => p.id === last.billing_cycle)?.label ?? last.billing_cycle}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Expires</p>
            <p className="font-medium">{fmt(last.expires_at)}</p>
          </div>
        </CardContent>
      </Card>

      {!renewalId ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Choose your renewal cycle</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-3">
              {CONFAM_PLANS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setCycle(p.id)}
                  className={`text-left rounded-xl border p-4 transition-all ${
                    p.id === cycle ? "border-primary ring-2 ring-primary/30" : "border-border hover:border-primary/40"
                  }`}
                >
                  <p className="font-semibold">{p.label}</p>
                  <p className="text-xl font-bold text-primary">{naira(p.price)}</p>
                  <p className="text-xs text-muted-foreground">{naira(p.coverLimit)} cover limit</p>
                </button>
              ))}
            </div>
            <Button className="w-full" onClick={startRenewal} disabled={saving}>
              {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Continue to payment · {naira(plan.price)}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Pay your renewal</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <PaymentMethodSelector
              amount={plan.price}
              purpose="confam_plan"
              email={last.email}
              relatedEntityId={renewalId}
              metadata={{ plan_type: plan.id, renewal: true }}
              callbackUrl={`${window.location.origin}/confam-health/confirmation?enrollment=${renewalId}`}
              onSuccess={(reference) => onPaid(reference)}
            />
            <Button
              variant="outline"
              className="w-full"
              onClick={() => navigate(`/confam-health/bank-transfer?enrollment=${renewalId}`)}
            >
              Pay by bank transfer instead
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default DashboardConfamRenew;
