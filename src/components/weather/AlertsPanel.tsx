import { useState, useMemo } from "react";
import { format, parseISO } from "date-fns";
import { AlertTriangle, Calendar, CloudRain, Percent, RefreshCw, ShieldCheck } from "lucide-react";

import type { Location } from "@/data/locations";
import { useAlerts } from "@/hooks/useAlerts";
import {
  RAIN_MM_H_THRESHOLD,
  RAIN_PROB_THRESHOLD,
  DAYS_WINDOW,
  type WeatherAlert,
  type Severity,
} from "@/lib/alerts";
export type { WeatherAlert };
import { cn } from "@/lib/utils";
import { LocationFilter } from "./LocationFilter";
import { Button } from "@/components/ui/button";
import { ExportAlertsPdfButton } from "@/components/weather/ExportAlertsPdfButton";
import { ExportAlertsDataButton } from "@/components/weather/ExportAlertsDataButton";
import { EmptyState, Pill, SectionHeader, Surface, Toolbar } from "@/components/ui/surface";

const safeParseToDate = (isoLike: string): Date | null => {
  try {
    const d = isoLike.includes("T") ? parseISO(isoLike) : new Date(isoLike);
    return Number.isNaN(d.getTime()) ? null : d;
  } catch {
    return null;
  }
};

const formatDateTime = (isoLike: string) => {
  const d = safeParseToDate(isoLike);
  if (!d) return isoLike;
  return format(d, "dd/MM · HH:mm");
};

const severityLabel = (severity: Severity) => (severity === "high" ? "Alta" : "Moderada");

const AlertRow = ({ alert }: { alert: WeatherAlert }) => {
  const isHigh = alert.severity === "high";
  const probTrigger = alert.triggers.find((t) => t.type === "rain_probability");
  const mmhTrigger = alert.triggers.find((t) => t.type === "rain_mm_h");
  const value = probTrigger?.value ?? mmhTrigger?.value ?? 0;

  return (
    <li className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:gap-3">
      <span
        aria-hidden="true"
        className={cn(
          "grid h-8 w-8 shrink-0 place-items-center rounded-full",
          isHigh ? "bg-destructive/10 text-destructive" : "bg-data-warn/10 text-data-warn",
        )}
      >
        <CloudRain className="h-4 w-4" />
      </span>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{alert.location.local}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
          <span className="truncate">
            {alert.location.city}/{alert.location.state}
          </span>
          <span aria-hidden="true" className="text-subtle">·</span>
          <span className="numeric inline-flex items-center gap-1">
            <Calendar className="h-3 w-3" aria-hidden="true" />
            {formatDateTime(alert.dateTimeIso)}
          </span>
        </p>
      </div>

      <div className="flex items-center justify-between gap-3 sm:justify-end">
        <span className="numeric inline-flex items-center gap-1 text-sm font-medium">
          <Percent className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
          {value}
          {probTrigger ? "%" : mmhTrigger ? " mm/h" : ""}
        </span>
        <Pill tone={isHigh ? "danger" : "warn"}>
          {isHigh ? <AlertTriangle className="h-3 w-3" aria-hidden="true" /> : null}
          {severityLabel(alert.severity)}
        </Pill>
      </div>
    </li>
  );
};

export const AlertsPanel = ({ selectedLocation }: { selectedLocation?: Location | null }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedState, setSelectedState] = useState<string | null>(null);
  const [selectedSeverity, setSelectedSeverity] = useState<Severity | null>(null);

  const query = useAlerts();

  const baseAlerts = useMemo(() => {
    const list = query.data ?? [];
    return list.filter((a) => {
      const matchesSearch =
        !searchQuery ||
        a.location.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.location.local.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesState = !selectedState || a.location.state === selectedState;
      const matchesLocation =
        !selectedLocation || a.location.climaTempoCod === selectedLocation.climaTempoCod;
      return matchesSearch && matchesState && matchesLocation;
    });
  }, [query.data, searchQuery, selectedState, selectedLocation]);

  const sortedAlerts = useMemo(() => {
    const list = baseAlerts.filter((a) => !selectedSeverity || a.severity === selectedSeverity);
    return [...list].sort((a, b) => {
      const sevOrder = { high: 0, moderate: 1 };
      const sevDiff = sevOrder[a.severity] - sevOrder[b.severity];
      if (sevDiff !== 0) return sevDiff;
      const da = safeParseToDate(a.dateTimeIso)?.getTime() ?? 0;
      const db = safeParseToDate(b.dateTimeIso)?.getTime() ?? 0;
      return da - db;
    });
  }, [baseAlerts, selectedSeverity]);

  const totalCount = baseAlerts.length;
  const highTotal = baseAlerts.filter((a) => a.severity === "high").length;
  const modTotal = baseAlerts.filter((a) => a.severity === "moderate").length;
  const isLoading = query.isLoading;

  const severityFilters: Array<{ value: Severity | null; label: string; count: number }> = [
    { value: null, label: "Todas", count: totalCount },
    { value: "high", label: "Alta", count: highTotal },
    { value: "moderate", label: "Moderada", count: modTotal },
  ];

  return (
    <div className="space-y-4">
      <SectionHeader
        level={1}
        eyebrow="Janela de 7 dias"
        title="Alertas"
        description={`Chuva acima de ${RAIN_MM_H_THRESHOLD} mm/h ou probabilidade acima de ${RAIN_PROB_THRESHOLD}%.`}
        actions={
          <>
            <ExportAlertsDataButton alerts={sortedAlerts} />
            <ExportAlertsPdfButton
              alerts={sortedAlerts}
              rainMmhThreshold={RAIN_MM_H_THRESHOLD}
              rainProbThreshold={RAIN_PROB_THRESHOLD}
              daysWindow={DAYS_WINDOW}
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => void query.refetch()}
              disabled={query.isFetching}
              className="gap-1.5"
              aria-label="Atualizar alertas"
            >
              <RefreshCw
                className={cn("h-3.5 w-3.5", query.isFetching && "animate-spin")}
                aria-hidden="true"
              />
              Atualizar
            </Button>
          </>
        }
      />

      <Surface className="p-4">
        <LocationFilter
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          selectedState={selectedState}
          onStateChange={setSelectedState}
          searchPlaceholder="Buscar local nos alertas..."
        />

        <Toolbar className="mt-3">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrar por severidade">
            {severityFilters.map((filter) => {
              const isActive = selectedSeverity === filter.value;
              return (
                <button
                  key={filter.value ?? "all"}
                  type="button"
                  onClick={() => setSelectedSeverity(filter.value)}
                  aria-pressed={isActive}
                  className={cn(
                    "h-7 rounded-full border px-2.5 text-xs transition-colors",
                    isActive
                      ? filter.value === "high"
                        ? "border-destructive/40 bg-destructive/10 font-medium text-destructive"
                        : filter.value === "moderate"
                        ? "border-data-warn/40 bg-data-warn/10 font-medium text-data-warn"
                        : "border-primary/40 bg-primary/10 font-medium text-primary"
                      : "border-border text-muted-foreground hover:border-border-strong hover:text-foreground",
                  )}
                >
                  {filter.label}
                  <span className="numeric ml-1 text-subtle">{filter.count}</span>
                </button>
              );
            })}
          </div>
          <p className="numeric text-xs text-subtle">
            {sortedAlerts.length} de {totalCount}
          </p>
        </Toolbar>
      </Surface>

      <Surface className="p-4 sm:p-5">
        {isLoading ? (
          <div className="space-y-2" aria-busy="true" aria-label="Carregando alertas">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="flex items-center gap-3 py-3">
                <div className="h-8 w-8 shrink-0 animate-pulse rounded-full bg-surface-3" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3.5 w-32 animate-pulse rounded bg-surface-3" />
                  <div className="h-3 w-24 animate-pulse rounded bg-surface-3/70" />
                </div>
              </div>
            ))}
          </div>
        ) : query.isError ? (
          <EmptyState
            icon={AlertTriangle}
            title="Falha ao carregar alertas"
            description="Não foi possível consultar o provedor de clima."
            action={
              <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Tentar novamente
              </Button>
            }
          />
        ) : sortedAlerts.length === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title={totalCount === 0 ? "Nenhum alerta nos próximos 7 dias" : "Nenhum alerta com esses filtros"}
            description={
              totalCount === 0
                ? "Todas as localidades monitoradas estão dentro dos limites de chuva configurados."
                : "Ajuste a severidade, o estado ou a busca para ver outros resultados."
            }
          />
        ) : (
          <>
            <ul className="divide-y divide-border">
              {sortedAlerts.slice(0, 50).map((alert) => (
                <AlertRow key={alert.id} alert={alert} />
              ))}
            </ul>
            {sortedAlerts.length > 50 && (
              <p className="numeric mt-3 border-t border-border pt-3 text-center text-xs text-subtle">
                +{sortedAlerts.length - 50} alertas adicionais — refine os filtros
              </p>
            )}
          </>
        )}
      </Surface>
    </div>
  );
};
