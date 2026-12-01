import { useState, useMemo } from "react";
import { locations, getAllStates, type Location } from "@/data/locations";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { MapPin, Search, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";

interface LocationPickerProps {
  selectedLocation: Location;
  onLocationChange: (location: Location) => void;
}

export const LocationPicker = ({ selectedLocation, onLocationChange }: LocationPickerProps) => {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedState, setSelectedState] = useState<string | null>(null);
  const states = getAllStates();

  const filtered = useMemo(() => {
    return locations.filter((loc) => {
      const matchesSearch =
        !searchQuery ||
        loc.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
        loc.local.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesState = !selectedState || loc.state === selectedState;
      return matchesSearch && matchesState;
    });
  }, [searchQuery, selectedState]);

  const handleSelect = (loc: Location) => {
    onLocationChange(loc);
    setOpen(false);
    setSearchQuery("");
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="surface surface-interactive inline-flex h-8 max-w-[220px] items-center gap-1.5 px-2.5 text-left"
        >
          <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
          <span className="truncate text-sm font-medium">{selectedLocation.city}</span>
          <span className="shrink-0 text-xs text-muted-foreground">{selectedLocation.state}</span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="z-50 w-[min(20rem,calc(100vw-2rem))] border-border bg-popover p-2"
        align="start"
      >
        <div className="space-y-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              placeholder="Buscar cidade..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-8 pl-7 text-xs"
              aria-label="Buscar cidade"
            />
          </div>

          <div className="scrollbar-hide flex gap-1 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedState(null)}
              aria-pressed={selectedState === null}
              className={cn(
                "h-6 shrink-0 rounded-full border px-2 text-xs transition-colors",
                selectedState === null
                  ? "border-primary/40 bg-primary/10 font-medium text-primary"
                  : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              Todos
            </button>
            {states.map((s) => (
              <button
                type="button"
                key={s}
                onClick={() => setSelectedState(selectedState === s ? null : s)}
                aria-pressed={selectedState === s}
                className={cn(
                  "h-6 shrink-0 rounded-full border px-2 text-xs transition-colors",
                  selectedState === s
                    ? "border-primary/40 bg-primary/10 font-medium text-primary"
                    : "border-border text-muted-foreground hover:text-foreground",
                )}
              >
                {s}
              </button>
            ))}
          </div>

          <ScrollArea className="h-56">
            <ul className="space-y-0.5">
              {filtered.map((loc) => {
                const isSelected = loc.climaTempoCod === selectedLocation.climaTempoCod;
                return (
                  <li key={loc.climaTempoCod}>
                    <button
                      type="button"
                      onClick={() => handleSelect(loc)}
                      aria-current={isSelected ? "true" : undefined}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 rounded-sm px-2 py-1.5 text-left text-xs transition-colors",
                        isSelected
                          ? "bg-primary/10 font-medium text-primary"
                          : "text-foreground hover:bg-surface-2",
                      )}
                    >
                      <span className="truncate">{loc.city}</span>
                      <span className="shrink-0 text-muted-foreground">{loc.state}</span>
                    </button>
                  </li>
                );
              })}
              {filtered.length === 0 && (
                <li className="px-2 py-6 text-center text-xs text-muted-foreground">
                  Nenhum resultado
                </li>
              )}
            </ul>
          </ScrollArea>
        </div>
      </PopoverContent>
    </Popover>
  );
};
