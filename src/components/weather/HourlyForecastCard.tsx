import { CachedDataNotice } from "./CachedDataNotice";
import { useQuery } from "@tanstack/react-query";
import { get72HourForecast, ApiInvalidResponseError } from "@/services/openmeteo";
import { ApiErrorState } from "./ApiErrorState";
import { WeatherIcon } from "./WeatherIcon";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Clock, Droplets, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Location } from "@/data/locations";

interface HourlyForecastCardProps {
  location: Location;
}

type HourEntry = {
  date: string;
  date_br: string;
  hour: string;
  temp: number;
  humidity: number;
  rain: number;
  wind_direction: string;
  wind_velocity: number;
};

const asNumber = (value: unknown, fallback = 0): number => {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
};

const asString = (value: unknown, fallback = ""): string =>
  typeof value === "string" ? value : fallback;

const parseHours = (payload: unknown): HourEntry[] => {
  const data = payload as { data?: unknown } | undefined;
  if (!data?.data) return [];

  const entries: HourEntry[] = [];

  if (Array.isArray(data.data)) {
    for (const raw of data.data) {
      if (typeof raw !== "object" || raw === null) continue;
      const item = raw as Record<string, unknown>;
      const date = asString(item.date);
      const hourMatch = date.match(/(?:T| )(\d{2}):\d{2}/);

      const rainRaw = item.rain as Record<string, unknown> | number | undefined;
      const rain =
        typeof rainRaw === "object" && rainRaw !== null
          ? asNumber(rainRaw.precipitation)
          : asNumber(rainRaw);

      const humidityRaw = item.humidity as Record<string, unknown> | number | undefined;
      const humidity =
        typeof humidityRaw === "object" && humidityRaw !== null
          ? asNumber(humidityRaw.humidity)
          : asNumber(humidityRaw);

      const tempRaw = item.temperature as Record<string, unknown> | number | undefined;
      const temp =
        typeof tempRaw === "object" && tempRaw !== null
          ? asNumber(tempRaw.temperature)
          : asNumber(tempRaw ?? item.temp);

      const windRaw = item.wind as Record<string, unknown> | undefined;

      entries.push({
        date,
        date_br: asString(item.date_br),
        hour: asString(item.hour) || (hourMatch ? `${hourMatch[1]}h` : ""),
        temp,
        humidity,
        rain,
        wind_direction: asString(windRaw?.direction ?? item.wind_direction),
        wind_velocity: asNumber(windRaw?.velocity ?? item.wind_velocity),
      });
    }
    return entries;
  }

  const obj = data.data as Record<string, unknown>;
  if (Array.isArray(obj.hour_to_hour)) {
    for (const raw of obj.hour_to_hour) {
      if (typeof raw !== "object" || raw === null) continue;
      const hour = raw as Record<string, unknown>;
      entries.push({
        date: asString(obj.date),
        date_br: asString(obj.date_br),
        hour: asString(hour.hour),
        temp: asNumber(hour.temp),
        humidity: asNumber(hour.humidity),
        rain: asNumber(hour.rain),
        wind_direction: asString(hour.wind_direction),
        wind_velocity: asNumber(hour.wind_velocity),
      });
    }
  }

  return entries;
};

export const HourlyForecastCard = ({ location }: HourlyForecastCardProps) => {
  const { data, isLoading, isFetching, error, refetch, dataUpdatedAt } = useQuery({
    queryKey: ["hourlyForecast", location.climaTempoCod],
    queryFn: () => get72HourForecast(location.climaTempoCod),
    retry: 2,
    staleTime: 60 * 60 * 1000,
  });

  if (isLoading) {
    return <HourlyForecastSkeleton />;
  }

  const allHours = parseHours(data);
  const hasData = allHours.length > 0;
  const lastUpdated = dataUpdatedAt ? new Date(dataUpdatedAt) : null;

  if (error || !hasData) {
    return (
      <section className="surface p-4" aria-labelledby="hourly-title">
        <h2 id="hourly-title" className="flex items-center gap-2 text-sm font-semibold">
          <Clock className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          Próximas 72 horas
        </h2>
        <ApiErrorState
          error={
            error ??
            new ApiInvalidResponseError("Previsão horária indisponível para esta localidade", "hours72")
          }
          endpoint="hours72"
          onRetry={() => void refetch()}
          isRetrying={isFetching}
        />
      </section>
    );
  }

  const hoursByDay: Record<string, HourEntry[]> = {};
  allHours.forEach((hour) => {
    const dayKey = hour.date.split(/[ T]/)[0];
    if (!hoursByDay[dayKey]) hoursByDay[dayKey] = [];
    hoursByDay[dayKey].push(hour);
  });
  const days = Object.entries(hoursByDay).slice(0, 3);

  return (
    <section className="surface p-4 sm:p-5" aria-labelledby="hourly-title">
      <CachedDataNotice data={data} />
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <h2 id="hourly-title" className="text-sm font-semibold">
            Próximas 72 horas
          </h2>
          <span className="numeric text-xs text-subtle">{allHours.length}h</span>
        </div>
        <div className="flex items-center gap-2">
          {lastUpdated && (
            <span className="numeric text-xs text-subtle">
              {lastUpdated.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
            </span>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => void refetch()}
            disabled={isFetching}
            aria-label="Atualizar previsão horária"
            className="h-8 w-8"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin")} aria-hidden="true" />
          </Button>
        </div>
      </div>

      <ScrollArea className="mt-3 w-full">
        <div className="flex gap-1.5 pb-2">
          {allHours.slice(0, 24).map((hour, index) => {
            const isNow = index === 0;
            const hourLabel = hour.hour
              ? hour.hour.includes("h")
                ? hour.hour
                : `${hour.hour.slice(0, 2)}h`
              : `${index}h`;

            return (
              <div
                key={`${hour.date}-${index}`}
                className={cn(
                  "flex min-w-[76px] flex-col items-center gap-1.5 rounded-md px-2 py-2.5",
                  isNow ? "bg-surface-2 ring-1 ring-primary/40" : "bg-surface-2/50",
                )}
              >
                <span className={cn("data-label", isNow ? "text-primary" : "text-muted-foreground")}>
                  {isNow ? "Agora" : hourLabel}
                </span>
                <span className="numeric text-base font-semibold">{Math.round(hour.temp)}°</span>
                {hour.rain > 0 ? (
                  <span className="flex items-center gap-0.5 text-xs text-data-rain">
                    <Droplets className="h-3 w-3" aria-hidden="true" />
                    <span className="numeric">{hour.rain.toFixed(1)}</span>
                  </span>
                ) : (
                  <span className="flex items-center gap-0.5 text-xs text-muted-foreground">
                    <Droplets className="h-3 w-3" aria-hidden="true" />
                    <span className="numeric">{Math.round(hour.humidity)}%</span>
                  </span>
                )}
              </div>
            );
          })}
        </div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>

      {days.length > 1 && (
        <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-border pt-3">
          {days.map(([dayKey, hours], index) => {
            const temps = hours.map((h) => h.temp);
            const minTemp = Math.min(...temps);
            const maxTemp = Math.max(...temps);
            const dateParts = dayKey.split("-");
            const dayLabel =
              index === 0 ? "Hoje" : index === 1 ? "Amanhã" : `${dateParts[2]}/${dateParts[1]}`;

            return (
              <div key={dayKey} className="min-w-0">
                <dt className="truncate text-xs text-muted-foreground">{dayLabel}</dt>
                <dd className="numeric mt-0.5 text-sm font-medium">
                  {Math.round(minTemp)}° <span className="text-subtle">/</span>{" "}
                  {Math.round(maxTemp)}°
                </dd>
              </div>
            );
          })}
        </dl>
      )}
    </section>
  );
};

const HourlyForecastSkeleton = () => (
  <div className="surface p-4">
    <Skeleton className="h-4 w-36" />
    <div className="mt-3 flex gap-1.5 overflow-hidden">
      {[...Array(8)].map((_, i) => (
        <Skeleton key={i} className="h-20 w-[76px] shrink-0 rounded-md" />
      ))}
    </div>
  </div>
);
