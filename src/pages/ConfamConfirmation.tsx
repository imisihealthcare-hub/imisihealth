import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { CheckCircle2, Loader2, Clock, AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { CONFAM_PLANS, CYCLE_LABELS, type BillingCycle } from "@/data/confamPlans";

const BRAND = "#19006C";
const naira = (n: number) => `₦${Number(n).toLocaleString()}`;
const fmtDate = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" }) : "—";

type Enrollment = {
  id: string;
  full_name: string;
  email: string;
  billing_cycle: BillingCycle;
  amount_naira: number;
  status: string;
  activated_at: string | null;
  expires_at: string | null;
  payment_reference: string | null;
};

const ConfamConfirmation = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const reference = params.get("reference") ?? params.get("trxref");
  const enrollmentId = params.get("enrollment");

  const [loading, setLoading] = useState(true);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [status, setStatus] = useState<"pending" | "paid" | "failed">("pending");

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      // 1. Verify the card transaction with the gateway (idempotent, also fulfills).
      if (reference) {
        try {
          const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
          const session = (await supabase.auth.getSession()).data.session;
          await fetch(`https://${projectId}.supabase.co/functions/v1/paystack-pay?action=verify`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${session?.access_token ?? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
              apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
            },
            body: JSON.stringify({ reference }),
          });
        } catch {
          /* verification is best-effort; the webhook also fulfills */
        }
      }

      // 2. Read the enrollment record.
      let query = supabase
        .from("confam_enrollments" as any)
        .select("id, full_name, email, billing_cycle, amount_naira, status, activated_at, expires_at, payment_reference");

      query = enrollmentId
        ? query.eq("id", enrollmentId)
        : query.eq("payment_reference", reference ?? "__none__");

      const { data } = await query.order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (cancelled) return;

      const row = data as unknown as Enrollment | null;
      setEnrollment(row);
      setStatus(row?.status === "active" ? "paid" : "pending");
      setLoading(false);
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [reference, enrollmentId]);

  const plan = CONFAM_PLANS.find((p) => p.id === enrollment?.billing_cycle);

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Enrollment confirmation — Confam Health | imisi Health"
        description="Your Confam Health enrollment confirmation: plan, amount paid and the date your cover starts."
        path="/confam-health/confirmation"
      />
      <Header />

      <main className="container mx-auto px-4 py-14 max-w-2xl">
        {loading ? (
          <div className="flex flex-col items-center gap-3 py-24 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin" />
            <p className="text-sm">Confirming your payment…</p>
          </div>
        ) : !enrollment ? (
          <Card>
            <CardContent className="p-8 text-center space-y-4">
              <AlertTriangle className="w-12 h-12 mx-auto text-amber-500" />
              <h1 className="text-xl font-bold">We couldn't find this enrollment</h1>
              <p className="text-sm text-muted-foreground">
                If you were charged, your cover will still be activated automatically. Contact support with your payment
                reference {reference ? <span className="font-mono">{reference}</span> : null} if you need help.
              </p>
              <Button onClick={() => navigate("/confam-health")}>Back to Confam Health</Button>
            </CardContent>
          </Card>
        ) : (
          <Card className="overflow-hidden">
            <div className="p-8 text-center text-white" style={{ backgroundColor: BRAND }}>
              {status === "paid" ? (
                <>
                  <CheckCircle2 className="w-14 h-14 mx-auto mb-3" style={{ color: "#FFC94A" }} />
                  <h1 className="text-2xl md:text-3xl font-bold">Your Confam Health cover is active</h1>
                  <p className="text-white/80 mt-2 text-sm">
                    Welcome {enrollment.full_name.split(" ")[0]} — a confirmation has been sent to {enrollment.email}.
                  </p>
                </>
              ) : (
                <>
                  <Clock className="w-14 h-14 mx-auto mb-3" style={{ color: "#FFC94A" }} />
                  <h1 className="text-2xl md:text-3xl font-bold">Payment pending confirmation</h1>
                  <p className="text-white/80 mt-2 text-sm">
                    We've recorded your enrollment. Your cover activates the moment your payment is confirmed.
                  </p>
                </>
              )}
            </div>

            <CardContent className="p-6 md:p-8 space-y-5">
              <dl className="space-y-4 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">Plan</dt>
                  <dd className="font-semibold text-right">
                    Confam Health · {CYCLE_LABELS[enrollment.billing_cycle] ?? enrollment.billing_cycle}
                  </dd>
                </div>
                <Separator />
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">Amount paid</dt>
                  <dd className="font-bold text-lg" style={{ color: BRAND }}>{naira(enrollment.amount_naira)}</dd>
                </div>
                <Separator />
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">Cover start date</dt>
                  <dd className="font-semibold text-right">
                    {status === "paid" ? fmtDate(enrollment.activated_at) : "On payment confirmation"}
                  </dd>
                </div>
                {enrollment.expires_at && (
                  <>
                    <Separator />
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-muted-foreground">Cover renews / ends</dt>
                      <dd className="font-semibold text-right">{fmtDate(enrollment.expires_at)}</dd>
                    </div>
                  </>
                )}
                {plan && (
                  <>
                    <Separator />
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-muted-foreground">Cover limit</dt>
                      <dd className="font-semibold text-right">{naira(plan.coverLimit)}</dd>
                    </div>
                  </>
                )}
                {enrollment.payment_reference && (
                  <>
                    <Separator />
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-muted-foreground">Payment reference</dt>
                      <dd className="font-mono text-xs break-all text-right">{enrollment.payment_reference}</dd>
                    </div>
                  </>
                )}
              </dl>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <Button className="flex-1 text-white" style={{ backgroundColor: BRAND }} onClick={() => navigate("/dashboard")}>
                  Go to my dashboard
                </Button>
                <Button variant="outline" className="flex-1" asChild>
                  <Link to="/confam-health">View plan details</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default ConfamConfirmation;
