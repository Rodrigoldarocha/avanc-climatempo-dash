import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { LocationGrid } from "@/components/weather/LocationGrid";
import { CurrentWeatherCard } from "@/components/weather/CurrentWeatherCard";
import { HourlyForecastCard } from "@/components/weather/HourlyForecastCard";
import { DailyForecastCard } from "@/components/weather/DailyForecastCard";
import { NetworkOverview } from "@/components/weather/NetworkOverview";
import { ExportPdfButton } from "@/components/weather/ExportPdfButton";
import { ExportDataButton } from "@/components/weather/ExportDataButton";
import { AlertsPanel } from "@/components/weather/AlertsPanel";
import { HistoricalChart } from "@/components/weather/HistoricalChart";
import { type Location, locations } from "@/data/locations";
import { LocationPicker } from "@/components/weather/LocationPicker";
import { BottomNav, type BottomNavTab } from "@/components/layout/BottomNav";
import { AppSidebar, type SidebarPage } from "@/components/layout/AppSidebar";
import { SidebarProvider } from "@/components/ui/sidebar";
import { RefreshCw, ArrowLeft, History, Cloud, Clock, Calendar, Siren } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import { useIsMobile } from "@/hooks/use-mobile";
import { useAlertCount } from "@/hooks/useAlertCount";

type ViewMode = "dashboard" | "grid" | "detail";
type DetailTab = "current" | "hourly" | "daily" | "history" | "alerts";

const detailTabs: Array<{ id: DetailTab; label: string; icon: typeof Cloud }> = [
  { id: "current", label: "Agora", icon: Cloud },
  { id: "hourly", label: "72h", icon: Clock },
  { id: "daily", label: "15 dias", icon: Calendar },
  { id: "history", label: "Histórico", icon: History },
  { id: "alerts", label: "Alertas", icon: Siren },
];

const Index = () => {
  const [viewMode, setViewMode] = useState<ViewMode>("dashboard");
  const [activeTab, setActiveTab] = useState<DetailTab>("current");
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(locations[0]);
  const queryClient = useQueryClient();
  const isMobile = useIsMobile();
  const { highCount } = useAlertCount();

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [viewMode, activeTab, selectedLocation]);

  const handleLocationSelect = (location: Location) => {
    setSelectedLocation(location);
    setViewMode("detail");
    setActiveTab("current");
  };

  const handleOpenAlerts = () => {
    setSelectedLocation(null);
    setViewMode("detail");
    setActiveTab("alerts");
  };

  const handleBack = () => {
    setSelectedLocation(null);
    setViewMode(activeTab === "alerts" ? "dashboard" : "grid");
  };

  const handleRefresh = () => {
    queryClient.invalidateQueries();
  };

  const goDashboard = () => {
    setViewMode("dashboard");
    setSelectedLocation(null);
  };

  const goGrid = () => {
    setViewMode("grid");
    setSelectedLocation(null);
  };

  const handleBottomNav = (tab: BottomNavTab) => {
    if (tab === "dashboard") goDashboard();
    else if (tab === "grid") goGrid();
    else handleOpenAlerts();
  };

  const handleSidebarSelect = (page: SidebarPage) => {
    if (page === "dashboard") goDashboard();
    else if (page === "grid") goGrid();
    else if (page === "alerts") handleOpenAlerts();
    else {
      const loc = selectedLocation || locations[0];
      setSelectedLocation(loc);
      setActiveTab(page);
      setViewMode("detail");
    }
  };

  const currentSidebarPage: SidebarPage =
    viewMode === "dashboard"
      ? "dashboard"
      : viewMode === "grid"
      ? "grid"
      : activeTab === "alerts"
      ? "alerts"
      : activeTab;

  const currentBottomTab: BottomNavTab =
    viewMode === "dashboard"
      ? "dashboard"
      : viewMode === "grid"
      ? "grid"
      : activeTab === "alerts"
      ? "alerts"
      : "grid";

  const effectiveLocation = selectedLocation || locations[0];

  const renderDetailContent = () => {
    switch (activeTab) {
      case "alerts":
        return <AlertsPanel selectedLocation={selectedLocation} />;
      case "current":
        return (
          <div className="space-y-3">
            <CurrentWeatherCard location={effectiveLocation} />
            <HourlyForecastCard location={effectiveLocation} />
          </div>
        );
      case "hourly":
        return <HourlyForecastCard location={effectiveLocation} />;
      case "daily":
        return <DailyForecastCard location={effectiveLocation} />;
      case "history":
        return <HistoricalChart location={effectiveLocation} />;
      default:
        return null;
    }
  };

  return (
    <SidebarProvider>
      <div className="flex min-h-dvh w-full bg-background">
        {!isMobile && (
          <AppSidebar
            current={currentSidebarPage}
            onSelect={handleSidebarSelect}
            alertCount={highCount}
          />
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <Header onRefresh={handleRefresh} />

          <main className={cn("page flex-1", isMobile && "pb-24")}>
            {viewMode === "dashboard" ? (
              <NetworkOverview
                onOpenAlerts={handleOpenAlerts}
                onOpenLocations={goGrid}
                onLocationSelect={handleLocationSelect}
              />
            ) : viewMode === "grid" ? (
              <LocationGrid
                onLocationSelect={handleLocationSelect}
                selectedLocation={selectedLocation}
              />
            ) : (
              <div className="space-y-4">
                <div className="flex flex-col gap-3 border-b border-border pb-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleBack}
                      className="-ml-2 shrink-0 gap-1.5 px-2"
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      <span className="text-sm">Voltar</span>
                    </Button>

                    {activeTab !== "alerts" && (
                      <LocationPicker
                        selectedLocation={effectiveLocation}
                        onLocationChange={(loc) => setSelectedLocation(loc)}
                      />
                    )}
                    {activeTab === "alerts" && (
                      <h1 className="truncate text-lg font-semibold">Alertas</h1>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {activeTab !== "alerts" && (
                      <>
                        <ExportDataButton location={effectiveLocation} />
                        <ExportPdfButton location={effectiveLocation} />
                      </>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={handleRefresh}
                      aria-label="Atualizar dados"
                    >
                      <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>

                {activeTab !== "alerts" && (
                  <nav aria-label="Seções do local" className="scrollbar-hide -mx-1 overflow-x-auto">
                    <div className="flex min-w-max items-center gap-1 px-1" role="tablist">
                      {detailTabs.map((tab) => {
                        const Icon = tab.icon;
                        const isActive = activeTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            onClick={() => setActiveTab(tab.id)}
                            className={cn(
                              "inline-flex h-8 items-center gap-1.5 rounded-sm px-2.5 text-sm transition-colors",
                              isActive
                                ? "bg-surface-2 font-medium text-foreground"
                                : "text-muted-foreground hover:text-foreground",
                            )}
                          >
                            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>
                  </nav>
                )}

                <div role="tabpanel">{renderDetailContent()}</div>
              </div>
            )}
          </main>

          {isMobile && (
            <BottomNav
              activeTab={currentBottomTab}
              onTabChange={handleBottomNav}
              alertCount={highCount}
            />
          )}

          {!isMobile && (
            <footer className="mt-8 border-t border-border py-4">
              <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-center gap-x-2 gap-y-1 px-4 text-xs text-subtle">
                <Link to="/" className="transition-colors hover:text-foreground">Início</Link>
                <span aria-hidden="true">·</span>
                <Link to="/faq" className="transition-colors hover:text-foreground">FAQ</Link>
                <span aria-hidden="true">·</span>
                <Link to="/contato" className="transition-colors hover:text-foreground">Contato</Link>
                <span aria-hidden="true">·</span>
                <Link to="/politica-de-privacidade" className="transition-colors hover:text-foreground">Privacidade</Link>
                <span aria-hidden="true">·</span>
                <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" className="transition-colors hover:text-foreground">
                  Open-Meteo
                </a>
                <span aria-hidden="true">·</span>
                <span className="numeric">{new Date().getFullYear()}</span>
              </div>
            </footer>
          )}
        </div>
      </div>
    </SidebarProvider>
  );
};

export default Index;
