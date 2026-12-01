import { CachedDataNotice } from "./CachedDataNotice";
import { useQuery } from "@tanstack/react-query";
import {
  getCurrentWeather,
  formatTemperature,
  ApiInvalidResponseError,
  type ApiError,
} from "@/services/openmeteo";
import { WeatherIcon } from "./WeatherIcon";
import { ApiErrorState } from "./ApiErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import { Stat } from "@/components/ui/surface";
import { Droplets, Gauge, MapPin, Thermometer, Wind } from "lucide-react";
import type { Location } from "@/data/locations";

interface CurrentWeatherCardProps {
  location: Location;
}

export const CurrentWeatherCard = ({ location }: CurrentWeatherCardProps) => {
  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ["currentWeather", location.climaTempoCod],
    queryFn: () => getCurrentWeather(location.climaTempoCod),
    refetchInterval: 60 * 60 * 1000,
    retry: (attempt, err) => (err as ApiError)?.retryable !== false && attempt < 2,
  });

  if (isLoading) {
    return <CurrentWeatherSkeleton />;
  }

  if (error || !data) {
    return (
      <div className="surface p-4">
        <ApiErrorState
          error={error ?? new ApiInvalidResponseError(`Sem dados para ${location.local}`, "current")}
          endpoint="current"
          onRetry={() => void refetch()}
          isRetrying={isFetching}
        />
      </div>
    );
  }

  const weather = data.data;

  return (
    <section className="surface p-4 sm:p-5" aria-label={`Condições atuais em ${location.city}`}>
      <CachedDataNotice data={data} />

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="data-label flex items-center gap-1.5">
            <MapPin className="h-3 w-3" aria-hidden="true" />
            {location.state}
          </p>
          <h1 className="mt-1 truncate text-xl font-semibold sm:text-2xl">{location.local}</h1>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {location.city} · {location.uniorg}
          </p>
        </div>
        <WeatherIcon condition={weather.icon} size="lg" />
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-x-5 gap-y-2">
        <div className="flex items-baseline gap-1">
          <span className="temp-hero text-6xl text-foreground sm:text-7xl">
            {formatTemperature(weather.temperature)}
          </span>
        </div>
        <div className="min-w-0 pb-1">
          <p className="text-sm font-medium">{weather.condition}</p>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Thermometer className="h-3.5 w-3.5" aria-hidden="true" />
            Sensação de {formatTemperature(weather.sensation)}
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat
          label="Umidade"
          value={Math.round(weather.humidity)}
          unit="%"
          icon={Droplets}
          tone="rain"
        />
        <Stat
          label="Vento"
          value={Math.round(weather.wind_velocity)}
          unit="km/h"
          icon={Wind}
          tone="neutral"
        />
        <Stat
          label="Pressão"
          value={Math.round(weather.pressure)}
          unit="hPa"
          icon={Gauge}
          tone="neutral"
        />
        <Stat
          label="Direção"
          value={weather.wind_direction || "—"}
          icon={Wind}
          tone="neutral"
        />
      </div>
    </section>
  );
};

const CurrentWeatherSkeleton = () => (
  <div className="surface p-4 sm:p-5">
    <Skeleton className="h-3 w-24" />
    <Skeleton className="mt-2 h-6 w-44" />
    <Skeleton className="mt-4 h-16 w-32" />
    <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
      {[...Array(4)].map((_, i) => (
        <Skeleton key={i} className="h-16 rounded-md" />
      ))}
    </div>
  </div>
);
