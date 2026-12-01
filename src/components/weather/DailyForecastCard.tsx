import { CachedDataNotice } from "./CachedDataNotice";
import { useQuery } from "@tanstack/react-query";
import { get15DayForecast } from "@/services/openmeteo";
import { WeatherIcon } from "./WeatherIcon";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar, Droplets, Wind } from "lucide-react";
import type { Location } from "@/data/locations";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { EmptyState } from "@/components/ui/surface";

interface DailyForecastCardProps {
  location: Location;
}

export const DailyForecastCard = ({ location }: DailyForecastCardProps) => {
  const { data, isLoading, error } = useQuery({
    queryKey: ["dailyForecast", location.climaTempoCod],
    queryFn: () => get15DayForecast(location.climaTempoCod),
    retry: 2,
    staleTime: 60 * 60 * 1000,
  });

  if (isLoading) {
    return <DailyForecastSkeleton />;
  }

  const forecastData = Array.isArray(data?.data) ? data.data : [];
  const hasData = forecastData.length > 0;

  if (error || !hasData) {
    return (
      <section className="surface p-4" aria-labelledby="daily-title">
        <h2 id="daily-title" className="flex items-center gap-2 text-sm font-semibold">
          <Calendar className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          Próximos 15 dias
        </h2>
        <EmptyState
          icon={Calendar}
          title="Previsão diária indisponível"
          description="O provedor de clima não retornou dados para este local. Tente novamente em alguns minutos."
        />
      </section>
    );
  }

  const getDayLabel = (dateStr: string, index: number) => {
    if (index === 0) return "Hoje";
    if (index === 1) return "Amanhã";
    try {
      return format(parseISO(dateStr), "EEE, dd", { locale: ptBR });
    } catch {
      return dateStr;
    }
  };

  return (
    <section className="surface p-4 sm:p-5" aria-labelledby="daily-title">
      <CachedDataNotice data={data} />
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="daily-title" className="flex items-center gap-2 text-sm font-semibold">
          <Calendar className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          Próximos 15 dias
        </h2>
        <span className="numeric text-xs text-subtle">{forecastData.length} dias</span>
      </div>

      <ul className="mt-3 divide-y divide-border">
        {forecastData.map((day, index) => {
          const minTemp = day.temperature?.min ?? 0;
          const maxTemp = day.temperature?.max ?? 0;
          const rainProb = day.rain?.probability ?? 0;
          const windMax = day.wind?.velocity_max ?? 0;
          const icon = day.text_icon?.icon?.day || "1";

          return (
            <li
              key={day.date || index}
              className="flex items-center gap-2 py-2 sm:gap-3"
            >
              <WeatherIcon condition={icon} size="sm" />
              <span className="min-w-0 flex-1 truncate text-sm capitalize">
                {getDayLabel(day.date, index)}
              </span>

              <span className="flex items-center gap-1.5">
                <span className="numeric text-xs text-data-cold">{Math.round(minTemp)}°</span>
                <span
                  aria-hidden="true"
                  className="h-1 w-10 rounded-full bg-surface-3 sm:w-20"
                >
                  <span className="block h-1 rounded-full bg-gradient-to-r from-data-cold to-data-hot opacity-60" />
                </span>
                <span className="numeric text-xs font-medium text-data-hot">
                  {Math.round(maxTemp)}°
                </span>
              </span>

              <span className="flex min-w-[40px] items-center gap-1 text-xs text-muted-foreground">
                <Droplets className="h-3.5 w-3.5 text-data-rain" aria-hidden="true" />
                <span className="numeric">{rainProb}%</span>
              </span>
              <span className="hidden min-w-[52px] items-center gap-1 text-xs text-muted-foreground sm:flex">
                <Wind className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="numeric">{Math.round(windMax)}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

const DailyForecastSkeleton = () => (
  <div className="surface p-4">
    <Skeleton className="h-4 w-36" />
    <div className="mt-3 space-y-1">
      {[...Array(7)].map((_, i) => (
        <Skeleton key={i} className="h-9 rounded-sm" />
      ))}
    </div>
  </div>
);
