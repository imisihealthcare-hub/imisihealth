import { Button } from "@/components/ui/button";
import { Phone, AlertCircle, ArrowRight, Clock } from "lucide-react";

const EmergencyBanner = () => {
  return (
    <section id="emergency" className="py-16 bg-destructive/5 border-y border-destructive/20">
      <div className="container mx-auto px-4">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-8 bg-card rounded-2xl p-8 border border-destructive/30 shadow-card relative overflow-hidden">
          {/* Coming Soon Badge */}
          <div className="absolute top-4 right-4 px-3 py-1 bg-accent/20 border border-accent/40 rounded-full">
            <span className="text-xs font-semibold text-accent flex items-center gap-1">
              <Clock className="w-3 h-3" />
              Coming Soon
            </span>
          </div>

          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-xl bg-destructive/10 flex items-center justify-center shrink-0">
              <AlertCircle className="w-7 h-7 text-destructive" />
            </div>
            <div>
              <h3 className="text-2xl font-bold text-foreground mb-2">Need Emergency Care?</h3>
              <p className="text-muted-foreground max-w-xl">
                Our emergency response system connects you with the nearest available healthcare facility instantly. Available 24/7 for medical emergencies.
              </p>
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-3 shrink-0 opacity-50 pointer-events-none">
            <Button variant="destructive" size="lg" disabled>
              <Phone className="w-5 h-5 mr-2" />
              Emergency Hotline
            </Button>
            <Button variant="outline" size="lg" disabled>
              Find Nearest Hospital
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default EmergencyBanner;
