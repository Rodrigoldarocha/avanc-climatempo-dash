import { useState, useMemo } from "react";
import { locations, getAllStates, type Location } from "@/data/locations";
import { LocationCard } from "./LocationCard";
import { LocationFilter } from "./LocationFilter";
import { Button } from "@/components/ui/button";
import { EmptyState, Pill, SectionHeader, Surface, Toolbar } from "@/components/ui/surface";
import { MapPin, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { useQuery, useQueryClient, useIsFetching } from "@tanstack/react-query";
import { getCurrentWeatherBatch } from "@/services/openmeteo";

interface LocationGridProps {
  onLocationSelect: (location: Location) => void;
  selectedLocation: Location | null;
}

export const LocationGrid = ({ onLocationSelect, selectedLocation }: LocationGridProps) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedState, setSelectedState] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const isFetchingCurrent = useIsFetching({ queryKey: ["currentWeather"] });
  const isFetchingBatch = useIsFetching({ queryKey: ["currentWeatherBatch"] });
  const isCurrentlyFetching = isFetchingCurrent > 0 || isFetchingBatch > 0;

  const { data: weatherByCode } = useQuery({
    queryKey: ["currentWeatherBatch"],
    queryFn: async () => {
      const responses = await getCurrentWeatherBatch(locations);
      const map = new Map<number, (typeof responses)[number]>();
      locations.forEach((loc, index) => map.set(loc.climaTempoCod, responses[index]));
      return map;
    },
    staleTime: 60 * 60 * 1000,
    retry: 1,
  });

  const handleRefresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["currentWeather"] });
    void queryClient.invalidateQueries({ queryKey: ["currentWeatherBatch"] });
  };

  const states = getAllStates();

  const filteredLocations = useMemo(() => {
    return locations.filter((loc) => {
      const matchesSearch =
        !searchQuery ||
        loc.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
        loc.state.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesState = !selectedState || loc.state === selectedState;

      return matchesSearch && matchesState;
    });
  }, [searchQuery, selectedState]);

  return (
    <div className="space-y-4">
      <SectionHeader
        level={1}
        eyebrow="Rede monitorada"
        title="Locais"
        description={`${locations.length} estações em ${states.length} estados. Selecione um local para abrir o detalhe.`}
        actions={
          <>
            <Pill>{filteredLocations.length} exibidos</Pill>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={isCurrentlyFetching}
              className="gap-1.5"
            >
              <RefreshCw
                className={cn("h-3.5 w-3.5", isCurrentlyFetching && "animate-spin")}
                aria-hidden="true"
              />
              {isCurrentlyFetching ? "Atualizando" : "Atualizar"}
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
        />
        <Toolbar className="mt-3 border-t-0 pt-0">
          <p className="text-xs text-muted-foreground">
            {selectedState ? `Estado: ${selectedState}` : "Todos os estados"}
          </p>
          {(searchQuery || selectedState) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearchQuery("");
                setSelectedState(null);
              }}
              className="justify-self-start text-xs"
            >
              Limpar filtros
            </Button>
          )}
        </Toolbar>
      </Surface>

      {filteredLocations.length === 0 ? (
        <Surface>
          <EmptyState
            icon={MapPin}
            title="Nenhum local encontrado"
            description="Ajuste a busca ou o filtro de estado para ver outras estações."
          />
        </Surface>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredLocations.map((location) => (
            <LocationCard
              key={location.climaTempoCod}
              location={location}
              onClick={() => onLocationSelect(location)}
              isSelected={selectedLocation?.climaTempoCod === location.climaTempoCod}
              weather={weatherByCode?.get(location.climaTempoCod)}
              isLoading={weatherByCode === undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
};
