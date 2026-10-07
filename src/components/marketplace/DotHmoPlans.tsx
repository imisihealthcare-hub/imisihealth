import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  Crown,
  Gem,
  Users,
  Loader2,
  Copy,
  ArrowLeft,
  Building2,
  MessageCircle,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import dotHmoLogoAsset from "@/assets/dot-hmo-logo.webp.asset.json";

type PlanTier = "coral" | "emerald" | "beryl" | "diamond";
type CoverageType = "individual" | "family";
type Step = "coverage" | "details" | "payment" | "success";

interface DotPlan {
  id: PlanTier;
  name: string;
  tagline: string;
  individualPrice: number;
  familyPrice: number;
  icon: typeof ShieldCheck;
  highlights: string[];
  badge?: string;
  accent: string;
}

const plans: DotPlan[] = [
  {
    id: "coral",
    name: "Coral",
    tagline: "Essential cover for everyday care",
    individualPrice: 80640,
    familyPrice: 403200,
    icon: ShieldCheck,
    highlights: [
      "Outpatient & GP consultations",
      "Basic investigations & medications",
      "Pre-existing conditions covered",
      "Telemedicine via the imisi app",
      "Maternity covered up to limit",
      "Expert second opinion",
    ],
    accent: "from-rose-500/10 to-rose-500/5 border-rose-200 dark:border-rose-900/40",
  },
  {
    id: "emerald",
    name: "Emerald",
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
    name: "Beryl",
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
    name: "Diamond",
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

const NIGERIAN_STATES = [
  "Abia","Adamawa","Akwa Ibom","Anambra","Bauchi","Bayelsa","Benue","Borno",
  "Cross River","Delta","Ebonyi","Edo","Ekiti","Enugu","FCT","Gombe","Imo",
  "Jigawa","Kaduna","Kano","Katsina","Kebbi","Kogi","Kwara","Lagos","Nasarawa",
  "Niger","Ogun","Ondo","Osun","Oyo","Plateau","Rivers","Sokoto","Taraba",
  "Yobe","Zamfara",
];

const formatNaira = (amount: number) => `₦${amount.toLocaleString()}`;

interface FormData {
  surname: string;
  first_name: string;
  other_name: string;
  gender: "" | "male" | "female" | "other";
  date_of_birth: string;
  nin: string;
  phone_number: string;
  email: string;
  address: string;
  city: string;
  state: string;
  referral_code: string;
}

const initialForm: FormData = {
  surname: "",
  first_name: "",
  other_name: "",
  gender: "",
  date_of_birth: "",
  nin: "",
  phone_number: "",
  email: "",
  address: "",
  city: "",
  state: "",
  referral_code: "",
};

const DotHmoPlans = () => {
  const { toast } = useToast();
  const [selectedPlan, setSelectedPlan] = useState<DotPlan | null>(null);
  const [coverage, setCoverage] = useState<CoverageType>("individual");
  const [step, setStep] = useState<Step>("coverage");
  const [form, setForm] = useState<FormData>(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [enrollmentId, setEnrollmentId] = useState<string | null>(null);
  const [paymentInstructions, setPaymentInstructions] = useState<{
    bank_name: string;
    account_name: string;
    account_number: string;
    reference: string;
    amount: number;
  } | null>(null);

  const openEnroll = (plan: DotPlan) => {
    setSelectedPlan(plan);
    setCoverage("individual");
    setStep("coverage");
    setForm(initialForm);
    setEnrollmentId(null);
    setPaymentInstructions(null);
  };

  const closeDialog = () => {
    setSelectedPlan(null);
    setStep("coverage");
    setForm(initialForm);
  };

  const updateField = <K extends keyof FormData>(key: K, value: FormData[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const validateDetails = (): string | null => {
    if (!form.surname.trim()) return "Surname is required";
    if (!form.first_name.trim()) return "First name is required";
    if (!form.gender) return "Gender is required";
    if (!form.date_of_birth) return "Date of birth is required";
    if (!/^\d{11}$/.test(form.nin.trim())) return "NIN must be exactly 11 digits";
    if (!/^[\d+\s-]{7,20}$/.test(form.phone_number.trim())) return "Enter a valid phone number";
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) return "Enter a valid email";
    if (!form.address.trim()) return "Address is required";
    if (!form.city.trim()) return "City is required";
    if (!form.state) return "State is required";
    return null;
  };

  const handleSubmitDetails = async () => {
    if (!selectedPlan) return;
    const err = validateDetails();
    if (err) {
      toast({ title: "Please complete the form", description: err, variant: "destructive" });
      return;
    }

    setSubmitting(true);
    try {
      const amount = coverage === "individual" ? selectedPlan.individualPrice : selectedPlan.familyPrice;
      const { data, error } = await supabase.functions.invoke("dot-hmo-enrollment", {
        body: {
          action: "submit",
          surname: form.surname.trim(),
          first_name: form.first_name.trim(),
          other_name: form.other_name.trim() || null,
          gender: form.gender,
          date_of_birth: form.date_of_birth,
          nin: form.nin.trim(),
          phone_number: form.phone_number.trim(),
          email: form.email.trim(),
          address: form.address.trim(),
          city: form.city.trim(),
          state: form.state,
          plan: selectedPlan.id,
          coverage,
          amount_naira: amount,
          referral_code: form.referral_code.trim().toUpperCase() || null,
        },
      });

      if (error || !data?.ok) {
        const msg = data?.error || error?.message || "Could not submit enrollment";
        throw new Error(msg);
      }

      setEnrollmentId(data.enrollment.id);
      setPaymentInstructions(data.payment_instructions);
      setStep("payment");
    } catch (e: any) {
      toast({
        title: "Enrollment failed",
        description: e.message || "Please try again",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: `${label} copied`, description: text });
  };

  const handleConfirmTransfer = () => {
    setStep("success");
  };

  const currentAmount =
    selectedPlan && (coverage === "individual" ? selectedPlan.individualPrice : selectedPlan.familyPrice);

  return (
    <section className="py-10 md:py-14 border-t border-border/30 bg-gradient-to-b from-background to-muted/30">
      <div className="container mx-auto px-4">
        <div className="text-center max-w-2xl mx-auto mb-8">
          <img
            src={dotHmoLogoAsset.url}
            alt="DOT HMO"
            className="h-14 md:h-16 w-auto max-w-[220px] object-contain mx-auto mb-4"
          />
          <Badge className="mb-3 bg-primary/10 text-primary border-primary/20 hover:bg-primary/20">
            <ShieldCheck className="w-3 h-3 mr-1" />
            Health Insurance
          </Badge>
          <h2 className="text-2xl md:text-4xl font-bold text-foreground mb-3">
            Get covered with DOT HMO plans
          </h2>
          <p className="text-muted-foreground">
            Explore DOT HMO health insurance with no pre-authorization delays, 1000+ hospitals nationwide,
            and 24/7 telemedicine. Choose the DOT HMO plan that fits you or your family.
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
                  <CardTitle className="text-lg">DOT HMO {plan.name}</CardTitle>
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
                    onClick={() => openEnroll(plan)}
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

      <Dialog open={!!selectedPlan} onOpenChange={(o) => !o && closeDialog()}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <img
              src={dotHmoLogoAsset.url}
              alt="DOT HMO"
              className="h-9 w-auto max-w-[150px] object-contain mb-1"
            />
            <DialogTitle className="flex items-center gap-2">
              {step !== "coverage" && step !== "success" && (
                <button
                  onClick={() => setStep(step === "details" ? "coverage" : "details")}
                  className="text-muted-foreground hover:text-foreground"
                  aria-label="Back"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}
              {step === "success" ? "Enrollment submitted" : `Enroll in DOT HMO ${selectedPlan?.name}`}
            </DialogTitle>
            <DialogDescription>
              {step === "coverage" && "Choose your coverage type to begin enrollment."}
              {step === "details" && "Provide your details for plan registration."}
              {step === "payment" && "Pay via bank transfer to activate your plan."}
              {step === "success" && "We'll email and message you on WhatsApp once payment is confirmed."}
            </DialogDescription>
          </DialogHeader>

          {/* STEP 1: COVERAGE */}
          {selectedPlan && step === "coverage" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setCoverage("individual")}
                  className={`p-3 rounded-lg border text-left transition-all ${
                    coverage === "individual" ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"
                  }`}
                >
                  <p className="text-xs font-medium text-muted-foreground">Individual</p>
                  <p className="text-lg font-bold text-foreground">{formatNaira(selectedPlan.individualPrice)}</p>
                  <p className="text-[10px] text-muted-foreground">per year</p>
                </button>
                <button
                  onClick={() => setCoverage("family")}
                  className={`p-3 rounded-lg border text-left transition-all ${
                    coverage === "family" ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"
                  }`}
                >
                  <p className="text-xs font-medium text-muted-foreground">Family of 6</p>
                  <p className="text-lg font-bold text-foreground">{formatNaira(selectedPlan.familyPrice)}</p>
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

              <Button variant="hero" className="w-full rounded-lg" onClick={() => setStep("details")}>
                Continue
              </Button>
            </div>
          )}

          {/* STEP 2: DETAILS */}
          {selectedPlan && step === "details" && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="surname">Surname *</Label>
                  <Input id="surname" value={form.surname} onChange={(e) => updateField("surname", e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="first_name">First name *</Label>
                  <Input id="first_name" value={form.first_name} onChange={(e) => updateField("first_name", e.target.value)} />
                </div>
              </div>
              <div>
                <Label htmlFor="other_name">Other name</Label>
                <Input id="other_name" value={form.other_name} onChange={(e) => updateField("other_name", e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="gender">Gender *</Label>
                  <Select value={form.gender} onValueChange={(v) => updateField("gender", v as FormData["gender"])}>
                    <SelectTrigger id="gender"><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="dob">Date of birth *</Label>
                  <Input id="dob" type="date" value={form.date_of_birth} onChange={(e) => updateField("date_of_birth", e.target.value)} />
                </div>
              </div>
              <div>
                <Label htmlFor="nin">NIN * <span className="text-[10px] text-muted-foreground">(11 digits)</span></Label>
                <Input id="nin" inputMode="numeric" maxLength={11} value={form.nin} onChange={(e) => updateField("nin", e.target.value.replace(/\D/g, ""))} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="phone">Phone *</Label>
                  <Input id="phone" type="tel" placeholder="+234..." value={form.phone_number} onChange={(e) => updateField("phone_number", e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="email">Email *</Label>
                  <Input id="email" type="email" value={form.email} onChange={(e) => updateField("email", e.target.value)} />
                </div>
              </div>
              <div>
                <Label htmlFor="address">Address *</Label>
                <Textarea id="address" rows={2} value={form.address} onChange={(e) => updateField("address", e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="city">City *</Label>
                  <Input id="city" value={form.city} onChange={(e) => updateField("city", e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="state">State *</Label>
                  <Select value={form.state} onValueChange={(v) => updateField("state", v)}>
                    <SelectTrigger id="state"><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent className="max-h-60">
                      {NIGERIAN_STATES.map((s) => (
                        <SelectItem key={s} value={s}>{s}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="referral_code">Referral code <span className="text-[10px] text-muted-foreground">(optional)</span></Label>
                <Input
                  id="referral_code"
                  placeholder="Enter referral code if you have one"
                  value={form.referral_code}
                  maxLength={32}
                  onChange={(e) => updateField("referral_code", e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ""))}
                />
              </div>

              <div className="rounded-lg bg-primary/5 border border-primary/20 p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">{selectedPlan.name} · {coverage === "family" ? "Family of 6" : "Individual"}</span>
                  <span className="font-bold text-foreground">{formatNaira(currentAmount!)}</span>
                </div>
              </div>

              <Button
                variant="hero"
                className="w-full rounded-lg"
                onClick={handleSubmitDetails}
                disabled={submitting}
              >
                {submitting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Submitting...</> : "Continue to Payment"}
              </Button>
            </div>
          )}

          {/* STEP 3: PAYMENT */}
          {selectedPlan && step === "payment" && paymentInstructions && (
            <div className="space-y-4">
              <div className="rounded-lg bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20 p-4">
                <p className="text-xs text-muted-foreground mb-1">Amount to pay</p>
                <p className="text-3xl font-bold text-foreground">{formatNaira(paymentInstructions.amount)}</p>
                <p className="text-xs text-muted-foreground mt-1">{selectedPlan.name} · {coverage === "family" ? "Family of 6" : "Individual"}</p>
              </div>

              <div className="rounded-lg border border-border bg-card p-4 space-y-3">
                <div className="flex items-center gap-2 mb-1">
                  <Building2 className="w-4 h-4 text-primary" />
                  <p className="text-sm font-semibold">Bank transfer details</p>
                </div>
                {[
                  { label: "Bank name", value: paymentInstructions.bank_name },
                  { label: "Account name", value: paymentInstructions.account_name },
                  { label: "Account number", value: paymentInstructions.account_number },
                  { label: "Reference (use this!)", value: paymentInstructions.reference },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[10px] text-muted-foreground">{row.label}</p>
                      <p className="text-sm font-medium text-foreground truncate">{row.value}</p>
                    </div>
                    <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => copyToClipboard(row.value, row.label)}>
                      <Copy className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                ))}
              </div>

              <div className="rounded-lg bg-amber-500/10 border border-amber-500/30 p-3 text-xs text-foreground">
                <p className="font-semibold mb-1">Important</p>
                <p className="text-muted-foreground">
                  Use the reference above when transferring. Once payment is received in our imisi Health bank account, you'll get a welcome email and WhatsApp message confirming your plan is active.
                </p>
              </div>

              <Button variant="hero" className="w-full rounded-lg" onClick={handleConfirmTransfer}>
                I've made the transfer
              </Button>
              <p className="text-[10px] text-muted-foreground text-center">
                Confirmation typically arrives within 30 minutes during business hours.
              </p>
            </div>
          )}

          {/* STEP 4: SUCCESS */}
          {selectedPlan && step === "success" && (
            <div className="space-y-4 text-center py-2">
              <div className="w-16 h-16 mx-auto rounded-full bg-emerald-500/10 flex items-center justify-center">
                <CheckCircle2 className="w-9 h-9 text-emerald-500" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-foreground">Thanks, {form.first_name}!</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  We're verifying your payment. As soon as it lands in the imisi Health bank account, you'll receive:
                </p>
              </div>
              <div className="text-left rounded-lg bg-muted/40 p-3 space-y-2">
                <div className="flex items-start gap-2 text-sm">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                  <span>A welcome email at <strong>{form.email}</strong></span>
                </div>
                <div className="flex items-start gap-2 text-sm">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                  <span>A WhatsApp onboarding message at <strong>{form.phone_number}</strong></span>
                </div>
                <div className="flex items-start gap-2 text-sm">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                  <span>Your health plan ID and access to 1000+ hospitals</span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Reference: <code className="px-1 py-0.5 bg-muted rounded">{enrollmentId}</code>
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1 rounded-lg"
                  onClick={() => window.open("https://wa.me/2348000000000?text=Hi%20imisi%20Health%2C%20I%20just%20enrolled%20in%20a%20health%20plan", "_blank")}
                >
                  <MessageCircle className="w-4 h-4 mr-2" /> Chat on WhatsApp
                </Button>
                <Button variant="hero" className="flex-1 rounded-lg" onClick={closeDialog}>
                  Done
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
};

export default DotHmoPlans;
