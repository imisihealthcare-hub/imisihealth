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
      <div className="relative bg-emerald-600 text-white rounded-2xl shadow-2xl overflow-hidden">
        {/* Close button */}
        <button
          onClick={() => setIsVisible(false)}
          className="absolute top-3 right-3 p-1 rounded-full hover:bg-white/20 transition-colors"
          aria-label="Close banner"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="p-5 md:p-6">
          <div className="flex items-center gap-2 mb-3">
            <ShieldCheck className="w-5 h-5 text-emerald-200" />
            <span className="text-emerald-100 text-xs font-semibold uppercase tracking-wider">Confam Health</span>
          </div>

          <p className="text-lg font-bold leading-snug mb-1">
            Enjoy fast & personalized health insurance for just{" "}
            <span className="text-yellow-300">₦26,400/year</span>
          </p>
          <p className="text-emerald-100 text-sm mb-4">
            No delays, no waiting — just access to quality care, when and how you need it.
          </p>

          <Button
            size="sm"
            className="bg-white text-emerald-700 hover:bg-emerald-50 font-semibold w-full"
            onClick={() => {
              setIsVisible(false);
              navigate("/confamhealth");
            }}
          >
            Learn More
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ConfamHealthBanner;
