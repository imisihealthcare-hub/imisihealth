import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, ShieldCheck } from "lucide-react";

interface Enrollment {
  id: string;
  full_name: string;
  billing_cycle: string;
  amount_naira: number;
  status: string;
  activated_at: string | null;
  expires_at: string | null;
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

const DashboardConfam = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<Enrollment[]>([]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from("confam_enrollments" as any)
        .select("id,full_name,billing_cycle,amount_naira,status,activated_at,expires_at,created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      setRows((data ?? []) as unknown as Enrollment[]);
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
      <div>
        <h1 className="text-2xl font-bold text-foreground">Confam Health</h1>
        <p className="text-sm text-muted-foreground">Your micro-health cover, plan and renewal dates.</p>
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
        rows.map((r) => (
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
                <p className="text-muted-foreground">Amount</p>
                <p className="font-medium">₦{Number(r.amount_naira ?? 0).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Cover starts</p>
                <p className="font-medium">{fmt(r.activated_at)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Cover ends</p>
                <p className="font-medium">{fmt(r.expires_at)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Enrolled on</p>
                <p className="font-medium">{fmt(r.created_at)}</p>
              </div>
              <div className="flex items-end">
                <Button variant="outline" size="sm" onClick={() => navigate("/confam-health")}>
                  {r.status === "active" ? "Renew early" : "Complete enrollment"}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
};

export default DashboardConfam;
