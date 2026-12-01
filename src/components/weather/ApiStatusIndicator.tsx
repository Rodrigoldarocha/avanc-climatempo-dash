import { RefreshCw, Wifi, WifiOff } from "lucide-react";
import { useApiHealth } from "@/hooks/useApiStatus";
import { cn } from "@/lib/utils";

/**
 * Provider health for the current + 72h endpoints, with manual recheck.
 * Status is icon + text, never color alone.
 */
export const ApiStatusIndicator = ({ compact = false }: { compact?: boolean }) => {
  const { isOnline, isLoading, isChecking, endpoints, lastCheckedAt, recheck } = useApiHealth();

  const offline = endpoints.filter((e) => !e.isOnline);
  const allOnline = offline.length === 0;
  const isDown = !isLoading && !allOnline;

  const label = isLoading
    ? "Verificando…"
    : allOnline
    ? "Provedor online"
    : isOnline
    ? "Provedor parcial"
    : "Provedor offline";

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-1",
        isDown ? "border-destructive/35 bg-destructive/10 text-destructive" : "border-border bg-surface-2/60",
      )}
      title={
        offline.length > 0
          ? offline.map((e) => `${e.label}: ${e.detail ?? "indisponível"}`).join(" • ")
          : lastCheckedAt
          ? `Última verificação: ${lastCheckedAt.toLocaleTimeString("pt-BR")}`
          : undefined
      }
    >
      {allOnline && !isLoading ? (
        <Wifi className="h-3.5 w-3.5 text-data-ok" aria-hidden="true" />
      ) : (
        <WifiOff
          className={cn("h-3.5 w-3.5", isLoading ? "text-muted-foreground" : "text-destructive")}
          aria-hidden="true"
        />
      )}
      <span
        className={cn(
          "text-xs font-medium",
          isDown ? "text-destructive" : "text-muted-foreground",
        )}
      >
        {compact ? (isLoading ? "…" : allOnline ? "Online" : "Offline") : label}
      </span>
      <button
        type="button"
        onClick={recheck}
        aria-label="Verificar status do provedor novamente"
        className="grid h-5 w-5 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground"
      >
        <RefreshCw className={cn("h-3 w-3", isChecking && "animate-spin")} aria-hidden="true" />
      </button>
    </div>
  );
};
