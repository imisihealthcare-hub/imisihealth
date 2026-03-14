import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from "@/components/ui/accordion";
import {
  ShieldCheck, Heart, Stethoscope, Pill, FlaskConical, Brain, Eye,
  Scissors, Activity, CheckCircle2, XCircle,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import ConfamPaymentRequest from "./ConfamPaymentRequest";

const benefitCategories = [
  {
    icon: Stethoscope,
    title: "Outpatient Services",
    items: [
      "Remote care management by Doctors",
      "Virtual review and teleconsultation",
      "Mental Health support and E-Counselling",
      "General Consultation",
      "Specialist Consult (Endocrinologist, Family Physicians, Gynecologists, Ophthalmologists, etc.)",
    ],
  },
  {
    icon: Heart,
    title: "Inpatient Services",
    items: [
      "Admission on the National Health Insurance Authority (NHIA) tariff",
      "Feeding and bed space",
      "Nursing and doctor care during admission",
    ],
  },
  {
    icon: FlaskConical,
    title: "Diagnostics",
    items: ["Basic lab investigations as determined by physician", "Xray", "Ultrasound scan"],
  },
  {
    icon: Scissors,
    title: "Surgery",
    items: ["Minor surgeries", "Intermediate surgeries (subject to policy)"],
  },
  {
    icon: Pill,
    title: "Medications",
    items: ["Medications on the NHIA essential drug list"],
  },
  {
    icon: Eye,
    title: "Optical & Dental",
    items: ["Consultation and minor dental procedures", "Eye consultation and basic refraction"],
  },
  {
    icon: Brain,
    title: "Mental Health",
    items: ["E-counselling sessions", "Face to face counselling", "Trauma support"],
  },
  {
    icon: Activity,
    title: "Preventive Care",
    items: ["Health education", "Immunization (children)", "Antenatal care (up to 4 visits)"],
  },
];

const exclusions = [
  "Cosmetic or aesthetic surgery", "Fertility treatments", "Organ transplant",
  "Cancer treatment (chemotherapy/radiotherapy)", "Congenital conditions treatment",
  "Drug/alcohol rehabilitation", "HIV/AIDS antiretroviral drugs",
  "Overseas treatment", "Self-inflicted injuries",
];

const plans = [
  { label: "Monthly", price: "₦2,400", limit: "₦33,000", days: "1 day (from 3rd month)" },
  { label: "Quarterly", price: "₦6,800", limit: "₦100,000", days: "2 days" },
  { label: "Biannual", price: "₦13,400", limit: "₦200,000", days: "5 days" },
  { label: "Annual", price: "₦26,400", limit: "₦400,000", days: "10 days" },
];

const DashboardConfamHealth = () => {
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Confam Health</h1>
        <p className="text-muted-foreground mt-1">Your micro-health insurance coverage</p>
      </div>

      {/* Plan Status / Subscribe */}
      <Card className="border-emerald-200 bg-emerald-50/50 dark:bg-emerald-950/20 dark:border-emerald-800">
        <CardContent className="p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-emerald-500/10 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6 text-emerald-600" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">Get Covered Today</h3>
              <p className="text-sm text-muted-foreground">Plans start from just ₦2,400/month</p>
            </div>
          </div>
          <Button onClick={() => navigate("/imisipay")} className="bg-emerald-600 hover:bg-emerald-700 text-white">
            Subscribe via imisiPay
          </Button>
        </CardContent>
      </Card>

      {/* Plans Comparison */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Plans & Coverage</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {plans.map((p) => (
              <div key={p.label} className="border border-border rounded-lg p-3 text-center space-y-1">
                <p className="text-xs font-medium text-muted-foreground">{p.label}</p>
                <p className="text-lg font-bold text-foreground">{p.price}</p>
                <p className="text-xs text-muted-foreground">Limit: {p.limit}</p>
                <p className="text-xs text-muted-foreground">Inpatient: {p.days}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Benefits */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">What's Covered</CardTitle>
        </CardHeader>
        <CardContent>
          <Accordion type="multiple" className="w-full">
            {benefitCategories.map((cat, i) => (
              <AccordionItem key={i} value={`benefit-${i}`}>
                <AccordionTrigger className="hover:no-underline">
                  <div className="flex items-center gap-2">
                    <cat.icon className="w-4 h-4 text-emerald-600" />
                    <span className="text-sm font-medium">{cat.title}</span>
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <ul className="space-y-1.5 pl-6">
                    {cat.items.map((item, j) => (
                      <li key={j} className="flex items-start gap-2 text-sm text-muted-foreground">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 mt-0.5 shrink-0" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </CardContent>
      </Card>

      {/* Payment Requests */}
      <ConfamPaymentRequest />

      {/* Exclusions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">What's Not Covered</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {exclusions.map((item, i) => (
              <div key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                <XCircle className="w-3.5 h-3.5 text-destructive mt-0.5 shrink-0" />
                {item}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default DashboardConfamHealth;
