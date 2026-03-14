import Header from "@/components/Header";
import HeroSection from "@/components/HeroSection";
import ServicesSection from "@/components/ServicesSection";
import HowItWorksSection from "@/components/HowItWorksSection";
import StatsSection from "@/components/StatsSection";
import ProvidersSection from "@/components/ProvidersSection";
import EmergencyBanner from "@/components/EmergencyBanner";
import CTASection from "@/components/CTASection";
import Footer from "@/components/Footer";
import ConfamHealthBanner from "@/components/ConfamHealthBanner";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { LayoutDashboard } from "lucide-react";

const Index = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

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

      {/* Floating dashboard shortcut for logged-in patients */}
      {user && (
        <button
          onClick={() => navigate("/dashboard")}
          className="fixed bottom-6 right-6 z-50 bg-primary text-primary-foreground p-4 rounded-full shadow-lg hover:shadow-xl transition-all hover:scale-105 active:scale-95"
          aria-label="Go to Dashboard"
        >
          <LayoutDashboard className="w-6 h-6" />
        </button>
      )}
    </div>
  );
};

export default Index;
