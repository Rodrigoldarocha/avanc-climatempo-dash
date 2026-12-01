import { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Download, FileSpreadsheet, FileText, Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getCurrentWeather, get15DayForecast, get72HourForecast } from "@/services/openmeteo";
import type { Location } from "@/data/locations";
import { toast } from "@/hooks/use-toast";


interface ExportDataButtonProps {
  location: Location;
}

export const ExportDataButton = ({ location }: ExportDataButtonProps) => {
  const [isExporting, setIsExporting] = useState(false);

  const { data: currentData } = useQuery({
    queryKey: ["currentWeather", location.climaTempoCod],
    queryFn: () => getCurrentWeather(location.climaTempoCod),
    staleTime: 60 * 60 * 1000,
  });

  const { data: dailyData } = useQuery({
    queryKey: ["dailyForecast", location.climaTempoCod],
    queryFn: () => get15DayForecast(location.climaTempoCod),
    staleTime: 60 * 60 * 1000,
  });

  const { data: hourlyData } = useQuery({
    queryKey: ["hourlyForecast", location.climaTempoCod],
    queryFn: () => get72HourForecast(location.climaTempoCod),
    staleTime: 60 * 60 * 1000,
  });

  const buildCurrentRows = () => {
    const w = currentData?.data;
    if (!w) return [];
    return [{
      "Temperatura (°C)": Math.round(w.temperature),
      "Sensação (°C)": Math.round(w.sensation),
      "Umidade (%)": w.humidity,
      "Pressão (hPa)": w.pressure,
      "Vento (km/h)": w.wind_velocity,
      "Direção Vento": w.wind_direction,
      "Condição": w.condition || "N/A",
      "Data": w.date,
    }];
  };

  const buildHourlyRows = () => {
    if (!hourlyData?.data || !Array.isArray(hourlyData.data)) return [];
    return hourlyData.data.map((raw: unknown) => {
      const item = (raw ?? {}) as Record<string, unknown>;
      const temperature = item.temperature as { temperature?: number } | undefined;
      const rain = item.rain as { precipitation?: number } | number | undefined;
      return {
        "Data/Hora": item.date || "",
        "Temperatura (°C)": temperature?.temperature ?? item.temp ?? "",
        "Umidade (%)": item.humidity ?? "",
        "Chuva (mm)": typeof rain === "object" && rain !== null ? rain.precipitation ?? "" : rain ?? "",
        "Vento (km/h)": item.wind_velocity ?? "",
        "Direção Vento": item.wind_direction ?? "",
        "Condição": item.condition ?? "",
      };
    });
  };

  const buildDailyRows = () => {
    const days = Array.isArray(dailyData?.data) ? dailyData.data : [];
    return days.map((raw: unknown) => {
      const d = (raw ?? {}) as Record<string, unknown>;
      const temperature = d.temperature as { min?: number; max?: number } | undefined;
      const rain = d.rain as { probability?: number; precipitation?: number } | undefined;
      const wind = d.wind as { velocity_min?: number; velocity_max?: number } | undefined;
      const humidity = d.humidity as { min?: number; max?: number } | undefined;
      const sun = d.sun as { sunrise?: string; sunset?: string } | undefined;
      return {
        "Data": d.date || "",
        "Mín (°C)": temperature?.min ?? "",
        "Máx (°C)": temperature?.max ?? "",
        "Prob. Chuva (%)": rain?.probability ?? "",
        "Precipitação (mm)": rain?.precipitation ?? "",
        "Vento Mín (km/h)": wind?.velocity_min ?? "",
        "Vento Máx (km/h)": wind?.velocity_max ?? "",
        "Umidade Mín (%)": humidity?.min ?? "",
        "Umidade Máx (%)": humidity?.max ?? "",
        "Nascer do Sol": sun?.sunrise ?? "",
        "Pôr do Sol": sun?.sunset ?? "",
      };
    });
  };

  const downloadCSV = (rows: Record<string, unknown>[], filename: string) => {
    if (rows.length === 0) {
      toast({ title: "Sem dados", description: "Nenhum dado disponível para exportar.", variant: "destructive" });
      return;
    }
    const headers = Object.keys(rows[0]);
    const csvContent = [
      headers.join(";"),
      ...rows.map(row => headers.map(h => String(row[h] ?? "")).join(";"))
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadExcel = (filename: string) => {
    // Build a single CSV with all sections separated by headers
    const sections: string[] = [];

    const currentRows = buildCurrentRows();
    if (currentRows.length > 0) {
      sections.push(rowsToCsv(currentRows, "Clima Atual"));
    }

    const hourlyRows = buildHourlyRows();
    if (hourlyRows.length > 0) {
      sections.push(rowsToCsv(hourlyRows, "Previsão 72h"));
    }

    const dailyRows = buildDailyRows();
    if (dailyRows.length > 0) {
      sections.push(rowsToCsv(dailyRows, "Previsão 15 dias"));
    }

    if (sections.length === 0) {
      toast({ title: "Sem dados", description: "Nenhum dado disponível para exportar.", variant: "destructive" });
      return;
    }

    const csvContent = sections.join("\n\n");
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const rowsToCsv = (rows: Record<string, unknown>[], sectionTitle: string) => {
    const headers = Object.keys(rows[0]);
    return [
      `--- ${sectionTitle} ---`,
      headers.join(";"),
      ...rows.map(row => headers.map(h => String(row[h] ?? "")).join(";"))
    ].join("\n");
  };

  const handleExport = async (format: "csv-current" | "csv-hourly" | "csv-daily" | "excel") => {
    setIsExporting(true);
    try {
      const citySlug = location.city.toLowerCase().replace(/\s+/g, "-");
      const date = new Date().toISOString().split("T")[0];

      switch (format) {
        case "csv-current":
          downloadCSV(buildCurrentRows(), `clima-atual-${citySlug}-${date}.csv`);
          break;
        case "csv-hourly":
          downloadCSV(buildHourlyRows(), `previsao-72h-${citySlug}-${date}.csv`);
          break;
        case "csv-daily":
          downloadCSV(buildDailyRows(), `previsao-15d-${citySlug}-${date}.csv`);
          break;
        case "excel":
          downloadExcel(`relatorio-completo-${citySlug}-${date}.csv`);
          break;
      }

      toast({ title: "Exportado!", description: `Arquivo gerado para ${location.city}.` });
    } catch (error) {
      console.error("Erro ao exportar:", error);
      toast({ title: "Erro ao exportar", description: "Tente novamente.", variant: "destructive" });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" disabled={isExporting} className="h-8 w-8 p-0 sm:w-auto sm:px-3 sm:gap-1.5">
          {isExporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline text-xs">Exportar</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuLabel>Exportar Dados</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => handleExport("excel")}>
          <FileSpreadsheet className="h-4 w-4 mr-2 text-green-600" />
          <div className="flex flex-col">
            <span>CSV Completo</span>
            <span className="text-xs text-muted-foreground">Todas as séries em .csv</span>
          </div>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => handleExport("csv-current")}>
          <FileText className="h-4 w-4 mr-2" />
          <div className="flex flex-col">
            <span>CSV - Clima Atual</span>
            <span className="text-xs text-muted-foreground">Condições atuais</span>
          </div>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleExport("csv-hourly")}>
          <FileText className="h-4 w-4 mr-2" />
          <div className="flex flex-col">
            <span>CSV - Previsão 72h</span>
            <span className="text-xs text-muted-foreground">Dados horários</span>
          </div>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleExport("csv-daily")}>
          <FileText className="h-4 w-4 mr-2" />
          <div className="flex flex-col">
            <span>CSV - Previsão 15 dias</span>
            <span className="text-xs text-muted-foreground">Dados diários</span>
          </div>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
