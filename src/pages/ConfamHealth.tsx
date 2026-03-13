import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ShieldCheck, Heart, Clock, Users, Stethoscope, Pill, FlaskConical, CreditCard, CheckCircle2, Wallet, Loader2, Banknote, Bitcoin } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

type PlanId = "monthly" | "quarterly" | "biannual" | "annual";
type PaymentMethod = "wallet" | "card" | "crypto";

const plans: { id: PlanId; label: string; price: number; period: string; save?: string }[] = [
  { id: "monthly", label: "Monthly", price: 2400, period: "/month" },
  { id: "quarterly", label: "Quarterly", price: 6700, period: "/3 months", save: "Save 7%" },
  { id: "biannual", label: "Biannual", price: 13250, period: "/6 months", save: "Save 8%" },
  { id: "annual", label: "Annual", price: 26400, period: "/year", save: "Save 8%" },
];

const paymentMethods: { id: PaymentMethod; label: string; icon: typeof Wallet; desc: string }[] = [
  { id: "wallet", label: "imisiPay Wallet", icon: Wallet, desc: "Auto-debit from your wallet balance" },
  { id: "card", label: "Bank Card", icon: CreditCard, desc: "Visa, Mastercard, Verve" },
  { id: "crypto", label: "Crypto Wallet", icon: Bitcoin, desc: "Pay with cryptocurrency" },
];

const benefits = [
  { icon: Stethoscope, title: "Unlimited Consultations", description: "Access to verified doctors and specialists without additional charges throughout the year." },
  { icon: Pill, title: "Prescription Coverage", description: "Get essential medications covered under your plan from partnered pharmacies nationwide." },
  { icon: FlaskConical, title: "Lab Tests & Diagnostics", description: "Routine lab tests and basic diagnostic procedures included in your annual coverage." },
  { icon: Heart, title: "Preventive Care", description: "Annual health screenings, check-ups, and wellness programs to keep you healthy." },
  { icon: Clock, title: "No Waiting Period", description: "Your coverage starts immediately — no delays, no exclusions, no complicated onboarding." },
  { icon: Users, title: "Family Add-Ons", description: "Extend coverage to family members at discounted rates with flexible family plans." },
];

const howItWorks = [
  { step: "1", title: "Sign Up", description: "Create your account and complete a simple health profile." },
  { step: "2", title: "Choose a Plan", description: "Pick monthly, quarterly, biannual, or annual — whatever suits you." },
  { step: "3", title: "Get Covered", description: "Instantly access consultations, prescriptions, and lab tests." },
];

const included = [
  "Outpatient consultations",
  "Basic lab tests",
  "Prescription medications",
  "Health screenings",
  "Telemedicine access",
  "Emergency first aid",
  "Health education resources",
  "Interest-free credit facility",
];

async function invokeWallet(action: string, body?: Record<string, unknown>) {
  const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Not authenticated");

  const res = await fetch(
    `https://${projectId}.supabase.co/functions/v1/dot-wallet?action=${action}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: body ? JSON.stringify(body) : undefined,
    }
  );
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

async function invokeFlutterwave(action: string, body?: Record<string, unknown>) {
  const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Not authenticated");

  const res = await fetch(
    `https://${projectId}.supabase.co/functions/v1/flutterwave-pay?action=${action}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: body ? JSON.stringify(body) : undefined,
    }
  );
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

const ConfamHealth = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedPlan, setSelectedPlan] = useState<PlanId>("annual");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("wallet");
  const [showPayDialog, setShowPayDialog] = useState(false);
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [hasWallet, setHasWallet] = useState(false);
  const [loading, setLoading] = useState(false);
  const [paying, setPaying] = useState(false);

  const activePlan = plans.find((p) => p.id === selectedPlan)!;

  useEffect(() => {
    if (user && showPayDialog && paymentMethod === "wallet") {
      setLoading(true);
      invokeWallet("get-wallet")
        .then((data) => {
          if (data.wallet) {
            setWalletBalance(data.wallet.balance ?? 0);
            setHasWallet(true);
          } else {
            setHasWallet(false);
            setWalletBalance(null);
          }
        })
        .catch(() => {
          setHasWallet(false);
          setWalletBalance(null);
        })
        .finally(() => setLoading(false));
    }
  }, [user, showPayDialog, paymentMethod]);

  const handleGetCovered = () => {
    if (!user) {
      navigate("/patient-auth?signup=true");
      return;
    }
    setShowPayDialog(true);
  };

  const handlePurchase = async () => {
    setPaying(true);
    try {
      if (paymentMethod === "wallet") {
        await invokeWallet("pay-insurance", {
          planType: `confam-health-${selectedPlan}`,
          amount: activePlan.price,
        });
        toast({
          title: "🎉 You're Covered!",
          description: `Your Confam Health ${activePlan.label} plan is now active.`,
        });
        setShowPayDialog(false);
      } else {
        // Card or Crypto via Flutterwave
        const payType = paymentMethod === "crypto" ? "crypto" : "card";
        const data = await invokeFlutterwave("initialize", {
          planId: selectedPlan,
          amount: activePlan.price,
          paymentType: payType,
        });
        if (data.paymentLink) {
          window.location.href = data.paymentLink;
        }
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Payment failed";
      toast({ title: "Payment Failed", description: message, variant: "destructive" });
    } finally {
      setPaying(false);
    }
  };

  const canPayWallet = hasWallet && walletBalance !== null && walletBalance >= activePlan.price;

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        {/* Hero */}
        <section className="relative pt-28 md:pt-36 pb-20 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-50 to-emerald-100/50 dark:from-emerald-950/20 dark:to-background" />
          <div className="absolute top-20 right-10 w-80 h-80 bg-emerald-200/30 rounded-full blur-3xl" />
          <div className="absolute bottom-10 left-10 w-60 h-60 bg-primary/5 rounded-full blur-3xl" />

          <div className="container mx-auto px-4 relative z-10">
            <div className="max-w-3xl mx-auto text-center">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-100 dark:bg-emerald-900/30 rounded-full text-emerald-700 dark:text-emerald-300 text-sm font-medium mb-6">
                <ShieldCheck className="w-4 h-4" />
                Micro-Health Insurance
              </div>
              <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-6 leading-tight">
                Quality Healthcare from{" "}
                <span className="text-emerald-600 dark:text-emerald-400">₦2,400/month</span>
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10">
                Confam Health is a micro-health insurance plan designed for everyday Nigerians — affordable, instant, and built for the informal sector. Choose a plan that suits you.
              </p>
              <Button
                size="lg"
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-lg px-8 py-6"
                onClick={handleGetCovered}
              >
                Get Covered Now
              </Button>
            </div>
          </div>
        </section>

        {/* Plan Tiers */}
        <section className="py-16 bg-card border-y border-border/50">
          <div className="container mx-auto px-4">
            <div className="text-center mb-10">
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">Choose Your Plan</h2>
              <p className="text-muted-foreground text-lg">Flexible options to fit your budget</p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 max-w-5xl mx-auto">
              {plans.map((plan) => (
                <Card
                  key={plan.id}
                  className={cn(
                    "cursor-pointer transition-all border-2 hover:shadow-md",
                    selectedPlan === plan.id
                      ? "border-emerald-500 shadow-lg ring-2 ring-emerald-500/20"
                      : "border-border/50"
                  )}
                  onClick={() => setSelectedPlan(plan.id)}
                >
                  <CardContent className="p-6 text-center relative">
                    {plan.save && (
                      <span className="absolute top-3 right-3 text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                        {plan.save}
                      </span>
                    )}
                    <p className="text-sm font-medium text-muted-foreground mb-2">{plan.label}</p>
                    <div className="flex items-baseline justify-center gap-1 mb-1">
                      <span className="text-3xl font-bold text-foreground">₦{plan.price.toLocaleString()}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">{plan.period}</p>
                    {selectedPlan === plan.id && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 mx-auto mt-3" />
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* What's Included */}
            <div className="max-w-2xl mx-auto mt-12">
              <Card className="border-emerald-200 dark:border-emerald-800">
                <CardContent className="p-8">
                  <h3 className="text-lg font-semibold text-foreground mb-4 text-center">What's Included in Every Plan</h3>
                  <ul className="grid sm:grid-cols-2 gap-3">
                    {included.map((item) => (
                      <li key={item} className="flex items-center gap-3 text-muted-foreground">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                        <span className="text-sm">{item}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </div>

            <div className="text-center mt-8">
              <Button
                size="lg"
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-lg px-10 py-6"
                onClick={handleGetCovered}
              >
                Get Covered — ₦{activePlan.price.toLocaleString()}{activePlan.period}
              </Button>
            </div>
          </div>
        </section>

        {/* Benefits */}
        <section id="benefits" className="py-20">
          <div className="container mx-auto px-4">
            <div className="text-center mb-14">
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">Why Choose Confam Health?</h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                Designed for the informal sector — traders, artisans, gig workers, and everyday Nigerians who deserve quality healthcare.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
              {benefits.map((benefit) => (
                <Card key={benefit.title} className="border-border/50 hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="w-12 h-12 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center mb-4">
                      <benefit.icon className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-foreground mb-2">{benefit.title}</h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">{benefit.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="py-20 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="text-center mb-14">
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">Get Started in 3 Steps</h2>
            </div>
            <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
              {howItWorks.map((step) => (
                <div key={step.step} className="text-center">
                  <div className="w-14 h-14 rounded-full bg-emerald-600 text-white text-xl font-bold flex items-center justify-center mx-auto mb-4">
                    {step.step}
                  </div>
                  <h3 className="text-xl font-semibold text-foreground mb-2">{step.title}</h3>
                  <p className="text-muted-foreground">{step.description}</p>
                </div>
              ))}
            </div>
            <div className="text-center mt-12">
              <Button
                size="lg"
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-lg px-10 py-6"
                onClick={handleGetCovered}
              >
                Get Covered Now
              </Button>
            </div>
          </div>
        </section>
      </main>
      <Footer />

      {/* Payment Dialog */}
      <Dialog open={showPayDialog} onOpenChange={setShowPayDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              Subscribe to Confam Health
            </DialogTitle>
            <DialogDescription>
              {activePlan.label} plan — ₦{activePlan.price.toLocaleString()}{activePlan.period}
              {selectedPlan !== "annual" && ". Auto-debit enabled for renewals."}
            </DialogDescription>
          </DialogHeader>

          {/* Plan selector inside dialog */}
          <div className="grid grid-cols-4 gap-2">
            {plans.map((plan) => (
              <button
                key={plan.id}
                onClick={() => setSelectedPlan(plan.id)}
                className={cn(
                  "rounded-lg p-2 text-center border-2 transition-all text-xs",
                  selectedPlan === plan.id
                    ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30"
                    : "border-border hover:border-emerald-300"
                )}
              >
                <span className="block font-semibold text-foreground">₦{plan.price.toLocaleString()}</span>
                <span className="text-muted-foreground">{plan.label}</span>
              </button>
            ))}
          </div>

          {/* Payment Method */}
          <div className="space-y-2">
            <p className="text-sm font-medium text-foreground">Payment Method</p>
            <div className="space-y-2">
              {paymentMethods.map((method) => (
                <button
                  key={method.id}
                  onClick={() => setPaymentMethod(method.id)}
                  className={cn(
                    "w-full flex items-center gap-3 p-3 rounded-lg border-2 transition-all text-left",
                    paymentMethod === method.id
                      ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30"
                      : "border-border hover:border-emerald-300"
                  )}
                >
                  <method.icon className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                  <div>
                    <span className="text-sm font-medium text-foreground">{method.label}</span>
                    <span className="block text-xs text-muted-foreground">{method.desc}</span>
                  </div>
                  {paymentMethod === method.id && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 ml-auto flex-shrink-0" />
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Wallet balance info */}
          {paymentMethod === "wallet" && (
            loading ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
              </div>
            ) : !hasWallet ? (
              <div className="py-4 text-center space-y-3">
                <Wallet className="w-8 h-8 text-muted-foreground mx-auto" />
                <p className="text-sm text-muted-foreground">You don't have an imisiPay wallet yet.</p>
                <Button size="sm" onClick={() => { setShowPayDialog(false); navigate("/wallet"); }}>
                  Create Wallet
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex justify-between items-center p-3 bg-muted/50 rounded-lg">
                  <span className="text-sm text-muted-foreground">Wallet Balance</span>
                  <span className={cn("font-bold", canPayWallet ? "text-emerald-600" : "text-destructive")}>
                    ₦{walletBalance?.toLocaleString()}
                  </span>
                </div>
                {!canPayWallet && (
                  <p className="text-xs text-destructive text-center">
                    Insufficient balance. Please fund your wallet first.
                  </p>
                )}
              </div>
            )
          )}

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowPayDialog(false)}>Cancel</Button>
            <Button
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
              disabled={paying || (paymentMethod === "wallet" && !canPayWallet)}
              onClick={handlePurchase}
            >
              {paying ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Processing...</>
              ) : (
                <><CreditCard className="w-4 h-4 mr-2" />Pay ₦{activePlan.price.toLocaleString()}</>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ConfamHealth;
