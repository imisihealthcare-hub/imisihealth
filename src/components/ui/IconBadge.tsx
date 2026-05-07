import * as React from "react";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type IconBadgeVariant = "primary" | "secondary";
export type IconBadgeSize = "xs" | "sm" | "md" | "lg" | "xl";

interface IconBadgeProps {
  /** Lucide icon component, or any component that accepts className */
  icon: LucideIcon | React.ComponentType<{ className?: string }>;
  variant?: IconBadgeVariant;
  size?: IconBadgeSize;
  className?: string;
  iconClassName?: string;
  inline?: boolean;
}

const containerSize: Record<IconBadgeSize, string> = {
  xs: "w-8 h-8 rounded-lg",
  sm: "w-10 h-10 rounded-lg",
  md: "w-12 h-12 rounded-xl",
  lg: "w-14 h-14 rounded-xl",
  xl: "w-16 h-16 rounded-2xl",
};

const iconSize: Record<IconBadgeSize, string> = {
  xs: "w-4 h-4",
  sm: "w-5 h-5",
  md: "w-6 h-6",
  lg: "w-7 h-7",
  xl: "w-8 h-8",
};

const variantClasses: Record<IconBadgeVariant, { bg: string; icon: string }> = {
  primary: {
    bg: "bg-primary/10 dark:bg-[#000ec3]",
    icon: "text-primary dark:text-white",
  },
  secondary: {
    bg: "bg-secondary/10 dark:bg-[#000ec3]",
    icon: "text-secondary dark:text-white",
  },
};

/**
 * IconBadge — the canonical icon container used across the imisi UI.
 * Renders a lucide icon centered inside a tinted rounded square.
 *
 * Use for decorative / category / feature icons.
 * Do NOT use inside buttons, form inputs, table rows, or for tiny inline metadata icons.
 */
const IconBadge = ({
  icon: Icon,
  variant = "primary",
  size = "md",
  className,
  iconClassName,
  inline = false,
}: IconBadgeProps) => {
  const v = variantClasses[variant];
  return (
    <div
      className={cn(
        inline ? "inline-flex" : "flex",
        "items-center justify-center flex-shrink-0 transition-colors",
        containerSize[size],
        v.bg,
        className
      )}
    >
      <Icon className={cn(iconSize[size], v.icon, iconClassName)} />
    </div>
  );
};

export default IconBadge;
