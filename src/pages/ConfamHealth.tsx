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
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  ShieldCheck, Heart, Clock, Users, Stethoscope, Pill, FlaskConical,
  CreditCard, CheckCircle2, Wallet, Loader2, Brain, Eye, Ear, Scissors,
  Ambulance, Activity, XCircle, Dumbbell
} from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import DashboardFAB from "@/components/DashboardFAB";

type PlanId = "monthly" | "quarterly" | "biannual" | "annual";
const plans: { id: PlanId; label: string; price: number; period: string; save?: string; overallLimit: string; inpatientDays: string }[] = [
  { id: "monthly", label: "Monthly", price: 2400, period: "/month", overallLimit: "₦33,000", inpatientDays: "Once/month (from 3rd month)" },
  { id: "quarterly", label: "Quarterly", price: 6800, period: "/3 months", save: "Save 6%", overallLimit: "₦100,000", inpatientDays: "2 days/quarter" },
  { id: "biannual", label: "Biannual", price: 13400, period: "/6 months", save: "Save 7%", overallLimit: "₦200,000", inpatientDays: "5 days" },
  { id: "annual", label: "Annual", price: 26400, period: "/year", save: "Save 8%", overallLimit: "₦400,000", inpatientDays: "10 days/year" },
];

const benefitCategories = [
  {
    icon: Stethoscope,
    title: "Outpatient Services",
    items: [
      "Remote care management by Doctors",
      "Virtual review and teleconsultation",
      "Mental Health support and E-Counselling",
      "Face to face counselling",
      "Trauma Support",
      "General Consultation",
      "Multiple Sessions for Specialist Consult (Endocrinologist, Family Physicians, Gynecologists, Ophthalmologists, etc.)",
      "Prescribed Medications",
      "HIV/AIDS — Diagnosis + Treatment at designated centres",
      "TB — Diagnosis + Treatment at designated specialist centres",
      "Expert Second Opinion",
    ],
  },
  {
    icon: Heart,
    title: "Inpatient Services",
    items: [
      "Admissions: General Ward (including feeding)",
      "Nursing care & Consumables",
      "Prescribed medicines and drugs",
    ],
  },
  {
    icon: FlaskConical,
    title: "Diagnostic Services",
    items: [
      "Basic Radiological studies (Plain X-ray & Ultrasonography — abdominal and pelvic)",
      "Basic Laboratory Services — Haematological, Microbiological, Serology & Clinical chemistry investigations",
    ],
  },
  {
    icon: Ambulance,
    title: "Accident & Emergency Care",
    items: [
      "Resuscitative care for accident and emergency cases",
      "Radiology and laboratory investigations for stabilization (possibly ICU care)",
      "Evacuation (Home/Hospital to Hospital & Roadside to Hospital)",
      "Free Uber ride to network hospital (medical emergencies only)",
    ],
  },
  {
    icon: Scissors,
    title: "Surgical Services",
    items: [
      "Minor, Intermediate, and Major Surgeries & Procedures",
      "Anaesthesia, surgical supplies/consumables",
      "Administration of blood or blood products",
      "ENT Surgeries",
    ],
  },
  {
    icon: Pill,
    title: "Dental Services",
    items: [
      "Primary Dental Care — Examination, basic treatment, filling, scaling & polishing",
      "Non-surgical extractions and pain therapy/relief",
      "Secondary Dental Care — Surgical extraction, root canal treatment & orthodontics",
    ],
  },
  {
    icon: Eye,
    title: "Optical Services",
    items: [
      "Primary Eye Care — Consultation, examination, primary infection treatment & medications",
      "Eye testing (Tonometry, Refraction, Fundoscopy, Pachymetry, Slit Lamp)",
      "Biennial Optical Lenses and Frames",
    ],
  },
  {
    icon: Ear,
    title: "ENT Services",
    items: [
      "Treatment of ENT diseases",
      "Removal of foreign bodies",
    ],
  },
  {
    icon: Brain,
    title: "Mental Health Management",
    items: [
      "Employee Assistance Programme (EAP) — Virtual",
    ],
  },
  {
    icon: Dumbbell,
    title: "Physiotherapy",
    items: [
      "1 physiotherapy session included",
    ],
  },
  {
    icon: Activity,
    title: "Annual Wellness Check",
    items: [
      "On-site Health Checks",
      "Health Talks / Education forum or wellness fairs",
      "Blood Pressure Check",
      "BMI Check",
      "Blood Glucose Check",
    ],
  },
];

const exclusions = [
  "Plastic / Cosmetic surgery",
  "Alternative / Unorthodox treatment",
  "Virility enhancing drugs",
  "Herbal drugs, non-prescription drugs, food supplements & experimental drugs",
  "Domiciliary / Hospice care",
  "Joint replacements and prosthetic limbs",
  "Dental prosthesis",
  "Stem cell or bone marrow transplant",
  "Spine Surgery",
  "Hormone replacement therapy",
  "Sleep disorder",
  "Self-inflicted injuries",
  "Treatment of obesity",
  "Sex change surgery",
  "Substance abuse",
  "In-Vitro Fertilization & Fertility Treatment",
  "Injuries inflicted by war or riots",
  "Immunomodulators",
  "Treatment of Epidemic and Pandemic",
  "Speech disorder and therapy",
];

const howItWorks = [
  { step: "1", title: "Sign Up", description: "Create your account and complete a simple health profile." },
  { step: "2", title: "Choose a Plan", description: "Pick monthly, quarterly, biannual, or annual — whatever suits you." },
  { step: "3", title: "Get Covered", description: "Instantly access consultations, prescriptions, lab tests, and more." },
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
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedPlan, setSelectedPlan] = useState<PlanId>("annual");
  const [showPayDialog, setShowPayDialog] = useState(false);
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [hasWallet, setHasWallet] = useState(false);
  const [loading, setLoading] = useState(false);
  const [paying, setPaying] = useState(false);
  const [manualReferralCode, setManualReferralCode] = useState(
    () => localStorage.getItem("confam_referral_code") || ""
  );

  const activePlan = plans.find((p) => p.id === selectedPlan)!;

  // Capture referral code from URL
  useEffect(() => {
    const ref = searchParams.get("ref");
    if (ref) {
      localStorage.setItem("confam_referral_code", ref);
      setManualReferralCode(ref);
    }
  }, [searchParams]);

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
    navigate("/imisipay");
  };

  const handlePurchase = async () => {
    setPaying(true);
    try {
      const referralCode = manualReferralCode.trim() || undefined;
      await invokeWallet("pay-insurance", {
        planType: `confam-health-${selectedPlan}`,
        amount: activePlan.price,
        referralCode,
      });
      // Clear referral code after successful purchase
      localStorage.removeItem("confam_referral_code");
      setManualReferralCode("");
      toast({
        title: "🎉 You're Covered!",
        description: `Your Confam Health ${activePlan.label} plan is now active.`,
      });
      setShowPayDialog(false);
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
        {/* Referral Banner */}
        {manualReferralCode && (
          <div className="sticky top-16 z-40 bg-emerald-600 text-white text-center py-2.5 px-4 text-sm font-medium flex items-center justify-center gap-2 shadow-md">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            Referred by <span className="font-bold tracking-wider">{manualReferralCode}</span> ✓
            <button
              onClick={() => { setManualReferralCode(""); localStorage.removeItem("confam_referral_code"); }}
              className="ml-2 underline underline-offset-2 text-emerald-100 hover:text-white text-xs"
            >
              Remove
            </button>
          </div>
        )}

        {/* Hero */}
        <section className="relative pt-28 md:pt-36 pb-20 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-50 to-emerald-100/50 dark:from-emerald-950/20 dark:to-background" />
          <div className="absolute top-20 right-10 w-80 h-80 bg-emerald-200/30 rounded-full blur-3xl" />
          <div className="absolute bottom-10 left-10 w-60 h-60 bg-primary/5 rounded-full blur-3xl" />

          <div className="container mx-auto px-4 relative z-10">
            <div className="max-w-3xl mx-auto text-center">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-100 dark:bg-emerald-900/30 rounded-full text-emerald-700 dark:text-emerald-300 text-sm font-medium mb-6">
                <ShieldCheck className="w-4 h-4" />
                Micro-Health Insurance — Tier 4 Hospital Access
              </div>
              <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-6 leading-tight">
                Quality Healthcare from{" "}
                <span className="text-emerald-600 dark:text-emerald-400">₦2,400/month</span>
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-4">
                Confam Health is a micro-health insurance plan designed for everyday Nigerians — affordable, instant, and built for the informal sector. Up to <strong className="text-foreground">₦400,000</strong> annual coverage.
              </p>
              <p className="text-sm text-muted-foreground mb-10">
                Covers outpatient care, inpatient admissions, surgeries, diagnostics, dental, optical, mental health, emergency evacuation & more.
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
                    <p className="text-sm text-muted-foreground mb-3">{plan.period}</p>
                    <div className="text-xs space-y-1">
                      <p className="text-emerald-600 dark:text-emerald-400 font-medium">Limit: {plan.overallLimit}</p>
                      <p className="text-muted-foreground">Inpatient: {plan.inpatientDays}</p>
                    </div>
                    {selectedPlan === plan.id && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 mx-auto mt-3" />
                    )}
                  </CardContent>
                </Card>
              ))}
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

        {/* Benefits Breakdown */}
        <section id="benefits" className="py-20">
          <div className="container mx-auto px-4">
            <div className="text-center mb-14">
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">Comprehensive Benefits Package</h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                Every plan includes access to a wide range of healthcare services — from consultations to surgeries, dental care to emergency evacuation.
              </p>
            </div>

            <div className="max-w-4xl mx-auto">
              <Accordion type="multiple" className="space-y-3">
                {benefitCategories.map((category) => (
                  <AccordionItem key={category.title} value={category.title} className="border rounded-lg px-4 bg-card">
                    <AccordionTrigger className="hover:no-underline gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center flex-shrink-0">
                          <category.icon className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                        </div>
                        <span className="font-semibold text-foreground text-left">{category.title}</span>
                        <span className="text-xs text-muted-foreground ml-auto mr-2">{category.items.length} benefit{category.items.length > 1 ? "s" : ""}</span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      <ul className="space-y-2 pl-[52px]">
                        {category.items.map((item) => (
                          <li key={item} className="flex items-start gap-2 text-muted-foreground text-sm">
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          </div>
        </section>

        {/* Exclusions */}
        <section className="py-16 bg-muted/30 border-y border-border/50">
          <div className="container mx-auto px-4">
            <div className="text-center mb-10">
              <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-3">What's Not Covered</h2>
              <p className="text-muted-foreground max-w-xl mx-auto">
                For transparency, the following services are excluded from all Confam Health plans.
              </p>
            </div>
            <div className="max-w-3xl mx-auto">
              <Card className="border-border/50">
                <CardContent className="p-6">
                  <ul className="grid sm:grid-cols-2 gap-2">
                    {exclusions.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-muted-foreground text-sm">
                        <XCircle className="w-4 h-4 text-destructive/60 flex-shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="py-20">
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
              {activePlan.label} plan — ₦{activePlan.price.toLocaleString()}{activePlan.period} (Up to {activePlan.overallLimit} coverage)
              {selectedPlan !== "annual" && ". Auto-debit enabled for renewals."}
            </DialogDescription>
          </DialogHeader>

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

          {loading ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
            </div>
          ) : !hasWallet ? (
            <div className="py-4 text-center space-y-3">
              <Wallet className="w-8 h-8 text-muted-foreground mx-auto" />
              <p className="text-sm text-muted-foreground">You don't have an imisiPay wallet yet.</p>
              <Button size="sm" onClick={() => { setShowPayDialog(false); navigate("/imisipay"); }}>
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
          )}

          {/* Referral Code Input */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Referral Code (optional)</label>
            <input
              type="text"
              value={manualReferralCode}
              onChange={(e) => setManualReferralCode(e.target.value.toUpperCase().slice(0, 20))}
              placeholder="e.g. JOHN-A8XK2"
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm font-mono tracking-wider placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            {manualReferralCode && (
              <p className="text-xs text-emerald-600">Referral code will be applied to your subscription</p>
            )}
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowPayDialog(false)}>Cancel</Button>
            <Button
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
              disabled={paying || !canPayWallet}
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
      <DashboardFAB />
    </div>
  );
};

export default ConfamHealth;
