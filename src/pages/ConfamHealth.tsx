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
import { ShieldCheck, Heart, Clock, Users, Stethoscope, Pill, FlaskConical, CreditCard, CheckCircle2, ArrowRight, Wallet, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

const PLAN_PRICE = 26400;

const benefits = [
  {
    icon: Stethoscope,
    title: "Unlimited Consultations",
    description: "Access to verified doctors and specialists without additional charges throughout the year."
  },
  {
    icon: Pill,
    title: "Prescription Coverage",
    description: "Get essential medications covered under your plan from partnered pharmacies nationwide."
  },
  {
    icon: FlaskConical,
    title: "Lab Tests & Diagnostics",
    description: "Routine lab tests and basic diagnostic procedures included in your annual coverage."
  },
  {
    icon: Heart,
    title: "Preventive Care",
    description: "Annual health screenings, check-ups, and wellness programs to keep you healthy."
  },
  {
    icon: Clock,
    title: "No Waiting Period",
    description: "Your coverage starts immediately — no delays, no exclusions, no complicated onboarding."
  },
  {
    icon: Users,
    title: "Family Add-Ons",
    description: "Extend coverage to family members at discounted rates with flexible family plans."
  },
];

const howItWorks = [
  { step: "1", title: "Sign Up", description: "Create your account and complete a simple health profile." },
  { step: "2", title: "Pay ₦26,400", description: "Make a one-time annual payment — that's just ₦2,200/month." },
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

const ConfamHealth = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [showPayDialog, setShowPayDialog] = useState(false);
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [hasWallet, setHasWallet] = useState(false);
  const [loading, setLoading] = useState(false);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    if (user && showPayDialog) {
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
  }, [user, showPayDialog]);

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
      await invokeWallet("pay-insurance", { planType: "confam-health-annual", amount: PLAN_PRICE });
      toast({
        title: "🎉 You're Covered!",
        description: "Your Confam Health plan is now active. Welcome to better healthcare.",
      });
      setShowPayDialog(false);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Payment failed";
      toast({ title: "Payment Failed", description: message, variant: "destructive" });
    } finally {
      setPaying(false);
    }
  };

  const canPay = hasWallet && walletBalance !== null && walletBalance >= PLAN_PRICE;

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
                Quality Healthcare for Just{" "}
                <span className="text-emerald-600 dark:text-emerald-400">₦26,400/year</span>
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10">
                Confam Health is a micro-health insurance plan designed for everyday Nigerians — affordable, instant, and built for the informal sector with an interest-free credit facility.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button
                  size="lg"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-lg px-8 py-6"
                  onClick={handleGetCovered}
                >
                  <Wallet className="w-5 h-5 mr-2" />
                  Pay with imisiPay
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="border-emerald-300 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-700 dark:text-emerald-300 dark:hover:bg-emerald-900/20 text-lg px-8 py-6"
                  onClick={() => {
                    document.getElementById("benefits")?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  See Benefits
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing Highlight */}
        <section className="py-16 bg-card border-y border-border/50">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto">
              <Card className="border-emerald-200 dark:border-emerald-800 shadow-lg overflow-hidden">
                <CardContent className="p-0">
                  <div className="grid md:grid-cols-2">
                    <div className="p-8 md:p-10 bg-emerald-600 text-white flex flex-col justify-center">
                      <p className="text-emerald-100 font-medium mb-2">Annual Plan</p>
                      <div className="flex items-baseline gap-1 mb-2">
                        <span className="text-5xl font-bold">₦26,400</span>
                        <span className="text-emerald-200">/year</span>
                      </div>
                      <p className="text-emerald-100 text-lg">That's just ₦2,200/month</p>
                      <div className="mt-6 flex items-center gap-2 text-emerald-100">
                        <CreditCard className="w-5 h-5" />
                        <span>Interest-free credit available</span>
                      </div>
                      <Button
                        className="mt-6 bg-white text-emerald-700 hover:bg-emerald-50 font-semibold"
                        onClick={handleGetCovered}
                      >
                        <Wallet className="w-4 h-4 mr-2" />
                        Pay with imisiPay
                      </Button>
                    </div>
                    <div className="p-8 md:p-10">
                      <h3 className="text-lg font-semibold text-foreground mb-4">What's Included</h3>
                      <ul className="space-y-3">
                        {included.map((item) => (
                          <li key={item} className="flex items-center gap-3 text-muted-foreground">
                            <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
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
                <Wallet className="w-5 h-5 mr-2" />
                Pay with imisiPay
              </Button>
            </div>
          </div>
        </section>
      </main>
      <Footer />

      {/* Payment Dialog */}
      <Dialog open={showPayDialog} onOpenChange={setShowPayDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              Purchase Confam Health Plan
            </DialogTitle>
            <DialogDescription>
              Pay ₦{PLAN_PRICE.toLocaleString()} from your imisiPay wallet to activate your annual health insurance.
            </DialogDescription>
          </DialogHeader>

          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : !hasWallet ? (
            <div className="py-6 text-center space-y-4">
              <Wallet className="w-10 h-10 text-muted-foreground mx-auto" />
              <p className="text-muted-foreground">You don't have an imisiPay wallet yet.</p>
              <Button onClick={() => { setShowPayDialog(false); navigate("/wallet"); }}>
                Create Wallet
              </Button>
            </div>
          ) : (
            <div className="space-y-4 py-2">
              <div className="flex justify-between items-center p-4 bg-muted/50 rounded-lg">
                <span className="text-sm text-muted-foreground">Wallet Balance</span>
                <span className={`font-bold text-lg ${canPay ? "text-emerald-600" : "text-destructive"}`}>
                  ₦{walletBalance?.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between items-center p-4 bg-muted/50 rounded-lg">
                <span className="text-sm text-muted-foreground">Plan Cost</span>
                <span className="font-bold text-lg text-foreground">₦{PLAN_PRICE.toLocaleString()}</span>
              </div>
              {!canPay && (
                <p className="text-sm text-destructive text-center">
                  Insufficient balance. Please fund your wallet first.
                </p>
              )}
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowPayDialog(false)}>Cancel</Button>
            {hasWallet && (
              <Button
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
                disabled={!canPay || paying}
                onClick={handlePurchase}
              >
                {paying ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CreditCard className="w-4 h-4 mr-2" />}
                {paying ? "Processing..." : `Pay ₦${PLAN_PRICE.toLocaleString()}`}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ConfamHealth;
