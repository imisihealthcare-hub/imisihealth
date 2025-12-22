import Header from "@/components/Header";
import HowItWorksSection from "@/components/HowItWorksSection";
import HeroSection from "@/components/HeroSection";
import ServicesSection from "@/components/ServicesSection";
import StatsSection from "@/components/StatsSection";
import ProvidersSection from "@/components/ProvidersSection";
import EmergencyBanner from "@/components/EmergencyBanner";
import CTASection from "@/components/CTASection";
import Footer from "@/components/Footer";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        <HowItWorksSection />
        <HeroSection />
        <ServicesSection />
        <ProvidersSection />
        <StatsSection />
        <EmergencyBanner />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
};

export default Index;
