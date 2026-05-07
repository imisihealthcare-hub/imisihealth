import AnimatedStat from './AnimatedStat';

const stats = [
  { value: 100, suffix: "+", label: "Patients Served" },
  { value: 1800, suffix: "+", label: "Healthcare Providers" },
  { value: 10, prefix: "<", suffix: " min", label: "Average Match Time" },
  { value: 5, suffix: "/5", label: "Patient Satisfaction" },
];

const StatsSection = () => {
  return (
    <section className="py-16 md:py-20 gradient-primary relative overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-0 left-0 w-40 h-40 bg-primary-foreground rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-0 w-60 h-60 bg-primary-foreground rounded-full blur-3xl" />
      </div>

      <div className="container mx-auto px-4 relative z-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-12">
          {stats.map((stat) => (
            <AnimatedStat
              key={stat.label}
              value={stat.value}
              suffix={stat.suffix}
              prefix={stat.prefix}
              label={stat.label}
              duration={2000}
              darkModeOverride
            />
          ))}
        </div>

        {/* Trusted Partners */}
        <div className="mt-14 md:mt-16">
          <p className="text-center text-primary-foreground/80 text-sm md:text-base mb-6 uppercase tracking-wider">
            Trusted Partners
          </p>
          <div className="relative overflow-hidden py-4 bg-white rounded-lg">
            <div className="flex animate-marquee gap-12 items-center px-4">
              {[...Array(2)].map((_, setIndex) => (
                <div key={setIndex} className="flex gap-12 items-center shrink-0">
                  <img src="/incubators/bridge-for-billions.svg" alt="Bridge for Billions" className="h-10 md:h-12 w-auto object-contain" />
                  <img src="/incubators/ventures-platform.png" alt="Ventures Platform" className="h-10 md:h-12 w-auto object-contain" />
                  <img src="/incubators/techcabal.png" alt="TechCabal" className="h-8 md:h-10 w-auto object-contain" />
                  <img src="/incubators/insead-ai-venture-lab.jpeg" alt="INSEAD AI Venture Lab" className="h-10 md:h-12 w-auto object-contain" />
                  <img src="/incubators/vc4a.png" alt="VC4A" className="h-10 md:h-12 w-auto object-contain" />
                  <img src="/incubators/cv-labs.png" alt="CV Labs" className="h-10 md:h-12 w-auto object-contain" />
                  <img src="/incubators/lisk.jpeg" alt="Lisk" className="h-10 md:h-12 w-auto object-contain" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default StatsSection;
