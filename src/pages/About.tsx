import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AnimatedStat from "@/components/AnimatedStat";
import DashboardFAB from "@/components/DashboardFAB";
import SEO from "@/components/SEO";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

import { Heart, Shield, Target, Zap, Globe, Database, Linkedin } from "lucide-react";
import IconBadge from "@/components/ui/IconBadge";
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

  const stats = [
    { value: 100, suffix: "+", label: "Patients Served" },
    { value: 1800, suffix: "+", label: "Healthcare Providers" },
    { value: 10, prefix: "<", suffix: " min", label: "Average Match Time" },
    { value: 5, suffix: "/5", label: "Patient Satisfaction" }
  ];

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="About imisi Health — Mission, Team & FAQs"
        description="Learn how imisi Health is building Nigeria's intelligent health OS — our mission, founding team, values and answers to common questions about verified providers and payments."
        path="/about"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "AboutPage",
          name: "About imisi Health",
          url: "https://www.imisihealth.com/about",
        }}
      />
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
                  <IconBadge
                    icon={value.icon}
                    variant={index % 2 === 0 ? "primary" : "secondary"}
                    size="lg"
                    className="mb-5 group-hover:scale-110 transition-transform"
                  />
                  <h3 className="text-xl font-semibold text-foreground mb-3">{value.title}</h3>
                  <p className="text-muted-foreground leading-relaxed">{value.description}</p>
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

        {/* Investor CTA Section */}
        <section className="py-20 bg-gradient-to-br from-primary to-secondary">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto text-center">
              <h2 className="text-3xl md:text-4xl font-bold text-primary-foreground mb-6">
                Join us in building Africa's first Interoperable AI-native healthcare operating system
              </h2>
              <p className="text-primary-foreground/80 text-sm mb-6">
                INCUBATED AND MENTORED BY:
              </p>
              
              {/* Incubator Logos Marquee */}
              <div className="relative overflow-hidden mb-8 py-4 bg-white rounded-lg">
                <div className="flex animate-marquee gap-12 items-center px-4 w-max">
                  {[...Array(2)].map((_, setIndex) => (
                    <div key={setIndex} className="flex gap-12 items-center shrink-0" aria-hidden={setIndex > 0}>
                      <img src="/incubators/bridge-for-billions.svg" alt="Bridge for Billions" className="h-10 md:h-12 w-auto object-contain shrink-0" />
                      <img src="/incubators/ventures-platform.png" alt="Ventures Platform" className="h-10 md:h-12 w-auto object-contain shrink-0" />
                      <img src="/incubators/techcabal.png" alt="TechCabal" className="h-8 md:h-10 w-auto object-contain shrink-0" />
                      <img src="/incubators/insead-ai-venture-lab.jpeg" alt="INSEAD AI Venture Lab" className="h-10 md:h-12 w-auto object-contain shrink-0" />
                      <img src="/incubators/vc4a.png" alt="VC4A" className="h-10 md:h-12 w-auto object-contain shrink-0" />
                      <img src="/incubators/cv-labs.png" alt="CV Labs" className="h-10 md:h-12 w-auto object-contain shrink-0" />
                      <img src="/incubators/lisk.jpeg" alt="Lisk" className="h-10 md:h-12 w-auto object-contain shrink-0" />
                      <img src="/incubators/abc-health.png" alt="ABC Health" className="h-10 md:h-12 w-auto object-contain shrink-0" />
                      <img src="/incubators/african-impact-initiative.jpeg" alt="African Impact Initiative" className="h-10 md:h-12 w-auto object-contain shrink-0" />
                      <img src="/incubators/evon-labs.png" alt="Evon Labs" className="h-10 md:h-12 w-auto object-contain shrink-0" />

                      
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section className="py-20 md:py-28 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
                Frequently Asked Questions
              </h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                Answers to common questions about imisi Health
              </p>
            </div>
            <div className="max-w-3xl mx-auto">
              <Accordion type="single" collapsible className="space-y-4">
                {[
                  {
                    q: "What is imisi Health?",
                    a: "imisi Health is a healthcare infrastructure and operating system that connects patients, providers, facilities, payers, and public health stakeholders into a single interoperable digital ecosystem — covering consultation, diagnostics, treatment, pharmaceuticals, and health insurance."
                  },
                  {
                    q: "How fast can I get care?",
                    a: "Our AI-powered matching is designed to connect you with the right verified provider in under 10 minutes — whether you need a virtual consultation, diagnostics, treatment, or pharmacy support."
                  },
                  {
                    q: "Are the providers on imisi Health verified?",
                    a: "Yes. Every provider goes through a strict vetting and credentialing process before they can offer care on the platform. We verify licenses, qualifications, and facility credentials."
                  },
                  {
                    q: "Is my health data secure?",
                    a: "Absolutely. Your records are encrypted, access is governed by strict role-based controls, and only verified providers you authorize can view or update your clinical information."
                  },
                  {
                    q: "Which countries does imisi Health operate in?",
                    a: "We are currently live in Nigeria, with plans to expand across Africa. Our infrastructure is built to scale across multiple markets, languages, and payment rails."
                  },
                  {
                    q: "How do I pay for care?",
                    a: "You can pay via imisiPay (our integrated wallet), debit card, bank transfer, or use a DOT HMO plan to cover eligible services."
                  },
                  {
                    q: "I'm a provider — how do I join?",
                    a: "Sign up through the Provider portal, submit your credentials, and our verification team will review and onboard you. Once verified, you can start accepting patients and managing your practice with imisi xPA."
                  },
                  {
                    q: "Is imisi Health free to use?",
                    a: "Creating an account, browsing providers, and using the AI health assistant are free. You only pay for the services you book — consultations, diagnostics, prescriptions, or insurance plans."
                  }
                ].map((item, idx) => (
                  <AccordionItem
                    key={idx}
                    value={`item-${idx}`}
                    className="bg-card rounded-2xl border border-border px-6 shadow-soft"
                  >
                    <AccordionTrigger className="text-left text-base md:text-lg font-semibold text-foreground hover:no-underline py-5">
                      {item.q}
                    </AccordionTrigger>
                    <AccordionContent className="text-muted-foreground leading-relaxed pb-5">
                      {item.a}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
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
