import { History } from "lucide-react";
import { getCachedAt } from "@/services/openmeteo";

/** Shown when a card is displaying the last saved forecast (provider unavailable). */
export const CachedDataNotice = ({ data }: { data: unknown }) => {
  const cachedAt = getCachedAt(data);
  if (!cachedAt) return null;
  const when = new Date(cachedAt).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
  return (
    <div
      role="status"
      className="mb-3 flex items-start gap-2 rounded-md border border-data-warn/25 bg-data-warn/10 px-2.5 py-1.5 text-xs text-data-warn"
    >
      <History className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>
        Provedor indisponível — exibindo a última previsão salva, de{" "}
        <strong className="numeric font-semibold">{when}</strong>.
      </span>
    </div>
  );
};
