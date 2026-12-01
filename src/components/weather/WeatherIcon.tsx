import {
  Sun,
  Moon,
  Cloud,
  CloudRain,
  CloudLightning,
  CloudSnow,
  CloudFog,
  CloudSun,
  CloudMoon,
  Droplets,
  Wind,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface WeatherIconProps {
  condition: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}

const sizeClasses = {
  xs: "h-4 w-4",
  sm: "h-5 w-5",
  md: "h-8 w-8",
  lg: "h-10 w-10",
  xl: "h-14 w-14",
};

/**
 * Single icon family, single stroke weight. Color encodes the family of
 * condition using the data tokens and is always paired with a text label
 * somewhere in the same card, never color alone.
 */
export const WeatherIcon = ({ condition, size = "md", className }: WeatherIconProps) => {
  const code = condition?.toLowerCase() || "";
  const base = cn(sizeClasses[size], className);

  const render = () => {
    if (code.includes("1n")) return <Moon className={cn(base, "text-data-cold")} aria-hidden="true" />;
    if (code === "1" || code.includes("sol") || code.includes("clear"))
      return <Sun className={cn(base, "text-data-warn")} aria-hidden="true" />;
    if (code.includes("2n") || (code.includes("parcialmente") && code.includes("noite")))
      return <CloudMoon className={cn(base, "text-data-cold")} aria-hidden="true" />;
    if (code.includes("2") || code.includes("parcialmente") || code.includes("nublado parcial"))
      return <CloudSun className={cn(base, "text-data-warn")} aria-hidden="true" />;
    if (code.includes("4t") || code.includes("trovoada") || code.includes("tempest"))
      return <CloudLightning className={cn(base, "text-data-warn")} aria-hidden="true" />;
    if (code.includes("4") || code.includes("5") || code.includes("chuva") || code.includes("rain"))
      return <CloudRain className={cn(base, "text-data-rain")} aria-hidden="true" />;
    if (code.includes("8") || code.includes("neve") || code.includes("snow"))
      return <CloudSnow className={cn(base, "text-data-cold")} aria-hidden="true" />;
    if (code.includes("9") || code.includes("neblina") || code.includes("fog"))
      return <CloudFog className={cn(base, "text-muted-foreground")} aria-hidden="true" />;
    if (code.includes("3") || code.includes("nublado") || code.includes("cloud"))
      return <Cloud className={cn(base, "text-muted-foreground")} aria-hidden="true" />;

    return <Sun className={cn(base, "text-data-warn")} aria-hidden="true" />;
  };

  return <span className="inline-flex shrink-0 items-center justify-center">{render()}</span>;
};

interface WeatherStatProps {
  icon: "droplets" | "wind" | "cloud";
  label: string;
  value: string;
  className?: string;
}

export const WeatherStat = ({ icon, label, value, className }: WeatherStatProps) => {
  const icons = {
    droplets: <Droplets className="h-3.5 w-3.5 text-data-rain" aria-hidden="true" />,
    wind: <Wind className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />,
    cloud: <Cloud className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />,
  };

  return (
    <div className={cn("flex items-center gap-1.5 text-xs", className)}>
      {icons[icon]}
      <span className="text-muted-foreground">{label}</span>
      <span className="numeric font-medium text-foreground">{value}</span>
    </div>
  );
};
