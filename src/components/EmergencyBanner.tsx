import { useState } from "react";
import { Button } from "@/components/ui/button";
import { AlertCircle, ArrowRight, Zap } from "lucide-react";
import EmergencyIntakeWizard from "@/components/EmergencyIntakeWizard";

const EmergencyBanner = () => {
  const [open, setOpen] = useState(false);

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

          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <Button variant="destructive" size="lg" onClick={() => setOpen(true)}>
              <Zap className="w-5 h-5 mr-2" />
              Get Care Now
            </Button>
            <Button variant="outline" size="lg" onClick={() => setOpen(true)}>
              Start Intake
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </div>
      </div>

      <EmergencyIntakeWizard open={open} onOpenChange={setOpen} />
    </section>
  );
};

export default EmergencyBanner;
