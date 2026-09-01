import { useState } from "react";
import { X, ShieldCheck, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

const ConfamHealthBanner = () => {
  const [isVisible, setIsVisible] = useState(true);
  const navigate = useNavigate();

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 md:bottom-6 md:left-auto md:right-6 md:max-w-md z-50 animate-slide-up">
      <div className="relative rounded-2xl shadow-2xl overflow-hidden text-white" style={{ backgroundColor: "#19006C" }}>
        <button
          onClick={() => setIsVisible(false)}
          className="absolute top-3 right-3 p-1 rounded-full hover:bg-white/20 transition-colors"
          aria-label="Close banner"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="p-5 md:p-6">
          <div className="flex items-center gap-2 mb-3">
            <ShieldCheck className="w-5 h-5 text-white/80" />
            <span className="text-white/80 text-xs font-semibold uppercase tracking-wider">
              Confam Health
            </span>
          </div>

          <p className="text-lg font-bold leading-snug mb-1" style={{ color: "#FFC94A" }}>
            NHIA-compliant micro-health insurance plan you can trust 24/7
          </p>


          <p className="text-white/90 text-sm mb-4">
            From ₦2,160/month: consultations, drugs, lab tests, emergency evacuation and hospital admission — up to ₦400,000 cover a year.
          </p>

          <Button
            size="sm"
            className="bg-white text-[#19006C] hover:bg-white/90 font-semibold w-full"
            onClick={() => {
              setIsVisible(false);
              navigate("/confam-health");
            }}
          >
            See plans & enroll
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ConfamHealthBanner;
