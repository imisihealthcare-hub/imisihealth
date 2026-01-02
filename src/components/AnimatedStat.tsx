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
  valueStyle?: React.CSSProperties;
  labelStyle?: React.CSSProperties;
}

const AnimatedStat = ({
  value,
  suffix = '',
  prefix = '',
  label,
  duration = 2000,
  className = '',
  valueClassName = 'text-4xl md:text-5xl font-bold text-primary-foreground mb-2',
  labelClassName = 'text-primary-foreground/80 font-medium',
  valueStyle,
  labelStyle
}: AnimatedStatProps) => {
  const { count, ref } = useCountUp({ end: value, duration });

  return (
    <div ref={ref} className={`text-center ${className}`}>
      <p className={valueClassName} style={valueStyle}>
        {prefix}{count.toLocaleString()}{suffix}
      </p>
      <p className={labelClassName} style={labelStyle}>{label}</p>
    </div>
  );
};

export default AnimatedStat;
