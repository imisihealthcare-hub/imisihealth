import { Button } from "@/components/ui/button";
import { Phone, AlertCircle, ArrowRight } from "lucide-react";

const EmergencyBanner = () => {
  return (
    <section id="emergency" className="py-16 bg-red-500/5 border-y border-red-500/20">
      <div className="container mx-auto px-4">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-8 bg-card rounded-2xl p-8 border border-red-500/30 shadow-card">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-xl bg-red-500/10 flex items-center justify-center shrink-0">
              <AlertCircle className="w-7 h-7 text-red-500" />
            </div>
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h3 className="text-2xl font-bold text-foreground">
                  Need Emergency Care?
                </h3>
                <span className="px-3 py-1 bg-amber-500/20 text-amber-600 text-sm font-semibold rounded-full border border-amber-500/30">
                  Coming Soon
                </span>
              </div>
              <p className="text-muted-foreground max-w-xl">
                Our emergency response system connects you with the nearest available healthcare facility instantly. Available 24/7 for medical emergencies.
              </p>
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <Button variant="destructive" size="lg">
              <Phone className="w-5 h-5 mr-2" />
              Emergency Hotline
            </Button>
            <Button variant="outline" size="lg">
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
