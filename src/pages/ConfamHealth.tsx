import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import DashboardFAB from "@/components/DashboardFAB";
import SEO from "@/components/SEO";
import IconBadge from "@/components/ui/IconBadge";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ShieldCheck,
  Stethoscope,
  Ambulance,
  FlaskConical,
  BedDouble,
  CheckCircle2,
  XCircle,
  Loader2,
  ArrowRight,
  Pill,
  Eye,
  Syringe,
  Baby,
  Activity,
} from "lucide-react";

import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import PaymentMethodSelector from "@/components/payments/PaymentMethodSelector";
import {
  CONFAM_BENEFITS,
  CONFAM_EXCLUSIONS,
  CONFAM_FAQS,
  CONFAM_PLANS,
  type BillingCycle,
  type ConfamPlan,
} from "@/data/confamPlans";

const naira = (n: number) => `₦${n.toLocaleString()}`;

const pillars = [
  { icon: Stethoscope, title: "See a doctor", text: "Unlimited general and specialist consultations, in person or by video." },
  { icon: FlaskConical, title: "Test and treat", text: "Lab tests, X-ray, ultrasound and your prescribed medications covered." },
  { icon: BedDouble, title: "Get admitted", text: "General ward admission with nursing care, feeding and drugs included." },
  { icon: Ambulance, title: "Survive emergencies", text: "Resuscitation, evacuation and a free ride to the nearest network hospital." },
];

type Step = "details" | "payment" | "success";

const ConfamHealth = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [selected, setSelected] = useState<BillingCycle>("annual");
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("details");
  const [saving, setSaving] = useState(false);
  const [enrollmentId, setEnrollmentId] = useState<string | null>(null);

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone_number: "",
    gender: "",
    date_of_birth: "",
    address: "",
    city: "",
    state: "",
    referral_code: "",
  });

  const plan: ConfamPlan = useMemo(
    () => CONFAM_PLANS.find((p) => p.id === selected) ?? CONFAM_PLANS[3],
    [selected]
  );

  useEffect(() => {
    if (!user) return;
    setForm((f) => ({ ...f, email: f.email || user.email || "" }));
    supabase
      .from("patients")
      .select("full_name, phone_number, address, gender, date_of_birth")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!data) return;
        setForm((f) => ({
          ...f,
          full_name: f.full_name || data.full_name || "",
          phone_number: f.phone_number || data.phone_number || "",
          address: f.address || data.address || "",
          gender: f.gender || data.gender || "",
          date_of_birth: f.date_of_birth || data.date_of_birth || "",
        }));
      });
  }, [user]);

  const startEnrollment = (cycle: BillingCycle) => {
    setSelected(cycle);
    if (!user) {
      toast({
        title: "Sign in to enroll",
        description: "Create a free imisi Health account to activate your Confam Health cover.",
      });
      navigate("/patient-auth");
      return;
    }
    setStep("details");
    setEnrollmentId(null);
    setOpen(true);
  };

  const submitDetails = async () => {
    if (!user) return;
    if (!form.full_name.trim() || !form.email.trim() || !form.phone_number.trim()) {
      toast({ title: "Missing details", description: "Name, email and phone number are required.", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const { data, error } = await supabase
        .from("confam_enrollments" as any)
        .insert([
          {
            user_id: user.id,
            full_name: form.full_name.trim().slice(0, 120),
            email: form.email.trim().slice(0, 255),
            phone_number: form.phone_number.trim().slice(0, 20),
            gender: form.gender || null,
            date_of_birth: form.date_of_birth || null,
            address: form.address.trim().slice(0, 255) || null,
            city: form.city.trim().slice(0, 80) || null,
            state: form.state.trim().slice(0, 80) || null,
            billing_cycle: plan.id,
            amount_naira: plan.price,
            referral_code: form.referral_code.trim().slice(0, 40) || null,
          },
        ])
        .select("id")
        .single();
      if (error) throw error;
      setEnrollmentId((data as any).id);
      setStep("payment");
    } catch (e: any) {
      toast({ title: "Could not start enrollment", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const onPaid = async (reference: string) => {
    if (enrollmentId) {
      await supabase
        .from("confam_enrollments" as any)
        .update({ payment_reference: reference })
        .eq("id", enrollmentId);
    }
    setOpen(false);
    navigate(`/confam-health/confirmation?reference=${encodeURIComponent(reference)}${enrollmentId ? `&enrollment=${enrollmentId}` : ""}`);
  };


  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Confam Health Plan — Health cover from ₦2,160/month | imisi Health"
        description="Confam Health is imisi Health's affordable micro-health plan: consultations, drugs, lab tests, emergency care and hospital admission at Tier 4 network hospitals from ₦2,160 a month."
        path="/confam-health"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: "Confam Health Plan",
          description:
            "Affordable micro-health cover in Nigeria — consultations, medications, diagnostics, emergency care and hospital admission.",
          brand: { "@type": "Brand", name: "imisi Health" },
          offers: CONFAM_PLANS.map((p) => ({
            "@type": "Offer",
            name: `${p.label} Confam Health Plan`,
            price: p.price,
            priceCurrency: "NGN",
            availability: "https://schema.org/InStock",
            url: "https://www.imisihealth.com/confam-health",
          })),
        }}
      />
      <Header />

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden text-white" style={{ backgroundColor: "#19006C" }}>
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-white/[0.05] blur-2xl" />
          </div>

          <div className="relative container mx-auto px-4 py-16 md:py-24 max-w-5xl">

            <Badge variant="secondary" className="mb-4">Confam Health · Live</Badge>
            <h1 className="text-3xl md:text-5xl font-bold leading-tight mb-4">
              <span style={{ color: "#FFC94A" }}>NHIA-compliant micro-health insurance plan you can trust 24/7</span> — from ₦2,160 a month
            </h1>

            <p className="text-white/85 text-base md:text-lg max-w-2xl mb-6">
              One clear price. One clear limit. Consultations, medications, lab tests, emergency evacuation and
              hospital admission at verified Tier 4 network hospitals — with no hidden charges and nothing buried
              in fine print.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                size="lg"
                className="bg-white text-[#19006C] hover:bg-white/90 font-semibold"
                onClick={() => startEnrollment(selected)}
              >
                Enroll now <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="border-white/40 bg-transparent text-white hover:bg-white/10"
                onClick={() => document.getElementById("plans")?.scrollIntoView({ behavior: "smooth" })}
              >
                Compare the plans
              </Button>
            </div>

            {/* What's covered — vector chips */}
            <div className="flex flex-wrap gap-3 mt-8">
              {[
                { icon: Stethoscope, label: "Consultations" },
                { icon: Pill, label: "Medications" },
                { icon: FlaskConical, label: "Lab tests" },
                { icon: BedDouble, label: "Admission" },
                { icon: Ambulance, label: "Emergency evacuation" },
                { icon: Eye, label: "Dental & optical" },
                { icon: Baby, label: "Maternity care" },
              ].map(({ icon: Icon, label }) => (
                <div
                  key={label}
                  className="flex items-center gap-2 rounded-xl bg-white/10 border border-white/15 px-3 py-2"
                >
                  <span className="flex items-center justify-center w-8 h-8 rounded-xl bg-white/15">
                    <Icon className="w-4 h-4 text-white" />
                  </span>
                  <span className="text-sm font-medium text-white/90">{label}</span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-10">

              {[
                ["Up to ₦400,000", "cover per year"],
                ["Tier 4", "hospital access"],
                ["Under 10 mins", "to matched care"],
                ["₦0", "at the point of care"],
              ].map(([big, small]) => (
                <div key={big}>
                  <p className="text-xl md:text-2xl font-bold">{big}</p>
                  <p className="text-white/70 text-xs md:text-sm">{small}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* What it covers */}
        <section className="container mx-auto px-4 py-14 md:py-20 max-w-6xl">
          <h2 className="text-2xl md:text-3xl font-bold mb-2">What Confam Health does for you</h2>
          <p className="text-muted-foreground mb-8 max-w-2xl">
            Four things go wrong when Nigerians fall ill: the consultation costs money, the drugs cost money, the
            tests cost money, and the emergency costs everything. Confam Health covers all four.
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {pillars.map((p) => (
              <Card key={p.title} className="border-border">
                <CardContent className="pt-6">
                  <IconBadge icon={p.icon} className="mb-4" />
                  <h3 className="font-semibold mb-1">{p.title}</h3>
                  <p className="text-sm text-muted-foreground">{p.text}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Plans */}
        <section id="plans" className="bg-muted/40 py-14 md:py-20">
          <div className="container mx-auto px-4 max-w-6xl">
            <h2 className="text-2xl md:text-3xl font-bold mb-2">Pick the rhythm that suits your pocket</h2>
            <p className="text-muted-foreground mb-8 max-w-2xl">
              Same benefit schedule on every cycle — only the cover limit and how often you pay change. Pay annually
              and you get the widest cover for the lowest effective monthly cost.
            </p>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {CONFAM_PLANS.map((p) => {
                const active = p.id === selected;
                return (
                  <Card
                    key={p.id}
                    onClick={() => setSelected(p.id)}
                    className={`cursor-pointer transition-all h-full flex flex-col ${active ? "ring-2 ring-primary shadow-lg" : "hover:shadow-md"}`}
                  >
                    <CardContent className="pt-6 flex flex-col flex-1">
                      <div className="flex items-center justify-between mb-3 min-h-[28px]">
                        <h3 className="font-semibold">{p.label}</h3>
                        {p.badge && <Badge>{p.badge}</Badge>}
                      </div>
                      <p className="text-3xl font-bold text-primary">{naira(p.price)}</p>
                      <p className="text-xs text-muted-foreground mb-4">{p.priceNote}</p>
                      <ul className="space-y-2 text-sm">
                        <li className="flex gap-2">
                          <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                          <span>{naira(p.coverLimit)} overall cover limit</span>
                        </li>
                        <li className="flex gap-2">
                          <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                          <span>{p.admissionDays}</span>
                        </li>
                        <li className="flex gap-2">
                          <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                          <span>Surgery {p.surgicalLimit}</span>
                        </li>
                        <li className="flex gap-2">
                          <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                          <span>Dental &amp; optical: {p.dentalOptical}</span>
                        </li>
                      </ul>
                      <p className="text-xs text-muted-foreground mt-4">
                        Works out to {naira(p.effectivePerMonth)}/month
                        {p.savingsNote ? ` · ${p.savingsNote}` : ""}
                      </p>
                      <div className="mt-auto pt-6">
                        <Button
                          className="w-full text-white hover:opacity-90"
                          style={{ backgroundColor: "#19006C" }}
                          onClick={(e) => { e.stopPropagation(); startEnrollment(p.id); }}
                        >
                          Enroll on {p.label}
                        </Button>
                      </div>


                    </CardContent>
                  </Card>

                );
              })}
            </div>

            {/* Comparison table */}
            <div className="mt-10 overflow-x-auto rounded-xl border border-border bg-card">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="text-left p-3 font-semibold">Benefit</th>
                    {CONFAM_PLANS.map((p) => (
                      <th key={p.id} className="text-left p-3 font-semibold whitespace-nowrap">{p.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["Price", CONFAM_PLANS.map((p) => naira(p.price))],
                    ["Overall cover limit", CONFAM_PLANS.map((p) => naira(p.coverLimit))],
                    ["Hospital access", CONFAM_PLANS.map(() => "Tier 4")],
                    ["Out-patient, drugs & diagnostics", CONFAM_PLANS.map(() => "Covered")],
                    ["Emergency & evacuation", CONFAM_PLANS.map(() => "Covered")],
                    ["Admission", CONFAM_PLANS.map((p) => p.admissionDays)],
                    ["Surgical limit", CONFAM_PLANS.map((p) => p.surgicalLimit)],
                    ["Dental & optical", CONFAM_PLANS.map((p) => p.dentalOptical)],
                    ["Physiotherapy", ["Not included", "Not included", "Not included", "1 session"]],
                  ].map(([label, values]) => (
                    <tr key={label as string} className="border-b border-border last:border-0">
                      <td className="p-3 font-medium">{label as string}</td>
                      {(values as string[]).map((v, i) => (
                        <td key={i} className="p-3 text-muted-foreground">{v}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-muted-foreground mt-3">
              Prices are per person. Each plan cycle activates in cohorts of 50 principals — that pooling is what keeps
              the price this low.
            </p>
          </div>
        </section>

        {/* Benefit schedule */}
        <section className="container mx-auto px-4 py-14 md:py-20 max-w-4xl">
          <h2 className="text-2xl md:text-3xl font-bold mb-2">The full benefit schedule</h2>
          <p className="text-muted-foreground mb-6">
            Everything below is covered up to your plan's overall limit. Nothing here is a teaser.
          </p>
          <Accordion type="single" collapsible className="w-full">
            {CONFAM_BENEFITS.map((b) => (
              <AccordionItem key={b.category} value={b.category}>
                <AccordionTrigger className="text-left">{b.category}</AccordionTrigger>
                <AccordionContent>
                  <ul className="space-y-2">
                    {b.items.map((i) => (
                      <li key={i} className="flex gap-2 text-sm">
                        <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                        <span>{i}</span>
                      </li>
                    ))}
                  </ul>
                  {b.note && <p className="text-xs text-muted-foreground mt-3">{b.note}</p>}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>

        {/* Exclusions */}
        <section className="bg-muted/40 py-14 md:py-20">
          <div className="container mx-auto px-4 max-w-4xl">
            <div className="flex items-center gap-3 mb-3">
              <IconBadge icon={ShieldCheck} />
              <h2 className="text-2xl md:text-3xl font-bold">What is not covered</h2>
            </div>
            <p className="text-muted-foreground mb-6">
              We publish the exclusions in full so you never discover them at a hospital counter.
            </p>
            <div className="grid sm:grid-cols-2 gap-x-8 gap-y-2">
              {CONFAM_EXCLUSIONS.map((e) => (
                <div key={e} className="flex gap-2 text-sm">
                  <XCircle className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                  <span className="text-muted-foreground">{e}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="container mx-auto px-4 py-14 md:py-20 max-w-4xl">
          <h2 className="text-2xl md:text-3xl font-bold mb-6">Questions people actually ask</h2>
          <Accordion type="single" collapsible className="w-full">
            {CONFAM_FAQS.map((f) => (
              <AccordionItem key={f.q} value={f.q}>
                <AccordionTrigger className="text-left">{f.q}</AccordionTrigger>
                <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>

        {/* Final CTA */}
        <section className="py-14 md:py-20 text-white" style={{ backgroundColor: "#19006C" }}>
          <div className="container mx-auto px-4 max-w-4xl text-center">
            <h2 className="text-2xl md:text-4xl font-bold mb-3">Cover your health before you need it</h2>
            <p className="text-white/85 mb-6 max-w-2xl mx-auto">
              Enrollment takes about two minutes. Pay with your card, your imisiPay wallet or a bank transfer, and your
              cover goes live as soon as payment lands.
            </p>
            <Button
              size="lg"
              className="bg-white text-[#19006C] hover:bg-white/90 font-semibold"
              onClick={() => startEnrollment(selected)}
            >
              Enroll on the {plan.label} plan — {naira(plan.price)}
            </Button>
          </div>
        </section>
      </main>

      <Footer />
      <DashboardFAB />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {step === "success" ? "You're covered" : `Confam Health · ${plan.label} plan`}
            </DialogTitle>
            <DialogDescription>
              {step === "details" && `${naira(plan.price)} ${plan.priceNote} · ${naira(plan.coverLimit)} cover limit`}
              {step === "payment" && "Choose how you'd like to pay to activate your cover."}
              {step === "success" && "Your Confam Health cover is now active."}
            </DialogDescription>
          </DialogHeader>

          {step === "details" && (
            <div className="space-y-3">
              <div>
                <Label htmlFor="cf-name">Full name *</Label>
                <Input id="cf-name" maxLength={120} value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="cf-email">Email *</Label>
                  <Input id="cf-email" type="email" maxLength={255} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor="cf-phone">Phone *</Label>
                  <Input id="cf-phone" maxLength={20} value={form.phone_number} onChange={(e) => setForm({ ...form, phone_number: e.target.value })} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Gender</Label>
                  <Select value={form.gender} onValueChange={(v) => setForm({ ...form, gender: v })}>
                    <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="cf-dob">Date of birth</Label>
                  <Input id="cf-dob" type="date" value={form.date_of_birth} onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })} />
                </div>
              </div>
              <div>
                <Label htmlFor="cf-address">Address</Label>
                <Input id="cf-address" maxLength={255} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="cf-city">City</Label>
                  <Input id="cf-city" maxLength={80} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor="cf-state">State</Label>
                  <Input id="cf-state" maxLength={80} value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
                </div>
              </div>
              <div>
                <Label htmlFor="cf-ref">Referral code (optional)</Label>
                <Input id="cf-ref" maxLength={40} value={form.referral_code} onChange={(e) => setForm({ ...form, referral_code: e.target.value })} />
              </div>
              <div>
                <Label>Billing cycle</Label>
                <Select value={selected} onValueChange={(v) => setSelected(v as BillingCycle)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CONFAM_PLANS.map((p) => (
                      <SelectItem key={p.id} value={p.id}>{p.label} — {naira(p.price)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button className="w-full" onClick={submitDetails} disabled={saving}>
                {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Continue to payment · {naira(plan.price)}
              </Button>
            </div>
          )}

          {step === "payment" && (
            <PaymentMethodSelector
              amount={plan.price}
              purpose="confam_plan"
              email={form.email}
              relatedEntityId={enrollmentId ?? undefined}
              metadata={{ plan_type: plan.id, referral_code: form.referral_code || null }}
              callbackUrl={`${window.location.origin}/confam-health/confirmation${enrollmentId ? `?enrollment=${enrollmentId}` : ""}`}
              onSuccess={(reference) => onPaid(reference)}
            />
          )}
          {step === "payment" && (
            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                setOpen(false);
                navigate(`/confam-health/bank-transfer${enrollmentId ? `?enrollment=${enrollmentId}` : ""}`);
              }}
            >
              Pay by bank transfer &amp; track my reference
            </Button>
          )}


          {step === "success" && (
            <div className="text-center space-y-4 py-4">
              <CheckCircle2 className="w-14 h-14 text-primary mx-auto" />
              <p className="text-sm text-muted-foreground">
                Your {plan.label} Confam Health cover is active with a {naira(plan.coverLimit)} limit. We've saved your
                enrollment — visit your dashboard any time to view your coverage.
              </p>
              <Button className="w-full" onClick={() => navigate("/dashboard")}>Go to my dashboard</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ConfamHealth;
