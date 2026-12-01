import { useQuery } from "@tanstack/react-query";
import { getCurrentWeather } from "@/services/openmeteo";
import type { CurrentWeather } from "@/services/openmeteo";
import { WeatherIcon } from "./WeatherIcon";
import { Skeleton } from "@/components/ui/skeleton";
import type { Location } from "@/data/locations";
import { cn } from "@/lib/utils";
import { Droplets, MapPin, Wind } from "lucide-react";

interface LocationCardProps {
  location: Location;
  onClick: () => void;
  isSelected?: boolean;
  weather?: CurrentWeather;
  isLoading?: boolean;
}

export const LocationCard = ({ location, onClick, isSelected, weather: externalWeather, isLoading: externalLoading }: LocationCardProps) => {
  const useExternal = externalWeather !== undefined || externalLoading !== undefined;
  const { data: internalData, isLoading: internalLoading, error: internalError } = useQuery({
    queryKey: ["currentWeather", location.climaTempoCod],
    queryFn: () => getCurrentWeather(location.climaTempoCod),
    refetchInterval: 60 * 60 * 1000,
    retry: 1,
    staleTime: 60 * 60 * 1000,
    enabled: !useExternal,
  });

  const data = useExternal
    ? externalWeather
      ? { data: externalWeather }
      : undefined
    : internalData;
  const isLoading = useExternal ? (externalLoading ?? false) : internalLoading;
  const error = useExternal ? (externalWeather ? null : new Error("no-data")) : internalError;

  const weather = data?.data;
  const hasError = Boolean(error) || !weather;

  if (isLoading) {
    return (
      <div className="surface p-4">
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-8 w-16" />
          <Skeleton className="h-3 w-full" />
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={isSelected ? "true" : undefined}
      className={cn(
        "surface surface-interactive flex w-full flex-col gap-3 p-4 text-left",
        isSelected && "ring-1 ring-primary/60",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold leading-tight">{location.city}</h3>
          <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground">
            <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
            {location.state}
          </p>
        </div>
        {!hasError && weather && <WeatherIcon condition={weather.icon} size="sm" />}
      </div>

      {!hasError && weather ? (
        <>
          <div className="flex items-baseline gap-1.5">
            <span className="temp-hero text-3xl text-foreground">
              {Math.round(weather.temperature)}
            </span>
            <span className="text-sm text-muted-foreground">°C</span>
            <span className="ml-auto truncate text-xs text-muted-foreground">
              {weather.condition}
            </span>
          </div>

          <dl className="grid grid-cols-2 gap-2 border-t border-border pt-2.5 text-xs">
            <div className="flex items-center gap-1.5">
              <Droplets className="h-3.5 w-3.5 shrink-0 text-data-rain" aria-hidden="true" />
              <dt className="sr-only">Umidade</dt>
              <dd className="numeric text-muted-foreground">{Math.round(weather.humidity)}%</dd>
            </div>
            <div className="flex items-center justify-end gap-1.5">
              <Wind className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <dt className="sr-only">Vento</dt>
              <dd className="numeric text-muted-foreground">
                {Math.round(weather.wind_velocity)} km/h
              </dd>
            </div>
          </dl>
        </>
      ) : (
        <div className="flex items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
          <span>Leitura indisponível</span>
          <span className="data-label">offline</span>
        </div>
      )}
    </button>
  );
};
