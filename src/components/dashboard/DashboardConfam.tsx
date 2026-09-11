import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, ShieldCheck, Building2, Clock } from "lucide-react";
import { CONFAM_PLANS } from "@/data/confamPlans";

interface Enrollment {
  id: string;
  full_name: string;
  billing_cycle: string;
  amount_naira: number;
  status: string;
  activated_at: string | null;
  expires_at: string | null;
  created_at: string;
  payment_reference: string | null;
}

interface BankPayment {
  reference: string;
  amount: number;
  status: string;
  created_at: string;
}

const CYCLE_LABEL: Record<string, string> = {
  monthly: "Monthly",
  quarterly: "Quarterly",
  bi_annual: "Bi-Annual",
  annual: "Annual",
};

const fmt = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" }) : "—";

const daysLeft = (d?: string | null) => {
  if (!d) return null;
  const diff = Math.ceil((new Date(d).getTime() - Date.now()) / 86400000);
  return diff;
};

const DashboardConfam = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<Enrollment[]>([]);
  const [transfers, setTransfers] = useState<BankPayment[]>([]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [enrollments, payments] = await Promise.all([
        supabase
          .from("confam_enrollments" as any)
          .select("id,full_name,billing_cycle,amount_naira,status,activated_at,expires_at,created_at,payment_reference")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("payments")
          .select("reference,amount,status,created_at")
          .eq("user_id", user.id)
          .eq("purpose", "confam_plan")
          .eq("method", "bank")
          .order("created_at", { ascending: false }),
      ]);
      setRows((enrollments.data ?? []) as unknown as Enrollment[]);
      setTransfers((payments.data ?? []) as unknown as BankPayment[]);
      setLoading(false);
    })();
  }, [user]);

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Confam Health</h1>
          <p className="text-sm text-muted-foreground">Your micro-health cover, plan and renewal dates.</p>
        </div>
        {rows.length > 0 && (
          <Button size="sm" onClick={() => navigate("/dashboard/confam/renew")}>
            Renew cover
          </Button>
        )}
      </div>

      {rows.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-4">
            <ShieldCheck className="w-10 h-10 mx-auto text-primary" />
            <p className="text-muted-foreground">You don't have a Confam Health cover yet.</p>
            <Button onClick={() => navigate("/confam-health")}>View plans</Button>
          </CardContent>
        </Card>
      ) : (
        rows.map((r) => {
          const plan = CONFAM_PLANS.find((p) => p.id === r.billing_cycle);
          const left = daysLeft(r.expires_at);
          return (
            <Card key={r.id}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-lg">
                  Confam Health — {CYCLE_LABEL[r.billing_cycle] ?? r.billing_cycle}
                </CardTitle>
                <Badge variant={r.status === "active" ? "default" : "secondary"}>{r.status}</Badge>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-3 text-sm">
                <div>
                  <p className="text-muted-foreground">Member</p>
                  <p className="font-medium">{r.full_name}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Amount paid</p>
                  <p className="font-medium">₦{Number(r.amount_naira ?? 0).toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Cover starts</p>
                  <p className="font-medium">{fmt(r.activated_at)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Cover ends</p>
                  <p className="font-medium">
                    {fmt(r.expires_at)}
                    {left !== null && r.status === "active" && (
                      <span className={`ml-2 text-xs ${left <= 7 ? "text-destructive" : "text-muted-foreground"}`}>
                        {left > 0 ? `${left} day${left === 1 ? "" : "s"} left` : "expired"}
                      </span>
                    )}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Renewal amount</p>
                  <p className="font-medium">₦{Number(plan?.price ?? r.amount_naira ?? 0).toLocaleString()}</p>
                </div>
                <div className="flex items-end gap-2">
                  <Button size="sm" onClick={() => navigate("/dashboard/confam/renew")}>
                    {r.status === "active" ? "Renew" : "Complete payment"}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate(`/confam-health/bank-transfer?enrollment=${r.id}`)}
                  >
                    Bank transfer
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })
      )}

      {transfers.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Building2 className="w-4 h-4" /> Bank transfers
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {transfers.map((t) => (
              <div
                key={t.reference}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3 text-sm"
              >
                <div>
                  <code className="font-mono text-xs break-all">{t.reference}</code>
                  <p className="text-xs text-muted-foreground">
                    ₦{Number(t.amount).toLocaleString()} · {fmt(t.created_at)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={t.status === "paid" ? "default" : "secondary"} className="gap-1">
                    <Clock className="w-3 h-3" />
                    {t.status}
                  </Badge>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => navigate(`/confam-health/bank-transfer?reference=${encodeURIComponent(t.reference)}`)}
                  >
                    Track
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default DashboardConfam;
