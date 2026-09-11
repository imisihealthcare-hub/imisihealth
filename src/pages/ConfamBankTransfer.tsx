import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Building2, CheckCircle2, Clock, Copy, Loader2, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { CONFAM_PLANS, type BillingCycle } from "@/data/confamPlans";

const BRAND = "#19006C";
const naira = (n: number) => `₦${Number(n).toLocaleString()}`;

const COMPANY_BANK = {
  name: "imisi HealthCARE LTD",
  number: "1006790022",
  bank: "DOT Microfinance Bank",
};

type Enrollment = {
  id: string;
  full_name: string;
  billing_cycle: BillingCycle;
  amount_naira: number;
  status: string;
  payment_reference: string | null;
};

const ConfamBankTransfer = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();

  const enrollmentId = params.get("enrollment");
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [reference, setReference] = useState<string | null>(params.get("reference"));
  const [paymentStatus, setPaymentStatus] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const plan = CONFAM_PLANS.find((p) => p.id === enrollment?.billing_cycle);
  const amount = enrollment?.amount_naira ?? plan?.price ?? 0;

  const loadStatus = useCallback(async (ref: string) => {
    const { data } = await supabase
      .from("payments")
      .select("status")
      .eq("reference", ref)
      .maybeSingle();
    setPaymentStatus((data as { status?: string } | null)?.status ?? "pending");
  }, []);

  useEffect(() => {
    (async () => {
      if (!enrollmentId) {
        setLoading(false);
        return;
      }
      const { data } = await supabase
        .from("confam_enrollments" as any)
        .select("id,full_name,billing_cycle,amount_naira,status,payment_reference")
        .eq("id", enrollmentId)
        .maybeSingle();
      const row = data as unknown as Enrollment | null;
      setEnrollment(row);
      const existing = params.get("reference") ?? row?.payment_reference ?? null;
      if (existing) {
        setReference(existing);
        await loadStatus(existing);
      }
      setLoading(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enrollmentId]);

  // Poll while awaiting the transfer
  useEffect(() => {
    if (!reference || paymentStatus === "paid") return;
    const t = setInterval(() => loadStatus(reference), 20000);
    return () => clearInterval(t);
  }, [reference, paymentStatus, loadStatus]);

  const requestReference = async () => {
    if (!user) {
      toast({ title: "Sign in required", description: "Please sign in to request transfer details.", variant: "destructive" });
      navigate("/patient-auth");
      return;
    }
    setWorking(true);
    try {
      const ref = `IMS-CONFAM-${crypto.randomUUID().slice(0, 8)}${Date.now().toString(36).slice(-4)}`;
      const { error } = await supabase.from("payments").insert([
        {
          user_id: user.id,
          reference: ref,
          purpose: "confam_plan",
          amount,
          currency: "NGN",
          method: "bank",
          provider: "dot_bank",
          status: "pending",
          related_entity_type: "confam_plan",
          related_entity_id: enrollmentId ?? null,
          metadata: { billing_cycle: enrollment?.billing_cycle ?? null } as any,
        },
      ]);
      if (error) throw error;
      if (enrollmentId) {
        await supabase
          .from("confam_enrollments" as any)
          .update({ payment_reference: ref })
          .eq("id", enrollmentId);
      }
      setReference(ref);
      setPaymentStatus("pending");
    } catch (e: any) {
      toast({ title: "Could not create reference", description: e.message, variant: "destructive" });
    } finally {
      setWorking(false);
    }
  };

  const copy = async (value: string) => {
    await navigator.clipboard.writeText(value);
    setCopied(value);
    setTimeout(() => setCopied(null), 1500);
  };

  const paid = paymentStatus === "paid";

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Confam Health bank transfer | imisi Health"
        description="Get your imisi Health bank transfer details and track your Confam Health payment reference until your cover is activated."
        path="/confam-health/bank-transfer"
      />
      <Header />

      <main className="container mx-auto px-4 py-12 md:py-16 max-w-2xl">
        <h1 className="text-2xl md:text-3xl font-bold mb-2">Pay by bank transfer</h1>
        <p className="text-muted-foreground mb-8">
          Transfer the exact amount using the reference below. Your cover activates automatically once the
          transfer is confirmed.
        </p>

        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : (
          <Card>
            <CardContent className="pt-6 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Amount to transfer</p>
                  <p className="text-3xl font-bold" style={{ color: BRAND }}>{naira(amount)}</p>
                  {plan && <p className="text-xs text-muted-foreground">{plan.label} Confam Health plan</p>}
                </div>
                {reference && (
                  <Badge variant={paid ? "default" : "secondary"} className="gap-1">
                    {paid ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                    {paid ? "Payment received" : "Awaiting transfer"}
                  </Badge>
                )}
              </div>

              {!reference ? (
                <Button className="w-full" onClick={requestReference} disabled={working || amount <= 0}>
                  {working ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Building2 className="w-4 h-4 mr-2" />}
                  Request transfer details
                </Button>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-3">
                    <div>
                      <p className="text-xs text-muted-foreground">Account name</p>
                      <p className="font-semibold">{COMPANY_BANK.name}</p>
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs text-muted-foreground">Account number</p>
                        <p className="font-mono text-lg font-bold tracking-wider">{COMPANY_BANK.number}</p>
                      </div>
                      <Button size="sm" variant="ghost" onClick={() => copy(COMPANY_BANK.number)}>
                        {copied === COMPANY_BANK.number ? <CheckCircle2 className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                      </Button>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Bank</p>
                      <p className="font-semibold">{COMPANY_BANK.bank}</p>
                    </div>
                  </div>

                  <div className="rounded-md border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-3">
                    <p className="text-xs text-amber-900 dark:text-amber-200">
                      <strong>Important:</strong> put this reference in the transfer narration so we can match your payment.
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <code className="font-mono text-sm font-bold text-amber-900 dark:text-amber-200 break-all">{reference}</code>
                      <Button size="sm" variant="ghost" onClick={() => copy(reference)}>
                        {copied === reference ? <CheckCircle2 className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                      </Button>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <Button variant="outline" className="flex-1" onClick={() => loadStatus(reference)}>
                      <RefreshCw className="w-4 h-4 mr-2" />
                      Check payment status
                    </Button>
                    <Button asChild className="flex-1">
                      <Link to="/dashboard/confam">Track in my dashboard</Link>
                    </Button>
                  </div>

                  <p className="text-xs text-muted-foreground text-center">
                    {paid
                      ? "Payment confirmed — your Confam Health cover is active."
                      : "We check for your transfer automatically. This page refreshes the status every 20 seconds."}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default ConfamBankTransfer;
