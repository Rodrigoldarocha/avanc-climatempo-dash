import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { getAllStates } from "@/data/locations";

interface LocationFilterProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedState: string | null;
  onStateChange: (state: string | null) => void;
  showSearch?: boolean;
  searchPlaceholder?: string;
}

export const LocationFilter = ({
  searchQuery,
  onSearchChange,
  selectedState,
  onStateChange,
  showSearch = true,
  searchPlaceholder = "Buscar cidade...",
}: LocationFilterProps) => {
  const states = getAllStates();

  return (
    <div className="space-y-2">
      {showSearch && (
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            placeholder={searchPlaceholder}
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="h-9 pl-8 text-sm"
            aria-label={searchPlaceholder}
          />
        </div>
      )}

      <div
        className="scrollbar-hide -mx-0.5 flex gap-1 overflow-x-auto overscroll-x-contain px-0.5 pb-0.5"
        role="group"
        aria-label="Filtrar por estado"
      >
        <button
          type="button"
          onClick={() => onStateChange(null)}
          aria-pressed={selectedState === null}
          className={cn(
            "h-7 shrink-0 rounded-full border px-2.5 text-xs transition-colors",
            selectedState === null
              ? "border-primary/40 bg-primary/10 font-medium text-primary"
              : "border-border text-muted-foreground hover:border-border-strong hover:text-foreground",
          )}
        >
          Todos
        </button>
        {states.map((state) => (
          <button
            type="button"
            key={state}
            onClick={() => onStateChange(selectedState === state ? null : state)}
            aria-pressed={selectedState === state}
            className={cn(
              "h-7 shrink-0 rounded-full border px-2.5 text-xs transition-colors",
              selectedState === state
                ? "border-primary/40 bg-primary/10 font-medium text-primary"
                : "border-border text-muted-foreground hover:border-border-strong hover:text-foreground",
            )}
          >
            {state}
          </button>
        ))}
      </div>
    </div>
  );
};
