export type BillingCycle = "monthly" | "quarterly" | "bi_annual" | "annual";

export interface ConfamPlan {
  id: BillingCycle;
  label: string;
  price: number;
  priceNote: string;
  coverLimit: number;
  admissionDays: string;
  dentalOptical: string;
  surgicalLimit: string;
  effectivePerMonth: number;
  badge?: string;
  savingsNote?: string;
}

export const CONFAM_PLANS: ConfamPlan[] = [
  {
    id: "monthly",
    label: "Monthly",
    price: 2160,
    priceNote: "per person / month",
    coverLimit: 33000,
    admissionDays: "1 admission day per month (from your 3rd month on the plan)",
    dentalOptical: "Not included",
    surgicalLimit: "Up to ₦5,000",
    effectivePerMonth: 2160,
  },
  {
    id: "quarterly",
    label: "Quarterly",
    price: 6240,
    priceNote: "per person / 3 months",
    coverLimit: 100000,
    admissionDays: "2 admission days per quarter",
    dentalOptical: "Not included",
    surgicalLimit: "Up to ₦10,000",
    effectivePerMonth: 2080,
  },
  {
    id: "bi_annual",
    label: "Bi-Annual",
    price: 12240,
    priceNote: "per person / 6 months",
    coverLimit: 200000,
    admissionDays: "5 admission days per half-year",
    dentalOptical: "Up to ₦5,000 each",
    surgicalLimit: "Up to ₦20,000",
    effectivePerMonth: 2040,
  },
  {
    id: "annual",
    label: "Annual",
    price: 24000,
    priceNote: "per person / year",
    coverLimit: 400000,
    admissionDays: "10 admission days per annum",
    dentalOptical: "Up to ₦10,000 each",
    surgicalLimit: "Up to ₦40,000",
    effectivePerMonth: 2000,
    badge: "Best value",
    savingsNote: "Save ₦1,920 vs paying monthly",
  },
];

export const CYCLE_LABELS: Record<BillingCycle, string> = {
  monthly: "Monthly",
  quarterly: "Quarterly",
  bi_annual: "Bi-Annual",
  annual: "Annual",
};

export interface BenefitCategory {
  category: string;
  items: string[];
  note?: string;
}

export const CONFAM_BENEFITS: BenefitCategory[] = [
  {
    category: "Out-patient services",
    items: [
      "General out-patient care and consultations",
      "Specialist consultations — endocrinology, family medicine, gynaecology, ophthalmology and more (multiple sessions)",
      "Remote care management by doctors",
      "Virtual review and teleconsultation",
      "Mental health support and e-counselling",
      "Face-to-face counselling and trauma support",
      "Prescribed medications",
      "HIV/AIDS diagnosis and treatment at designated centres",
      "TB diagnosis and treatment at designated specialist centres",
      "Expert second opinion",
    ],
  },
  {
    category: "In-patient services",
    items: [
      "Admission in a general ward, including feeding",
      "Nursing care and consumables",
      "Prescribed medicines and drugs",
    ],
    note: "Admission days depend on your billing cycle — see the comparison table.",
  },
  {
    category: "Diagnostics",
    items: [
      "Basic radiology — plain X-ray and ultrasonography (abdominal and pelvic)",
      "Basic laboratory services — haematology, microbiology, serology and clinical chemistry",
    ],
  },
  {
    category: "Accident and emergency",
    items: [
      "Resuscitative care for accident and emergency cases",
      "Radiology and laboratory investigations for stabilisation, including possible ICU care",
      "Evacuation — home to hospital, hospital to hospital and roadside to hospital",
      "Free ride to a network hospital for medical emergencies",
    ],
  },
  {
    category: "ENT services",
    items: [
      "Treatment of ENT diseases and removal of foreign bodies",
      "ENT surgeries — covered as part of your overall surgical limit",
    ],
  },
  {
    category: "Surgical services",
    items: [
      "Minor, intermediate and major surgeries and procedures, within your plan's surgical limit",
    ],
  },
  {
    category: "Dental and optical",
    items: [
      "Primary dental care — examination, basic treatment, simple fillings, scaling and polishing, non-surgical extractions and pain relief",
      "Primary eye care — consultation, examination, treatment of simple conditions and medications",
    ],
    note: "Included on the Bi-Annual and Annual cycles only, up to the stated limits.",
  },
  {
    category: "Physiotherapy",
    items: ["1 physiotherapy session (Annual cycle)"],
  },
  {
    category: "Wellness and mental health",
    items: [
      "Employee assistance programme (virtual)",
      "On-site health checks, health talks and wellness fairs",
      "Blood pressure check",
      "BMI check",
      "Blood glucose check",
    ],
  },
];

export const CONFAM_EXCLUSIONS: string[] = [
  "Plastic / cosmetic surgery",
  "Alternative or unorthodox treatment",
  "Virility enhancing drugs",
  "Herbal drugs, non-prescription drugs, food supplements, experimental drugs and treatment",
  "Domiciliary / hospice care",
  "Joint replacements and prosthetic limbs",
  "Dental prosthesis",
  "Comprehensive health screening outside the benefit schedule",
  "Stem cell or bone marrow transplant",
  "Spine surgery",
  "Hormone replacement therapy",
  "School admission tests",
  "Sleep and speech disorders and therapy",
  "Self-inflicted injuries, substance abuse and injuries from war or riots",
  "Treatment of obesity or treatment targeted at weight loss",
  "Sex change surgery",
  "In-vitro fertilisation and fertility treatment",
  "Immunomodulators",
  "Treatment of epidemics and pandemics",
  "Any treatment, service, procedure or investigation not listed in the benefit schedule",
];

export const CONFAM_FAQS: { q: string; a: string }[] = [
  {
    q: "What exactly is Confam Health?",
    a: "Confam Health is an affordable micro-health plan on imisi Health. For as little as ₦2,160 a month you get consultations, medications, diagnostics, emergency care and hospital admission at Tier 4 network hospitals — no paperwork, no waiting.",
  },
  {
    q: "How much of my care is actually covered?",
    a: "Your plan has one clear overall limit: ₦33,000 monthly, ₦100,000 quarterly, ₦200,000 bi-annually or ₦400,000 annually. Everything in the benefit schedule is covered up to that limit, with the specific sub-limits shown for surgery, dental and optical care.",
  },
  {
    q: "When does my cover start?",
    a: "Cover activates as soon as your payment is confirmed. Card and imisiPay wallet payments activate instantly; bank transfers usually activate within minutes of the transfer landing. In-patient admission on the monthly cycle begins from your third month on the plan.",
  },
  {
    q: "Which hospitals can I use?",
    a: "Confam Health gives you Tier 4 hospital access across the network. After enrolling, the imisi assistant matches you to the nearest verified network facility — and in an emergency, your ride there is covered.",
  },
  {
    q: "Can I cover my family?",
    a: "Yes. Each enrollment covers one person, so enroll each family member on the cycle that suits them. Plans activate in cohorts of 50 principals, which is exactly how we keep the price this low.",
  },
  {
    q: "What is not covered?",
    a: "Cosmetic surgery, fertility treatment, joint replacements, unorthodox treatment and a short list of other items are excluded. The full exclusion list is published on this page — nothing is hidden in the fine print.",
  },
];
