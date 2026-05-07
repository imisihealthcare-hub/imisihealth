import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AnimatedStat from "@/components/AnimatedStat";
import DashboardFAB from "@/components/DashboardFAB";
import { Button } from "@/components/ui/button";
import { Download, Heart, Users, Shield, Clock, Target, Zap, Globe, Database, Building, Pill, FileCheck, Plane, BarChart3, Linkedin, CheckCircle2, Circle, Rocket } from "lucide-react";
import aboutHero from "@/assets/about-hero.jpg";
import founderImage from "@/assets/founder-sampson.jpg";
import msChiomaImage from "@/assets/ms-chioma.jpg";

const About = () => {
  const values = [
    {
      icon: Heart,
      title: "Patient-First",
      description: "Every product decision starts with the patient. We design for empathy, dignity, and real-world health outcomes."
    },
    {
      icon: Zap,
      title: "Speed of Care",
      description: "We obsess over time-to-care — connecting patients to the right provider in under 10 minutes, every time."
    },
    {
      icon: Shield,
      title: "Trust & Security",
      description: "Verified providers, encrypted health records, and strict access controls protect every interaction on our platform."
    },
    {
      icon: Database,
      title: "Interoperability",
      description: "We build open, standards-based infrastructure so patients, providers, payers, and regulators can work as one system."
    },
    {
      icon: Target,
      title: "Evidence-Driven",
      description: "Clinical guidelines, real data, and measurable outcomes guide our AI, our workflows, and our partnerships."
    },
    {
      icon: Globe,
      title: "Built for Africa",
      description: "Localized models, local languages, and local payment rails — designed for the realities of African healthcare at scale."
    }
  ];

  const products = [
    {
      icon: Heart,
      name: "imisi Health",
      description: "AI-powered patient-facing app for symptom checking, doctor discovery, and telehealth.",
      comingSoon: false
    },
    {
      icon: Users,
      name: "imisi xPA",
      description: "Personalized physician assistant powered by Gen AI for multi-patient management.",
      comingSoon: true
    },
    {
      icon: Database,
      name: "imisi DiagnO",
      description: "AI-powered LMIS with image diagnostics for labs and clinicians.",
      comingSoon: true
    },
    {
      icon: Pill,
      name: "imisi Pharma",
      description: "Blockchain-enabled pharma commerce + inventory management.",
      comingSoon: true
    },
    {
      icon: FileCheck,
      name: "imisi Wella",
      description: "AI-powered digital health insurance management platform.",
      comingSoon: true
    },
    {
      icon: Building,
      name: "imisi xR",
      description: "Drug R&D and clinical trial management with real-world AI data modeling.",
      comingSoon: true
    },
    {
      icon: Plane,
      name: "imisi Tour",
      description: "Healthcare tourism hub for intra-Africa and global referrals.",
      comingSoon: true
    },
    {
      icon: BarChart3,
      name: "imisi Trackr",
      description: "Public health data platform with real-time analytics for policy and research.",
      comingSoon: true
    }
  ];

  const stats = [
    { value: 100, suffix: "+", label: "Patients Served" },
    { value: 1800, suffix: "+", label: "Healthcare Providers" },
    { value: 10, prefix: "<", suffix: " min", label: "Average Match Time" },
    { value: 5, suffix: "/5", label: "Patient Satisfaction" }
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      {/* Hero Section */}
      <section className="relative h-[70vh] min-h-[500px] flex items-end">
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${aboutHero})` }}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-primary/90 via-primary/70 to-transparent" />
        </div>
        <div className="relative container mx-auto px-4 pb-16 md:pb-24">
          <h1 className="text-5xl md:text-7xl font-bold text-primary-foreground max-w-2xl animate-slide-up">
            About Us
          </h1>
        </div>
      </section>

      <main>
        {/* Our Story Section */}
        <section className="py-20 md:py-28">
          <div className="container mx-auto px-4">
            <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-start">
              <div className="space-y-6 animate-fade-in">
                <h2 className="text-3xl md:text-4xl font-bold text-primary">
                  Our Story
                </h2>
                <div className="space-y-4 text-muted-foreground text-lg leading-relaxed">
                  <p>
                    imisi Health is a healthcare infrastructure and operating system designed to
                    unify Africa's fragmented health systems into a seamless, interoperable digital
                    ecosystem. We enable faster, more personalized, and data-driven healthcare
                    delivery across the full continuum of care — including consultation, diagnostics,
                    treatment, pharmaceuticals, health insurance, and public health management.
                    Through a modular platform architecture, we connect patients, healthcare
                    providers, healthcare facilities, payers, and public health stakeholders into a
                    single integrated network.
                  </p>
                  <p>
                    Our journey began in 2023 following a personal loss caused by delayed access to
                    care due to slow health insurance verification. That experience exposed a
                    critical systemic problem shared by millions across Africa: healthcare systems
                    operating in silos, resulting in delayed treatment, poor care coordination,
                    administrative inefficiencies, and limited access to trustworthy health data.
                  </p>
                  <p>
                    Over the following years, we conducted extensive field research across Nigeria,
                    engaging with hundreds of patients, clinicians, hospital operators, pharmacists,
                    insurers, regulators, and public health stakeholders. These insights revealed
                    three fundamental challenges at the core of Africa's healthcare crisis:
                    healthcare users struggle to access the right care at the right time, providers
                    operate with disconnected infrastructure and fragmented workflows, and
                    governments lack reliable real-time data necessary for effective policy
                    development, disease surveillance, and compliance monitoring.
                  </p>
                  <p>
                    imisi Health is building the foundational digital infrastructure to solve these
                    challenges at scale — creating an intelligent, interoperable healthcare
                    ecosystem that improves access, operational efficiency, care outcomes, and
                    health system resilience across Africa.
                  </p>
                </div>
              </div>
              <div className="relative">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-primary/10 rounded-2xl p-8 transform hover:scale-105 transition-transform duration-300">
                    <div className="text-4xl font-bold text-primary mb-2">$259B</div>
                    <div className="text-muted-foreground">Africa's Healthcare Market by 2030</div>
                  </div>
                  <div className="bg-accent/10 rounded-2xl p-8 transform hover:scale-105 transition-transform duration-300 mt-8">
                    <div className="text-4xl font-bold text-accent mb-2">200M+</div>
                    <div className="text-muted-foreground">Nigerians to Serve</div>
                  </div>
                  <div className="bg-secondary/10 rounded-2xl p-8 transform hover:scale-105 transition-transform duration-300">
                    <div className="text-4xl font-bold text-secondary mb-2">44,000+</div>
                    <div className="text-muted-foreground">Primary Healthcare Centers</div>
                  </div>
                  <div className="bg-primary/10 rounded-2xl p-8 transform hover:scale-105 transition-transform duration-300 mt-8">
                    <div className="text-4xl font-bold text-primary mb-2">$30B</div>
                    <div className="text-muted-foreground">Nigeria HealthTech TAM</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Founder's Story */}
            <div className="mt-16 max-w-4xl mx-auto">
              <div className="bg-card rounded-3xl p-8 md:p-10 shadow-card border border-border">
                <div className="flex items-center gap-4 mb-6">
                  <img 
                    src={founderImage} 
                    alt="Sampson Agboola, Founder & CEO" 
                    className="w-14 h-14 rounded-full object-cover border-2 border-primary/20"
                  />
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-foreground">The Founder's Story</h3>
                    <span className="text-muted-foreground text-sm">Sampson Agboola, Founder & CEO</span>
                  </div>
                  <a 
                    href="https://www.linkedin.com/in/sampsonagboola" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="w-10 h-10 rounded-full bg-[#0A66C2] hover:bg-[#0A66C2]/90 flex items-center justify-center transition-colors"
                    aria-label="View Sampson Agboola's LinkedIn profile"
                  >
                    <Linkedin className="w-5 h-5 text-white" />
                  </a>
                </div>
                <div className="space-y-4 text-muted-foreground leading-relaxed">
                  <p>
                    During his 5+ years as a Scientific Officer at the National Health Insurance Authority 
                    Clinic at the University of Port Harcourt Teaching Hospital, under the Federal Ministry 
                    of Health and Social Welfare, Sampson experienced firsthand the devastating consequences 
                    of Nigeria's fragmented healthcare system—when he lost his sister's husband at the very 
                    clinic where he worked.
                  </p>
                  <p>
                    While serving as a caregiver, Sampson witnessed the systemic failures that contributed 
                    to this tragedy: the inability to verify health insurance after work hours and on weekends 
                    when hospital staff were unavailable, mounting out-of-pocket expenses, lack of health 
                    data sharing among visiting doctors leading to conflicting treatment plans and medications, 
                    and the lack of timely access to drugs as the teaching hospital frequently ran out of stock.
                  </p>
                  <p className="font-medium text-foreground">
                    This personal loss became the catalyst for imisi HealthCARE—a mission to ensure no
                    family would have to endure such preventable tragedy again.
                  </p>
                </div>
              </div>
            </div>

            {/* Ms. Chioma's Story */}
            <div className="mt-8 max-w-4xl mx-auto">
              <div className="bg-muted/50 rounded-3xl p-8 md:p-10 border border-border">
                <div className="flex items-center gap-4 mb-6">
                  <img 
                    src={msChiomaImage} 
                    alt="Ms. Chioma" 
                    className="w-14 h-14 rounded-full object-cover border-2 border-destructive/20"
                  />
                  <div>
                    <h3 className="text-xl font-bold text-foreground">The Story of Ms. Chioma</h3>
                    <span className="text-muted-foreground text-sm">A story repeated 50,000 times daily</span>
                  </div>
                </div>
                <div className="space-y-4 text-muted-foreground leading-relaxed">
                  <p>
                    Ms. Chioma, a self-employed single mother living in Port Harcourt, faced every 
                    parent's nightmare when her son suddenly developed a high fever in the middle 
                    of the night. Worried and perplexed, she rushed him to the nearest hospital—a 
                    40-minute drive away—only to find nurses on duty but no doctors available.
                  </p>
                  <p>
                    She then rushed to a primary healthcare center where they found a doctor, but 
                    he referred them to see a paediatrician at a teaching hospital. Upon arrival, 
                    they were slowed down by manual insurance verification that lasted over 1 hour 
                    and 20 minutes on average.
                  </p>
                  <p>
                    When they finally saw the doctor, emergency drugs were prescribed—but the facility 
                    had run out of stock. Ms. Chioma had to search three different private pharmacies 
                    before she could find the medication her son desperately needed.
                  </p>
                  <p className="font-semibold text-destructive">
                    These delays resulted in her baby boy ending up in the ICU. Now imagine Ms. Chioma's 
                    story multiplied by 50,000—the average number of Nigerians who face similar 
                    healthcare challenges every single day.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Mission & Vision Section */}
        <section className="py-20 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
              <div className="bg-card rounded-3xl p-10 shadow-card hover:shadow-elevated transition-shadow duration-300 border border-border">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
                    <span className="text-3xl font-bold text-primary">M</span>
                  </div>
                  <div>
                    <span className="text-sm text-muted-foreground uppercase tracking-wider">Our</span>
                    <h3 className="text-2xl font-bold text-foreground">Mission</h3>
                  </div>
                </div>
                <p className="text-muted-foreground text-lg leading-relaxed">
                  To provide faster and personalized healthcare by leveraging technology 
                  and digital infrastructure, helping 1B+ Africans have access to quality 
                  medical care when they need it most.
                </p>
              </div>

              <div className="bg-card rounded-3xl p-10 shadow-card hover:shadow-elevated transition-shadow duration-300 border border-border">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-16 h-16 rounded-2xl bg-accent/10 flex items-center justify-center">
                    <span className="text-3xl font-bold text-accent">V</span>
                  </div>
                  <div>
                    <span className="text-sm text-muted-foreground uppercase tracking-wider">Our</span>
                    <h3 className="text-2xl font-bold text-foreground">Vision</h3>
                  </div>
                </div>
                <p className="text-muted-foreground text-lg leading-relaxed">
                  To become Africa's leading digital healthcare operating system, delivering 
                  equitable, AI-powered healthcare—tailored to every region's cultural and 
                  demographic context—with trust, intelligence, and impact at its core.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Values Section */}
        <section className="py-20 md:py-28">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
                Our Values
              </h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                The principles that guide us in building healthcare solutions for Africa
              </p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
              {values.map((value, index) => (
                <div 
                  key={index}
                  className="group bg-card rounded-2xl p-8 shadow-soft hover:shadow-card transition-all duration-300 border border-border hover:border-primary/30"
                >
                  <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center mb-5 group-hover:bg-primary/20 transition-colors">
                    <value.icon className="w-7 h-7 text-primary" />
                  </div>
                  <h3 className="text-xl font-semibold text-foreground mb-3">{value.title}</h3>
                  <p className="text-muted-foreground leading-relaxed">{value.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Product Ecosystem Section */}
        <section className="py-20 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
                Product Ecosystem
              </h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                A comprehensive suite of interconnected digital healthcare products
              </p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-7xl mx-auto">
              {products.map((product, index) => (
                <div 
                  key={index}
                  className={`bg-card rounded-2xl p-6 shadow-soft hover:shadow-card transition-all duration-300 border border-border hover:border-primary/30 group relative ${product.comingSoon ? 'opacity-80' : ''}`}
                >
                  {product.comingSoon && (
                    <span className="absolute top-3 right-3 bg-secondary/20 text-secondary dark:bg-white dark:text-[#000ec3] text-xs font-medium px-2 py-1 rounded-full">
                      Coming Soon
                    </span>
                  )}
                  {!product.comingSoon && (
                    <span className="absolute top-3 right-3 bg-primary/20 text-primary dark:bg-white dark:text-[#000ec3] text-xs font-medium px-2 py-1 rounded-full">
                      Live
                    </span>
                  )}
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center mb-4 group-hover:from-primary/30 group-hover:to-accent/30 transition-all">
                    <product.icon className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground mb-2">{product.name}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{product.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Traction Stats Section */}
        <section className="py-20 md:py-28">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
                Our Traction
              </h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                Secured pilot access and partnerships across Nigeria's healthcare ecosystem
              </p>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 max-w-5xl mx-auto">
              {stats.map((stat, index) => (
                <AnimatedStat
                  key={index}
                  value={stat.value}
                  suffix={stat.suffix}
                  prefix={stat.prefix}
                  label={stat.label}
                  duration={2000}
                  valueClassName="text-4xl md:text-5xl font-bold text-primary mb-2"
                  labelClassName="text-muted-foreground"
                />
              ))}
            </div>
          </div>
        </section>

        {/* Product Roadmap Section */}
        <section className="py-20 md:py-28 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
                Product Roadmap
              </h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                Our path to building Africa's most trusted healthcare operating system
              </p>
            </div>

            <div className="relative max-w-4xl mx-auto">
              {/* Vertical line */}
              <div className="absolute left-4 md:left-1/2 top-2 bottom-2 w-0.5 bg-border md:-translate-x-1/2" aria-hidden="true" />

              <div className="space-y-10">
                {[
                  {
                    period: "Q1 – Q2 2025",
                    title: "Foundation Launch",
                    status: "shipped",
                    items: [
                      "imisi patient app live (triage, provider matching, telehealth)",
                      "Verified provider marketplace across Nigeria",
                      "imisiPay wallet, savings goals, and fixed savings",
                    ],
                  },
                  {
                    period: "Q3 – Q4 2025",
                    title: "Provider Operating System",
                    status: "shipped",
                    items: [
                      "xPA ambient clinical workflow with SOAP notes",
                      "DOT HMO plans (Coral, Emerald, Beryl, Diamond)",
                      "Provider-to-provider medical referrals",
                    ],
                  },
                  {
                    period: "Q1 – Q2 2026",
                    title: "Speed of Care",
                    status: "in-progress",
                    items: [
                      "Under-10-minute emergency intake wizard",
                      "B2B API gateway for partners and insurers",
                      "Confam micro-health insurance + payment requests",
                    ],
                  },
                  {
                    period: "Q3 – Q4 2026",
                    title: "Scale Across Nigeria",
                    status: "upcoming",
                    items: [
                      "Diagnostics & lab booking with home sample collection",
                      "Pharmacy fulfillment and e-prescription wallet",
                      "Voice-first xPA dictation in local languages",
                    ],
                  },
                  {
                    period: "2027",
                    title: "Pan-African Expansion",
                    status: "upcoming",
                    items: [
                      "Cross-border provider network (Ghana, Kenya, Rwanda)",
                      "Public-health dashboards for regulators",
                      "Interoperable health records via EHR Trust API",
                    ],
                  },
                ].map((milestone, index) => {
                  const isLeft = index % 2 === 0;
                  const StatusIcon =
                    milestone.status === "shipped"
                      ? CheckCircle2
                      : milestone.status === "in-progress"
                      ? Rocket
                      : Circle;
                  const statusLabel =
                    milestone.status === "shipped"
                      ? "Shipped"
                      : milestone.status === "in-progress"
                      ? "In Progress"
                      : "Upcoming";
                  const statusColor =
                    milestone.status === "shipped"
                      ? "text-primary bg-primary/10 border-primary/20"
                      : milestone.status === "in-progress"
                      ? "text-secondary bg-secondary/10 border-secondary/20"
                      : "text-muted-foreground bg-muted border-border";

                  return (
                    <div
                      key={index}
                      className={`relative md:grid md:grid-cols-2 md:gap-8 items-start ${
                        isLeft ? "" : "md:[&>*:first-child]:col-start-2"
                      }`}
                    >
                      {/* Dot */}
                      <div className="absolute left-4 md:left-1/2 top-3 w-3 h-3 rounded-full bg-primary ring-4 ring-background md:-translate-x-1/2" aria-hidden="true" />

                      <div
                        className={`pl-12 md:pl-0 ${
                          isLeft ? "md:pr-12 md:text-right" : "md:pl-12 md:col-start-2"
                        }`}
                      >
                        <div
                          className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border mb-3 ${statusColor}`}
                        >
                          <StatusIcon className="w-3.5 h-3.5" />
                          {statusLabel}
                        </div>
                        <p className="text-sm font-semibold text-primary mb-1">{milestone.period}</p>
                        <h3 className="text-xl font-bold text-foreground mb-3">{milestone.title}</h3>
                        <ul
                          className={`space-y-1.5 text-muted-foreground ${
                            isLeft ? "md:ml-auto" : ""
                          }`}
                        >
                          {milestone.items.map((item, i) => (
                            <li key={i} className="text-sm leading-relaxed">
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Investor CTA Section */}
        <section className="py-20 bg-gradient-to-br from-primary to-secondary">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto text-center">
              <h2 className="text-3xl md:text-4xl font-bold text-primary-foreground mb-6">
                Invest in Africa's Healthcare Future
              </h2>
              <p className="text-primary-foreground/90 text-lg mb-4 max-w-2xl mx-auto">
                We're currently raising a $1M Pre-Seed to scale our products and solutions across Africa serving 1M+ users and over 40K+ providers and facilities in the next 3 years. 
                Join us in building Africa's first AI-powered healthcare operating system.
              </p>
              <p className="text-primary-foreground/80 text-sm mb-6">
                Incubated and mentored by:
              </p>
              
              {/* Incubator Logos Marquee */}
              <div className="relative overflow-hidden mb-8 py-4 bg-white rounded-lg">
                <div className="flex animate-marquee gap-12 items-center px-4">
                  {[...Array(2)].map((_, setIndex) => (
                    <div key={setIndex} className="flex gap-12 items-center shrink-0">
                      <img 
                        src="/incubators/bridge-for-billions.svg" 
                        alt="Bridge for Billions" 
                        className="h-10 md:h-12 w-auto object-contain"
                      />
                      <img 
                        src="/incubators/ventures-platform.png" 
                        alt="Ventures Platform" 
                        className="h-10 md:h-12 w-auto object-contain"
                      />
                      <img 
                        src="/incubators/techcabal.png" 
                        alt="TechCabal" 
                        className="h-8 md:h-10 w-auto object-contain"
                      />
                      <img 
                        src="/incubators/insead-ai-venture-lab.jpeg" 
                        alt="INSEAD AI Venture Lab" 
                        className="h-10 md:h-12 w-auto object-contain"
                      />
                      <img 
                        src="/incubators/vc4a.png" 
                        alt="VC4A" 
                        className="h-10 md:h-12 w-auto object-contain"
                      />
                      <img 
                        src="/incubators/cv-labs.png" 
                        alt="CV Labs" 
                        className="h-10 md:h-12 w-auto object-contain"
                      />
                      <img 
                        src="/incubators/lisk.jpeg" 
                        alt="Lisk" 
                        className="h-10 md:h-12 w-auto object-contain"
                      />
                    </div>
                  ))}
                </div>
              </div>
              
              <a 
                href="/documents/imisi-health-thesis-2026.pdf" 
                download="imisi-HealthCARE-Startup-Thesis-2026.pdf"
              >
                <Button 
                  size="xl" 
                  variant="outline" 
                  className="bg-primary-foreground text-primary hover:bg-primary-foreground/90 border-0 font-semibold"
                >
                  <Download className="w-5 h-5 mr-2" />
                  Download Investor Thesis
                </Button>
              </a>
            </div>
          </div>
        </section>
      </main>
      
      <Footer />
      <DashboardFAB />
    </div>
  );
};

export default About;
