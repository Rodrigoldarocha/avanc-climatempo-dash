import * as React from "react";
import { cn } from "@/lib/utils";

export type Tone = "neutral" | "accent" | "danger" | "warn" | "ok" | "rain" | "hot" | "cold";
type IconType = React.ComponentType<{ className?: string }>;

const toneText: Record<Tone, string> = {
  neutral: "text-foreground",
  accent: "text-primary",
  danger: "text-destructive",
  warn: "text-data-warn",
  ok: "text-data-ok",
  rain: "text-data-rain",
  hot: "text-data-hot",
  cold: "text-data-cold",
};

const tonePill: Record<Tone, string> = {
  neutral: "border-border text-muted-foreground",
  accent: "border-primary/30 bg-primary/10 text-primary",
  danger: "border-destructive/35 bg-destructive/10 text-destructive",
  warn: "border-data-warn/35 bg-data-warn/10 text-data-warn",
  ok: "border-data-ok/35 bg-data-ok/10 text-data-ok",
  rain: "border-data-rain/35 bg-data-rain/10 text-data-rain",
  hot: "border-data-hot/35 bg-data-hot/10 text-data-hot",
  cold: "border-data-cold/35 bg-data-cold/10 text-data-cold",
};

/* ------------------------------------------------------------------ */
/* Surface — the only card primitive.                                 */
/* ------------------------------------------------------------------ */

type SurfaceProps<T extends React.ElementType> = {
  as?: T;
  interactive?: boolean;
  className?: string;
  children?: React.ReactNode;
} & Omit<React.ComponentPropsWithoutRef<T>, "as" | "className" | "children">;

export function Surface<T extends React.ElementType = "div">({
  as,
  interactive,
  className,
  children,
  ...props
}: SurfaceProps<T>) {
  const Comp = (as || "div") as React.ElementType;
  return (
    <Comp
      className={cn("surface", interactive && "surface-interactive", className)}
      {...props}
    >
      {children}
    </Comp>
  );
}

/* ------------------------------------------------------------------ */
/* Section header                                                     */
/* ------------------------------------------------------------------ */

interface SectionHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  level?: 1 | 2;
  className?: string;
}

export const SectionHeader = ({
  eyebrow,
  title,
  description,
  actions,
  level = 2,
  className,
}: SectionHeaderProps) => {
  const Heading = level === 1 ? "h1" : "h2";
  return (
    <div className={cn("flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        {eyebrow && <p className="data-label mb-1.5">{eyebrow}</p>}
        <Heading className={cn("font-semibold text-foreground", level === 1 ? "text-2xl sm:text-3xl" : "text-lg")}>
          {title}
        </Heading>
        {description && (
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Pill / status chip — always icon or text, never color alone        */
/* ------------------------------------------------------------------ */

interface PillProps {
  tone?: Tone;
  icon?: IconType;
  children: React.ReactNode;
  className?: string;
}

export const Pill = ({ tone = "neutral", icon: Icon, children, className }: PillProps) => (
  <span
    className={cn(
      "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
      tonePill[tone],
      className,
    )}
  >
    {Icon && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
    {children}
  </span>
);

/* ------------------------------------------------------------------ */
/* KPI card                                                           */
/* ------------------------------------------------------------------ */

interface DataCardProps {
  label: string;
  value: React.ReactNode;
  unit?: string;
  hint?: React.ReactNode;
  icon?: IconType;
  tone?: Tone;
  onClick?: () => void;
  className?: string;
  ariaLabel?: string;
}

export const DataCard = ({
  label,
  value,
  unit,
  hint,
  icon: Icon,
  tone = "neutral",
  onClick,
  className,
  ariaLabel,
}: DataCardProps) => {
  const Comp = onClick ? "button" : "div";
  return (
    <Comp
      type={onClick ? "button" : undefined}
      onClick={onClick}
      aria-label={onClick ? ariaLabel ?? label : undefined}
      className={cn(
        "surface flex min-h-[104px] flex-col justify-between gap-3 p-4 text-left",
        onClick && "surface-interactive cursor-pointer",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="data-label">{label}</span>
        {Icon && <Icon className={cn("h-4 w-4 shrink-0", toneText[tone])} aria-hidden="true" />}
      </div>
      <div>
        <div className="flex items-baseline gap-1.5">
          <span className={cn("numeric text-3xl font-semibold leading-none", toneText[tone])}>{value}</span>
          {unit && <span className="text-xs text-muted-foreground">{unit}</span>}
        </div>
        {hint && <div className="mt-1.5 text-xs text-muted-foreground">{hint}</div>}
      </div>
    </Comp>
  );
};

/* ------------------------------------------------------------------ */
/* Inline stat — label above, value below (nested rows)               */
/* ------------------------------------------------------------------ */

interface StatProps {
  label: string;
  value: React.ReactNode;
  unit?: string;
  icon?: IconType;
  tone?: Tone;
  className?: string;
}

export const Stat = ({ label, value, unit, icon: Icon, tone = "neutral", className }: StatProps) => (
  <div className={cn("surface-inset flex flex-col gap-1.5 p-3", className)}>
    <span className="data-label flex items-center gap-1.5">
      {Icon && <Icon className={cn("h-3.5 w-3.5", toneText[tone])} aria-hidden="true" />}
      {label}
    </span>
    <span className="numeric text-base font-semibold leading-none">
      {value}
      {unit && <span className="ml-0.5 text-xs font-normal text-muted-foreground">{unit}</span>}
    </span>
  </div>
);

/* ------------------------------------------------------------------ */
/* Empty state                                                        */
/* ------------------------------------------------------------------ */

interface EmptyStateProps {
  icon: IconType;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState = ({ icon: Icon, title, description, action, className }: EmptyStateProps) => (
  <div className={cn("flex flex-col items-center justify-center gap-2 px-4 py-12 text-center", className)}>
    <div className="grid h-11 w-11 place-items-center rounded-full border border-border bg-surface-2">
      <Icon className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
    </div>
    <p className="text-sm font-medium text-foreground">{title}</p>
    {description && <p className="max-w-sm text-xs text-muted-foreground">{description}</p>}
    {action && <div className="mt-2">{action}</div>}
  </div>
);

/* ------------------------------------------------------------------ */
/* Toolbar — one visual row of filters and actions                    */
/* ------------------------------------------------------------------ */

export const Toolbar = ({ className, children }: { className?: string; children: React.ReactNode }) => (
  <div className={cn("flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between", className)}>
    {children}
  </div>
);
