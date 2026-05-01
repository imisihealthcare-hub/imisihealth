import Header from "@/components/Header";
import HeroSection from "@/components/HeroSection";
import ServicesSection from "@/components/ServicesSection";
import HowItWorksSection from "@/components/HowItWorksSection";
import StatsSection from "@/components/StatsSection";
import ProvidersSection from "@/components/ProvidersSection";
import EmergencyBanner from "@/components/EmergencyBanner";
import CTASection from "@/components/CTASection";
import Footer from "@/components/Footer";
import DashboardFAB from "@/components/DashboardFAB";
import ConfamHealthBanner from "@/components/ConfamHealthBanner";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        <HowItWorksSection />
        <HeroSection />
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
