import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { runWithConcurrency } from "@/lib/alerts";
import { format, parseISO } from "date-fns";
import { locations, getAllStates, type Location } from "@/data/locations";
import { getCurrentWeather } from "@/services/openmeteo";
import { useAlertCount } from "@/hooks/useAlertCount";
import { useAlerts } from "@/hooks/useAlerts";
import { useApiStatus } from "@/hooks/useApiStatus";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { DataCard, EmptyState, Pill, SectionHeader, Surface } from "@/components/ui/surface";
import {
  AlertTriangle,
  ArrowRight,
  ChevronRight,
  CloudRain,
  Droplets,
  MapPin,
  ShieldCheck,
  Siren,
  Thermometer,
  Wind,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { WeatherAlert } from "@/lib/alerts";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";

interface NetworkOverviewProps {
  onOpenAlerts: () => void;
  onOpenLocations: () => void;
  onLocationSelect: (location: Location) => void;
}

const formatAlertTime = (isoLike: string) => {
  try {
    const d = isoLike.includes("T") ? parseISO(isoLike) : new Date(isoLike);
    if (Number.isNaN(d.getTime())) return isoLike;
    return format(d, "dd/MM · HH:mm");
  } catch {
    return isoLike;
  }
};

const alertValue = (alert: WeatherAlert) => {
  const mmh = alert.triggers.find((t) => t.type === "rain_mm_h");
  const prob = alert.triggers.find((t) => t.type === "rain_probability");
  if (mmh) return `${mmh.value} ${mmh.unit}`;
  if (prob) return `${prob.value}${prob.unit}`;
  return "—";
};

export const NetworkOverview = ({
  onOpenAlerts,
  onOpenLocations,
  onLocationSelect,
}: NetworkOverviewProps) => {
  const { highCount, totalCount } = useAlertCount();
  const { isOnline } = useApiStatus();
  const { data: alerts = [], isLoading: alertsLoading } = useAlerts();

  const { data: weatherData, isLoading: isLoadingWeather, dataUpdatedAt } = useQuery({
    queryKey: ["networkWeather"],
    queryFn: async () => {
      const results = await runWithConcurrency(locations, 4, (loc) => getCurrentWeather(loc.climaTempoCod));
      return locations
        .map((loc, index) => ({ location: loc, weather: results[index] }))
        .filter((entry): entry is { location: Location; weather: NonNullable<typeof results[number]> } => Boolean(entry.weather?.data));
    },
    staleTime: 60 * 60 * 1000,
    retry: 1,
  });

  const readings = (weatherData ?? []).map((entry) => ({ weather: entry.weather, location: entry.location }));

  const lastSync = dataUpdatedAt ? new Date(dataUpdatedAt) : null;

  const stats = useMemo(() => {
    if (readings.length === 0) return null;
    const temps = readings.map((r) => r.weather.data.temperature);
    const humidities = readings.map((r) => r.weather.data.humidity);
    const winds = readings.map((r) => r.weather.data.wind_velocity);
    const avg = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

    const maxTemp = Math.max(...temps);
    const minTemp = Math.min(...temps);

    return {
      avgTemp: avg(temps),
      maxTemp,
      minTemp,
      avgHumidity: avg(humidities),
      avgWind: avg(winds),
      hottest: readings.find((r) => r.weather.data.temperature === maxTemp),
      coldest: readings.find((r) => r.weather.data.temperature === minTemp),
    };
  }, [readings]);

  const priorityAlerts = useMemo(() => {
    const order = { high: 0, moderate: 1 } as const;
    return [...alerts].sort((a, b) => order[a.severity] - order[b.severity]).slice(0, 5);
  }, [alerts]);

  const alertsByState = useMemo(() => {
    const byState: Record<string, { total: number; high: number }> = {};
    alerts.forEach((a) => {
      const state = a.location?.state;
      if (!state) return;
      if (!byState[state]) byState[state] = { total: 0, high: 0 };
      byState[state].total++;
      if (a.severity === "high") byState[state].high++;
    });
    return Object.entries(byState)
      .map(([state, counts]) => ({ state, ...counts }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 12);
  }, [alerts]);

  const states = getAllStates();

  const syncLabel = lastSync
    ? `sincronizado às ${format(lastSync, "HH:mm")}`
    : isLoadingWeather
    ? "sincronizando…"
    : "sem sincronização";

  return (
    <div className="space-y-4">
      <SectionHeader
        level={1}
        eyebrow="Rede monitorada"
        title="Visão operacional"
        description={`${locations.length} locais · ${states.length} estados · ${syncLabel}`}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={onOpenLocations} className="gap-1.5">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              Locais
            </Button>
            <Button size="sm" onClick={onOpenAlerts} className="gap-1.5">
              <Siren className="h-3.5 w-3.5" aria-hidden="true" />
              Alertas
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        <DataCard
          label="Alertas ativos"
          value={alertsLoading ? "…" : totalCount}
          unit="7 dias"
          hint={highCount > 0 ? `${highCount} de alta severidade` : "Nenhum crítico"}
          icon={AlertTriangle}
          tone={highCount > 0 ? "danger" : "neutral"}
          onClick={onOpenAlerts}
          ariaLabel="Abrir alertas"
        />

        <DataCard
          label="Temperatura média"
          value={stats ? Math.round(stats.avgTemp) : isLoadingWeather ? "…" : "—"}
          unit="°C"
          hint={stats ? `${Math.round(stats.minTemp)}° min · ${Math.round(stats.maxTemp)}° max` : "Sem dados"}
          icon={Thermometer}
          tone="neutral"
        />

        <DataCard
          label="Umidade média"
          value={stats ? Math.round(stats.avgHumidity) : isLoadingWeather ? "…" : "—"}
          unit="%"
          hint="Média da rede"
          icon={Droplets}
          tone="rain"
        />

        <DataCard
          label="Vento médio"
          value={stats ? Math.round(stats.avgWind) : isLoadingWeather ? "…" : "—"}
          unit="km/h"
          hint="Média da rede"
          icon={Wind}
          tone="neutral"
        />
      </div>

      <div className="grid gap-3 lg:grid-cols-[1.35fr_1fr]">
        <Surface className="p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold">Alertas prioritários</h2>
              <p className="text-xs text-muted-foreground">Alta severidade primeiro</p>
            </div>
            <Button variant="ghost" size="sm" onClick={onOpenAlerts} className="gap-1 text-primary">
              Ver todos
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>

          <div className="mt-3 space-y-1.5">
            {alertsLoading ? (
              [...Array(4)].map((_, i) => <Skeleton key={i} className="h-14 rounded-md" />)
            ) : priorityAlerts.length === 0 ? (
              <EmptyState
                icon={ShieldCheck}
                title="Nenhum alerta nos próximos 7 dias"
                description="Todas as localidades estão dentro dos limites de chuva configurados."
              />
            ) : (
              priorityAlerts.map((alert) => {
                const isHigh = alert.severity === "high";
                return (
                  <button
                    key={alert.id}
                    type="button"
                    onClick={onOpenAlerts}
                    className="flex w-full items-center gap-3 rounded-md border border-transparent px-2 py-2.5 text-left transition-colors hover:border-border hover:bg-surface-2"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "grid h-8 w-8 shrink-0 place-items-center rounded-full",
                        isHigh ? "bg-destructive/10 text-destructive" : "bg-data-warn/10 text-data-warn",
                      )}
                    >
                      <CloudRain className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{alert.location.local}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {alert.location.city}/{alert.location.state} · {formatAlertTime(alert.dateTimeIso)}
                      </span>
                    </span>
                    <span className="numeric shrink-0 text-sm font-medium">{alertValue(alert)}</span>
                    <Pill tone={isHigh ? "danger" : "warn"} className="hidden shrink-0 sm:inline-flex">
                      {isHigh ? "Alta" : "Moderada"}
                    </Pill>
                    <ChevronRight className="h-4 w-4 shrink-0 text-subtle" aria-hidden="true" />
                  </button>
                );
              })
            )}
          </div>
        </Surface>

        <Surface className="flex flex-col p-4 sm:p-5">
          <div>
            <h2 className="text-base font-semibold">Extremos da rede</h2>
            <p className="text-xs text-muted-foreground">Comparação entre locais monitorados</p>
          </div>

          <div className="mt-3 flex-1 space-y-1.5">
            {isLoadingWeather ? (
              <>
                <Skeleton className="h-16 rounded-md" />
                <Skeleton className="h-16 rounded-md" />
              </>
            ) : stats?.hottest && stats?.coldest ? (
              <>
                <button
                  type="button"
                  onClick={() => onLocationSelect(stats.hottest!.location)}
                  className="flex w-full items-center justify-between gap-3 rounded-md bg-surface-2 px-3 py-3 text-left transition-colors hover:bg-surface-3"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Thermometer className="h-4 w-4 shrink-0 text-data-hot" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="data-label block">Mais quente</span>
                      <span className="block truncate text-sm font-medium">
                        {stats.hottest!.location.city}
                      </span>
                    </span>
                  </span>
                  <span className="numeric text-xl font-semibold">{Math.round(stats.maxTemp)}°</span>
                </button>

                <button
                  type="button"
                  onClick={() => onLocationSelect(stats.coldest!.location)}
                  className="flex w-full items-center justify-between gap-3 rounded-md bg-surface-2 px-3 py-3 text-left transition-colors hover:bg-surface-3"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Thermometer className="h-4 w-4 shrink-0 text-data-cold" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="data-label block">Mais frio</span>
                      <span className="block truncate text-sm font-medium">
                        {stats.coldest!.location.city}
                      </span>
                    </span>
                  </span>
                  <span className="numeric text-xl font-semibold">{Math.round(stats.minTemp)}°</span>
                </button>
              </>
            ) : (
              <EmptyState icon={Thermometer} title="Sem leituras de temperatura" />
            )}
          </div>

          <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Cobertura</dt>
              <dd className="numeric font-medium">{locations.length} locais</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Estados</dt>
              <dd className="numeric font-medium">{states.length}</dd>
            </div>
            <div className="col-span-2 flex items-center gap-1.5 text-muted-foreground">
              <span
                aria-hidden="true"
                className={cn("h-1.5 w-1.5 rounded-full", isOnline ? "bg-data-ok" : "bg-destructive")}
              />
              {isOnline ? "Provedor de clima online" : "Provedor de clima indisponível"}
            </div>
          </dl>
        </Surface>
      </div>

      {alertsByState.length > 0 && (
        <Surface className="p-4 sm:p-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold">Alertas por estado</h2>
              <p className="text-xs text-muted-foreground">
                Janela de 7 dias · top {alertsByState.length} estados
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span aria-hidden="true" className="h-2 w-2 rounded-sm bg-destructive" />
                Tem alerta alto
              </span>
              <span className="flex items-center gap-1.5">
                <span aria-hidden="true" className="h-2 w-2 rounded-sm bg-primary" />
                Só moderado
              </span>
            </div>
          </div>

          <div className="mt-3 h-44 sm:h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={alertsByState} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                <XAxis
                  dataKey="state"
                  tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: "hsl(var(--surface-2))" }}
                  contentStyle={{
                    background: "hsl(var(--popover))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                  formatter={(value: number) => [`${value} alertas`, "Total"]}
                />
                <Bar dataKey="total" radius={[3, 3, 0, 0]}>
                  {alertsByState.map((entry) => (
                    <Cell
                      key={entry.state}
                      fill={entry.high > 0 ? "hsl(var(--data-danger))" : "hsl(var(--primary))"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Surface>
      )}
    </div>
  );
};
