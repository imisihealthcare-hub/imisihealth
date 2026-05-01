import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ShieldCheck, CheckCircle2, Sparkles, Crown, Gem, Users } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type PlanTier = "coral" | "emerald" | "beryl" | "diamond";

interface DotPlan {
  id: PlanTier;
  name: string;
  tagline: string;
  individualPrice: number;
  familyPrice: number; // Family of 6
  icon: typeof ShieldCheck;
  highlights: string[];
  badge?: string;
  accent: string;
}

const plans: DotPlan[] = [
  {
    id: "coral",
    name: "DOT Coral",
    tagline: "Essential cover for everyday care",
    individualPrice: 80640,
    familyPrice: 403200,
    icon: ShieldCheck,
    highlights: [
      "Outpatient & GP consultations",
      "Basic investigations & medications",
      "Pre-existing conditions covered",
      "Telemedicine via DOT app",
      "Maternity covered up to limit",
      "Expert second opinion",
    ],
    accent: "from-rose-500/10 to-rose-500/5 border-rose-200 dark:border-rose-900/40",
  },
  {
    id: "emerald",
    name: "DOT Emerald",
    tagline: "Broader coverage for growing needs",
    individualPrice: 134400,
    familyPrice: 672000,
    icon: Sparkles,
    highlights: [
      "Everything in Coral",
      "Specialist consultations",
      "Higher inpatient limits",
      "Optical & basic dental",
      "Hormonal assay & extra diagnostics",
      "8-week maternity admission",
    ],
    badge: "Most Popular",
    accent: "from-emerald-500/10 to-emerald-500/5 border-emerald-200 dark:border-emerald-900/40",
  },
  {
    id: "beryl",
    name: "DOT Beryl",
    tagline: "Premium care with advanced diagnostics",
    individualPrice: 201600,
    familyPrice: 1008000,
    icon: Gem,
    highlights: [
      "Everything in Emerald",
      "Advanced imaging (CT, MRI, Echo)",
      "Hysteroscopy & extended fertility workup",
      "Higher surgical limits (up to ₦500,000)",
      "Secondary dental care",
      "10-week maternity admission",
    ],
    accent: "from-sky-500/10 to-sky-500/5 border-sky-200 dark:border-sky-900/40",
  },
  {
    id: "diamond",
    name: "DOT Diamond",
    tagline: "Top-tier executive health cover",
    individualPrice: 336000,
    familyPrice: 1680000,
    icon: Crown,
    highlights: [
      "Everything in Beryl",
      "Surgery limit up to ₦1,000,000",
      "PSA, advanced screenings",
      "12-week maternity admission",
      "Employee Assistance Programme",
      "Priority concierge service",
    ],
    badge: "Executive",
    accent: "from-amber-500/10 to-amber-500/5 border-amber-300 dark:border-amber-900/40",
  },
];

const formatNaira = (amount: number) => `₦${amount.toLocaleString()}`;

const DotHmoPlans = () => {
  const { toast } = useToast();
  const [selectedPlan, setSelectedPlan] = useState<DotPlan | null>(null);
  const [coverage, setCoverage] = useState<"individual" | "family">("individual");

  const handleEnroll = (plan: DotPlan) => {
    setSelectedPlan(plan);
  };

  const handleSubmit = () => {
    if (!selectedPlan) return;
    toast({
      title: "Enrollment request received",
      description: `We'll contact you shortly to complete your ${selectedPlan.name} (${coverage}) enrollment.`,
    });
    setSelectedPlan(null);
  };

  return (
    <section className="py-10 md:py-14 border-t border-border/30 bg-gradient-to-b from-background to-muted/30">
      <div className="container mx-auto px-4">
        <div className="text-center max-w-2xl mx-auto mb-8">
          <Badge className="mb-3 bg-primary/10 text-primary border-primary/20 hover:bg-primary/20">
            <ShieldCheck className="w-3 h-3 mr-1" />
            Health Insurance · Powered by DOT HMO
          </Badge>
          <h2 className="text-2xl md:text-4xl font-bold text-foreground mb-3">
            Get covered with DOT HMO health plans
          </h2>
          <p className="text-muted-foreground">
            AI-driven health insurance with no pre-authorization delays, 1000+ hospitals nationwide,
            and 24/7 telemedicine. Choose the plan that fits you or your family.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {plans.map((plan) => {
            const Icon = plan.icon;
            return (
              <Card
                key={plan.id}
                className={`relative overflow-hidden bg-gradient-to-br ${plan.accent} border hover:shadow-lg transition-all flex flex-col`}
              >
                {plan.badge && (
                  <div className="absolute top-3 right-3 z-10">
                    <Badge className="bg-primary text-primary-foreground text-[10px]">
                      {plan.badge}
                    </Badge>
                  </div>
                )}
                <CardHeader className="pb-3">
                  <div className="w-10 h-10 rounded-xl bg-card flex items-center justify-center mb-2 shadow-sm">
                    <Icon className="w-5 h-5 text-primary" />
                  </div>
                  <CardTitle className="text-lg">{plan.name}</CardTitle>
                  <p className="text-xs text-muted-foreground">{plan.tagline}</p>
                </CardHeader>
                <CardContent className="flex flex-col flex-1">
                  <div className="mb-4 space-y-1">
                    <div>
                      <p className="text-2xl font-bold text-foreground">
                        {formatNaira(plan.individualPrice)}
                      </p>
                      <p className="text-[11px] text-muted-foreground">per individual / year</p>
                    </div>
                    <div className="pt-2 border-t border-border/50">
                      <p className="text-sm font-semibold text-foreground">
                        {formatNaira(plan.familyPrice)}
                      </p>
                      <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                        <Users className="w-3 h-3" /> Family of 6 / year
                      </p>
                    </div>
                  </div>

                  <ul className="space-y-1.5 mb-4 flex-1">
                    {plan.highlights.map((h, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 mt-0.5 shrink-0" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>

                  <Button
                    variant="hero"
                    className="w-full rounded-lg mt-auto"
                    onClick={() => handleEnroll(plan)}
                  >
                    Enroll
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <p className="text-center text-xs text-muted-foreground mt-6">
          Pre-existing conditions covered · Ages 0–65 · Flexible pricing for corporates available
        </p>
      </div>

      <Dialog open={!!selectedPlan} onOpenChange={(o) => !o && setSelectedPlan(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Enroll in {selectedPlan?.name}</DialogTitle>
            <DialogDescription>
              Choose your coverage type. Our team will reach out to complete your enrollment.
            </DialogDescription>
          </DialogHeader>

          {selectedPlan && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setCoverage("individual")}
                  className={`p-3 rounded-lg border text-left transition-all ${
                    coverage === "individual"
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/40"
                  }`}
                >
                  <p className="text-xs font-medium text-muted-foreground">Individual</p>
                  <p className="text-lg font-bold text-foreground">
                    {formatNaira(selectedPlan.individualPrice)}
                  </p>
                  <p className="text-[10px] text-muted-foreground">per year</p>
                </button>
                <button
                  onClick={() => setCoverage("family")}
                  className={`p-3 rounded-lg border text-left transition-all ${
                    coverage === "family"
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/40"
                  }`}
                >
                  <p className="text-xs font-medium text-muted-foreground">Family of 6</p>
                  <p className="text-lg font-bold text-foreground">
                    {formatNaira(selectedPlan.familyPrice)}
                  </p>
                  <p className="text-[10px] text-muted-foreground">per year</p>
                </button>
              </div>

              <div className="rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground">
                <p className="font-medium text-foreground mb-1">What you'll get</p>
                <ul className="space-y-1">
                  {selectedPlan.highlights.slice(0, 4).map((h, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3 h-3 text-emerald-500 mt-0.5 shrink-0" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Button variant="hero" className="w-full rounded-lg" onClick={handleSubmit}>
                Confirm Enrollment Request
              </Button>
              <p className="text-[10px] text-muted-foreground text-center">
                By continuing you agree to be contacted by DOT HMO via imisi Health.
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
};

export default DotHmoPlans;
