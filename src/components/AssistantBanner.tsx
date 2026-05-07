import { useState } from "react";
import { X, Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

const AssistantBanner = () => {
  const [isVisible, setIsVisible] = useState(true);
  const navigate = useNavigate();

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 md:bottom-6 md:left-auto md:right-6 md:max-w-md z-50 animate-slide-up">
      <div className="relative rounded-2xl shadow-2xl overflow-hidden text-white" style={{ backgroundColor: "#000ec3" }}>
        <button
          onClick={() => setIsVisible(false)}
          className="absolute top-3 right-3 p-1 rounded-full hover:bg-white/20 transition-colors"
          aria-label="Close banner"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="p-5 md:p-6">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-5 h-5 text-white/80" />
            <span className="text-white/80 text-xs font-semibold uppercase tracking-wider">
              Flora · imisi Health Assistant
            </span>
          </div>

          <p className="text-lg font-bold leading-snug mb-1">
            Get care in <span className="text-yellow-300">under 10 minutes</span>
          </p>
          <p className="text-white/90 text-sm mb-4">
            Chat with Flora on imisi Health to triage symptoms, match with verified providers, book and pay — end-to-end.
          </p>

          <Button
            size="sm"
            className="bg-white text-[#000ec3] hover:bg-white/90 font-semibold w-full"
            onClick={() => {
              setIsVisible(false);
              navigate("/dashboard/assistant");
            }}
          >
            Chat with Flora
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default AssistantBanner;
