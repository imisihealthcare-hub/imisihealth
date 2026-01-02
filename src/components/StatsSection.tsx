import AnimatedStat from './AnimatedStat';

const stats = [
  { value: 100, suffix: "+", label: "Patients Served" },
  { value: 1800, suffix: "+", label: "Healthcare Providers" },
  { value: 10, prefix: "<", suffix: " min", label: "Average Match Time" },
  { value: 5, suffix: "/5", label: "Patient Satisfaction" },
];

const StatsSection = () => {
  return (
    <section className="py-16 md:py-20 bg-white relative overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute top-0 left-0 w-40 h-40 rounded-full blur-3xl" style={{ backgroundColor: '#000ec3' }} />
        <div className="absolute bottom-0 right-0 w-60 h-60 rounded-full blur-3xl" style={{ backgroundColor: '#000ec3' }} />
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
              valueClassName="text-4xl md:text-5xl font-bold mb-2"
              labelClassName="font-medium"
              valueStyle={{ color: '#000ec3' }}
              labelStyle={{ color: '#000ec3', opacity: 0.8 }}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default StatsSection;
