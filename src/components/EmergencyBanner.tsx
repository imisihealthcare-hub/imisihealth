import { useState } from "react";
import { Button } from "@/components/ui/button";
import { AlertCircle, Zap } from "lucide-react";
import { toast } from "sonner";
import EmergencyIntakeWizard from "@/components/EmergencyIntakeWizard";

const EmergencyBanner = () => {
  const [open, setOpen] = useState(false);

  const handleGetCare = () => {
    toast.success("Starting your care request", {
      description: "Answer a few quick questions — under 10 minutes.",
    });
    setOpen(true);
  };

  return (
    <section id="emergency" className="py-16 bg-red-500/5 border-y border-red-500/20">
      <div className="container mx-auto px-4">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-8 bg-card rounded-2xl p-8 border border-red-500/30 shadow-card">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-xl bg-red-500/10 flex items-center justify-center shrink-0">
              <AlertCircle className="w-7 h-7 text-red-500" />
            </div>
            <div>
              <div className="flex items-center gap-3 mb-2 flex-wrap">
                <h3 className="text-2xl font-bold text-foreground">
                  Need Care Right Now?
                </h3>
                <span className="px-3 py-1 bg-primary/10 text-primary text-sm font-semibold rounded-full border border-primary/20 flex items-center gap-1">
                  <Zap className="w-3 h-3" /> Under 10 minutes
                </span>
              </div>
              <p className="text-muted-foreground max-w-xl">
                Answer a few quick questions and we'll route you to the right consultation, diagnostics, treatment, or pharmacy option — fast.
              </p>
            </div>
          </div>

          <div className="hidden md:flex shrink-0">
            <Button
              size="lg"
              onClick={handleGetCare}
              className="bg-red-600 hover:bg-red-700 text-white shadow-md"
            >
              <Zap className="w-5 h-5 mr-2" />
              Get Care Now
            </Button>
          </div>
        </div>
      </div>

      {/* Mobile sticky CTA */}
      <div className="md:hidden fixed bottom-4 inset-x-4 z-40">
        <Button
          size="lg"
          onClick={handleGetCare}
          className="w-full bg-red-600 hover:bg-red-700 text-white shadow-xl shadow-red-600/30 h-14 text-base font-semibold rounded-2xl"
        >
          <Zap className="w-5 h-5 mr-2" />
          Get Care Now
        </Button>
      </div>

      <EmergencyIntakeWizard open={open} onOpenChange={setOpen} />
    </section>
  );
};

export default EmergencyBanner;
