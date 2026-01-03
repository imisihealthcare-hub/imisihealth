import { useCountUp } from '@/hooks/useCountUp';

interface AnimatedStatProps {
  value: number;
  suffix?: string;
  prefix?: string;
  label: string;
  duration?: number;
  className?: string;
  valueClassName?: string;
  labelClassName?: string;
  darkModeOverride?: boolean;
}

const AnimatedStat = ({
  value,
  suffix = '',
  prefix = '',
  label,
  duration = 2000,
  className = '',
  valueClassName,
  labelClassName,
  darkModeOverride = false
}: AnimatedStatProps) => {
  const { count, ref } = useCountUp({ end: value, duration });

  const defaultValueClass = 'text-4xl md:text-5xl font-bold text-primary-foreground mb-2';
    
  const defaultLabelClass = 'text-primary-foreground/80 font-medium';

  return (
    <div ref={ref} className={`text-center ${className}`}>
      <p className={valueClassName || defaultValueClass}>
        {prefix}{count.toLocaleString()}{suffix}
      </p>
      <p className={labelClassName || defaultLabelClass}>{label}</p>
    </div>
  );
};

export default AnimatedStat;
