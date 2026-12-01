import { CachedDataNotice } from "./CachedDataNotice";
import { useQuery } from "@tanstack/react-query";
import {
  getHistoricalData,
  ApiInvalidResponseError,
  type ApiError,
  type HistoricalData,
} from "@/services/openmeteo";
import { ApiErrorState } from "@/components/weather/ApiErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import { History, TrendingDown, TrendingUp, Droplets, ArrowUpDown } from "lucide-react";
import type { Location } from "@/data/locations";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
  BarChart,
  Bar,
} from "recharts";
import { format, parseISO, subMonths } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useIsMobile } from "@/hooks/use-mobile";
import { Stat } from "@/components/ui/surface";

interface HistoricalChartProps {
  location: Location;
}

const tooltipStyle = {
  backgroundColor: "hsl(var(--popover))",
  border: "1px solid hsl(var(--border))",
  borderRadius: "10px",
  fontSize: 12,
  color: "hsl(var(--popover-foreground))",
};

export const HistoricalChart = ({ location }: HistoricalChartProps) => {
  const isMobile = useIsMobile();
  const fromDate = format(subMonths(new Date(), 6), "yyyy-MM-dd");

  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ["historicalData", location.climaTempoCod, fromDate],
    queryFn: () => getHistoricalData(location.climaTempoCod, fromDate),
    retry: (attempt, err) => (err as ApiError)?.retryable !== false && attempt < 2,
    staleTime: 24 * 60 * 60 * 1000,
  });

  if (isLoading) {
    return <HistoricalChartSkeleton />;
  }

  if (error || !data?.data || data.data.length === 0) {
    return (
      <section className="surface p-4" aria-labelledby="history-title">
        <h2 id="history-title" className="flex items-center gap-2 text-sm font-semibold">
          <History className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          Histórico climático
        </h2>
        <ApiErrorState
          error={error ?? new ApiInvalidResponseError("Nenhum dado histórico retornado", "history")}
          endpoint="history"
          onRetry={() => void refetch()}
          isRetrying={isFetching}
        />
      </section>
    );
  }

  const chartData = (data.data ?? []).map((day: HistoricalData["data"][number]) => {
    const rainValue =
      typeof day.rain === "object" && day.rain !== null
        ? Number((day.rain as { precipitation?: number }).precipitation ?? 0)
        : Number(day.rain ?? 0);

    let dateLabel = "";
    try {
      dateLabel = format(parseISO(day.date), isMobile ? "dd" : "dd/MM", { locale: ptBR });
    } catch {
      dateLabel = day.date || "";
    }

    return {
      date: day.date,
      dateLabel,
      min: Number(day.temperature_min) || 0,
      max: Number(day.temperature_max) || 0,
      rain: rainValue || 0,
    };
  });

  const avgMax = chartData.reduce((sum, d) => sum + d.max, 0) / chartData.length;
  const avgMin = chartData.reduce((sum, d) => sum + d.min, 0) / chartData.length;
  const totalRain = chartData.reduce((sum, d) => sum + d.rain, 0);
  const maxTemp = Math.max(...chartData.map((d) => d.max));
  const minTemp = Math.min(...chartData.map((d) => d.min));

  const tickFont = isMobile ? 9 : 11;

  return (
    <section className="surface p-4 sm:p-5" aria-labelledby="history-title">
      <CachedDataNotice data={data} />
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="history-title" className="flex items-center gap-2 text-sm font-semibold">
          <History className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          Histórico climático
        </h2>
        <span className="numeric text-xs text-subtle">{chartData.length} dias</span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Máx. média" value={avgMax.toFixed(1)} unit="°C" icon={TrendingUp} tone="hot" />
        <Stat label="Mín. média" value={avgMin.toFixed(1)} unit="°C" icon={TrendingDown} tone="cold" />
        <Stat label="Precipitação" value={totalRain.toFixed(0)} unit="mm" icon={Droplets} tone="rain" />
        <Stat
          label="Amplitude"
          value={`${minTemp.toFixed(0)}–${maxTemp.toFixed(0)}`}
          unit="°C"
          icon={ArrowUpDown}
          tone="neutral"
        />
      </div>

      <div className="mt-4 rounded-md bg-surface-2/60 p-3">
        <h3 className="data-label mb-2">Temperatura (°C)</h3>
        <ResponsiveContainer width="100%" height={isMobile ? 170 : 240}>
          <AreaChart data={chartData} margin={{ left: isMobile ? -24 : -12, right: 6, top: 4 }}>
            <defs>
              <linearGradient id="histMax" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(var(--data-hot))" stopOpacity={0.25} />
                <stop offset="95%" stopColor="hsl(var(--data-hot))" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="histMin" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(var(--data-cold))" stopOpacity={0.25} />
                <stop offset="95%" stopColor="hsl(var(--data-cold))" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 6" stroke="hsl(var(--border))" vertical={false} />
            <XAxis
              dataKey="dateLabel"
              tick={{ fontSize: tickFont, fill: "hsl(var(--muted-foreground))" }}
              interval="preserveStartEnd"
              tickMargin={6}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: tickFont, fill: "hsl(var(--muted-foreground))" }}
              width={isMobile ? 28 : 36}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: "hsl(var(--foreground))" }} />
            <Area
              type="monotone"
              dataKey="max"
              name="Máxima"
              stroke="hsl(var(--data-hot))"
              fill="url(#histMax)"
              strokeWidth={2}
              dot={false}
            />
            <Area
              type="monotone"
              dataKey="min"
              name="Mínima"
              stroke="hsl(var(--data-cold))"
              fill="url(#histMin)"
              strokeWidth={2}
              dot={false}
            />
          </AreaChart>
        </ResponsiveContainer>
        <div className="mt-2 flex justify-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-data-hot" /> Máxima
          </span>
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-data-cold" /> Mínima
          </span>
        </div>
      </div>

      <div className="mt-3 rounded-md bg-surface-2/60 p-3">
        <h3 className="data-label mb-2">Precipitação (mm)</h3>
        <ResponsiveContainer width="100%" height={isMobile ? 120 : 170}>
          <BarChart data={chartData} margin={{ left: isMobile ? -24 : -12, right: 6, top: 4 }} barCategoryGap="24%">
            <CartesianGrid strokeDasharray="3 6" stroke="hsl(var(--border))" vertical={false} />
            <XAxis
              dataKey="dateLabel"
              tick={{ fontSize: tickFont, fill: "hsl(var(--muted-foreground))" }}
              interval="preserveStartEnd"
              tickMargin={6}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: tickFont, fill: "hsl(var(--muted-foreground))" }}
              width={isMobile ? 28 : 36}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: "hsl(var(--foreground))" }} />
            <Bar dataKey="rain" name="Precipitação" fill="hsl(var(--data-rain))" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
};

const HistoricalChartSkeleton = () => (
  <div className="surface p-4 sm:p-5">
    <Skeleton className="h-4 w-40" />
    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
      {[...Array(4)].map((_, i) => (
        <Skeleton key={i} className="h-16 rounded-md" />
      ))}
    </div>
    <Skeleton className="mt-4 h-52 rounded-md" />
  </div>
);
