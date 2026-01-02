import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";

const CTASection = () => {
  const navigate = useNavigate();

  return (
    <section className="py-20 md:py-28 bg-white relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full blur-3xl" style={{ backgroundColor: 'rgba(0, 14, 195, 0.05)' }} />
      </div>

      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-3xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-secondary/10 rounded-full text-secondary text-sm font-medium mb-6">
            <Sparkles className="w-4 h-4" />
            Start Your Healthcare Journey
          </div>
          
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-6" style={{ color: '#000ec3' }}>
            Quality Healthcare is Just
            <br />
            <span className="text-gradient-primary">a Click Away</span>
          </h2>
          
          <p className="text-lg text-muted-foreground mb-10 max-w-xl mx-auto">
            Join thousands of patients who have found better, faster healthcare through imisi Health. Your journey to wellness starts now.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button variant="hero" size="xl" onClick={() => navigate("/patient-auth")}>
              Find Care Now
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
            <Button variant="outline" size="xl" onClick={() => navigate("/provider-auth")}>
              Join as Provider
            </Button>
          </div>

          <p className="text-sm text-muted-foreground mt-6">
            No subscription required • Pay only for services you use
          </p>
        </div>
      </div>
    </section>
  );
};

export default CTASection;
