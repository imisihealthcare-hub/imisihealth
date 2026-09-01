import Header from "@/components/Header";
import ServicesSection from "@/components/ServicesSection";
import HowItWorksSection from "@/components/HowItWorksSection";
import StatsSection from "@/components/StatsSection";
import ProvidersSection from "@/components/ProvidersSection";
import EmergencyBanner from "@/components/EmergencyBanner";
import CTASection from "@/components/CTASection";
import Footer from "@/components/Footer";
import DashboardFAB from "@/components/DashboardFAB";
import ConfamHealthBanner from "@/components/ConfamHealthBanner";
import SEO from "@/components/SEO";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="imisi Health — AI-powered Healthcare Marketplace in Nigeria"
        description="Triage symptoms with the imisi AI assistant, match with verified Nigerian doctors, labs and pharmacies, and pay — all in under 10 minutes."
        path="/"
      />
      <Header />
      <main>
        <HowItWorksSection />
        <ServicesSection />
        <StatsSection />
        <ProvidersSection />
        <EmergencyBanner />
        <CTASection />
      </main>
      <Footer />
      <ConfamHealthBanner />
      <DashboardFAB />
    </div>
  );
};

export default Index;
