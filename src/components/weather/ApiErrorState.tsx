import { AlertTriangle, RefreshCw, Clock } from "lucide-react";
import { describeApiError, type ApiEndpoint } from "@/services/openmeteo";
import { Button } from "@/components/ui/button";

interface ApiErrorStateProps {
  error: unknown;
  endpoint?: ApiEndpoint;
  onRetry?: () => void;
  isRetrying?: boolean;
}

/**
 * Per-endpoint error state. Never blocks the app: always rendered inside the
 * card that failed.
 */
export const ApiErrorState = ({ error, endpoint, onRetry, isRetrying }: ApiErrorStateProps) => {
  const { title, detail, retryable, code } = describeApiError(error, endpoint);

  return (
    <div role="alert" className="flex flex-col items-center gap-3 py-8 text-center">
      <div className="grid h-10 w-10 place-items-center rounded-full bg-destructive/10 text-destructive">
        {code === "429" ? (
          <Clock className="h-5 w-5" aria-hidden="true" />
        ) : (
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
        )}
      </div>
      <div className="space-y-1">
        <p className="text-sm font-semibold">{title}</p>
        <p className="mx-auto max-w-sm text-xs text-muted-foreground">{detail}</p>
        {code && <p className="data-label justify-center pt-0.5">código {code}</p>}
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} disabled={isRetrying} className="gap-2">
          <RefreshCw className={isRetrying ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"} aria-hidden="true" />
          {isRetrying ? "Tentando…" : retryable ? "Tentar novamente" : "Tentar mesmo assim"}
        </Button>
      )}
    </div>
  );
};
