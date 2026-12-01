import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FileDown, Loader2, Check } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getCurrentWeather, get15DayForecast, get72HourForecast } from "@/services/openmeteo";
import type { Location } from "@/data/locations";
import jsPDF from "jspdf";
import { toast } from "@/hooks/use-toast";
import logoAvanco from "@/assets/logo-avanco.png";

interface ExportPdfButtonProps {
  location: Location;
}

export const ExportPdfButton = ({ location }: ExportPdfButtonProps) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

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

  const drawRoundedRect = (pdf: jsPDF, x: number, y: number, w: number, h: number, r: number, fill?: string, stroke?: string) => {
    if (fill) pdf.setFillColor(fill);
    if (stroke) pdf.setDrawColor(stroke);
    pdf.roundedRect(x, y, w, h, r, r, fill && stroke ? "FD" : fill ? "F" : "S");
  };

  const getConditionText = (code: string): string => {
    const conditions: Record<string, string> = {
      "1": "Céu Limpo",
      "1n": "Céu Limpo (Noite)",
      "2": "Parcialmente Nublado",
      "2n": "Parcialmente Nublado",
      "2r": "Pancadas de Chuva",
      "3": "Nublado",
      "3n": "Nublado",
      "4": "Chuva",
      "4n": "Chuva",
      "4r": "Chuva Forte",
      "4t": "Tempestade",
      "5": "Chuva Leve",
      "6": "Tempestade",
      "8": "Neve",
      "9": "Neblina",
    };
    return conditions[code] || "Variável";
  };

  const loadImageAsBase64 = async (src: string): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Could not get canvas context"));
          return;
        }
        ctx.drawImage(img, 0, 0);
        resolve(canvas.toDataURL("image/png"));
      };
      img.onerror = reject;
      img.src = src;
    });
  };

  const generatePdf = async () => {
    setIsGenerating(true);

    try {
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 12;
      const contentWidth = pageWidth - margin * 2;
      const footerReserve = 14; // space reserved for footer at bottom
      const maxY = pageHeight - footerReserve;
      let y = margin;

      // Colors
      const primaryColor = "#D4E300";
      const darkColor = "#1E2B33";
      const textColor = "#2D3E4A";
      const lightGray = "#F5F7FA";
      const mediumGray = "#8B9CAB";

      /** Returns true if a new page was added */
      const checkPageBreak = (neededHeight: number): boolean => {
        if (y + neededHeight > maxY) {
          pdf.addPage();
          y = margin;
          return true;
        }
        return false;
      };

      // === HEADER with logo ===
      let logoBase64: string | null = null;
      try {
        logoBase64 = await loadImageAsBase64(logoAvanco);
      } catch (e) {
        console.warn("Could not load logo:", e);
      }

      drawRoundedRect(pdf, margin, y, contentWidth, 30, 3, darkColor);

      if (logoBase64) {
        pdf.addImage(logoBase64, "PNG", margin + 4, y + 4, 22, 22);
      }
      
      pdf.setFontSize(18);
      pdf.setFont("helvetica", "bold");
      pdf.setTextColor(primaryColor);
      pdf.text("RELATÓRIO METEOROLÓGICO", pageWidth / 2 + 10, y + 12, { align: "center" });

      pdf.setFontSize(11);
      pdf.setFont("helvetica", "normal");
      pdf.setTextColor("#FFFFFF");
      pdf.text(`${location.city}, ${location.state}`, pageWidth / 2 + 10, y + 20, { align: "center" });

      pdf.setFontSize(7);
      pdf.setTextColor(mediumGray);
      const generatedDate = new Date().toLocaleString("pt-BR", {
        day: "2-digit",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
      pdf.text(`Gerado em: ${generatedDate}`, pageWidth / 2 + 10, y + 27, { align: "center" });

      y += 36;

      // === LOCATION INFO ===
      drawRoundedRect(pdf, margin, y, contentWidth, 14, 2, lightGray);
      
      pdf.setFontSize(8);
      pdf.setFont("helvetica", "bold");
      pdf.setTextColor(textColor);
      pdf.text("INFORMAÇÕES", margin + 4, y + 5);

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(7);
      pdf.text(`Local: ${location.local || location.city}`, margin + 4, y + 10);
      pdf.text(`Coord: ${location.latitude.toFixed(4)}°, ${location.longitude.toFixed(4)}°`, margin + 80, y + 10);

      y += 18;

      // === CURRENT WEATHER ===
      if (currentData?.data) {
        const weather = currentData.data;
        const sectionH = 40;

        checkPageBreak(sectionH + 6);
        drawRoundedRect(pdf, margin, y, contentWidth, sectionH, 3, "#FFFFFF", darkColor);
        
        drawRoundedRect(pdf, margin, y, contentWidth, 8, 2, darkColor);
        pdf.setFontSize(9);
        pdf.setFont("helvetica", "bold");
        pdf.setTextColor("#FFFFFF");
        pdf.text("CONDIÇÕES ATUAIS", margin + 4, y + 5.5);

        pdf.setFontSize(28);
        pdf.setFont("helvetica", "bold");
        pdf.setTextColor(textColor);
        pdf.text(`${Math.round(weather.temperature)}°C`, margin + 15, y + 26);

        pdf.setFontSize(9);
        pdf.setTextColor(mediumGray);
        pdf.text(weather.condition || "N/A", margin + 15, y + 33);

        const statsX = margin + 60;
        const colW = 32;
        pdf.setFontSize(7);

        const stats = [
          { label: "Sensação", value: `${Math.round(weather.sensation)}°C` },
          { label: "Umidade", value: `${weather.humidity}%` },
          { label: "Pressão", value: `${weather.pressure} hPa` },
          { label: "Vento", value: `${weather.wind_velocity} km/h` },
        ];

        stats.forEach((stat, i) => {
          const sx = statsX + (i % 2) * colW;
          const sy = y + 16 + Math.floor(i / 2) * 10;
          pdf.setFont("helvetica", "bold");
          pdf.setTextColor(textColor);
          pdf.text(stat.label, sx, sy);
          pdf.setFont("helvetica", "normal");
          pdf.setTextColor(mediumGray);
          pdf.text(stat.value, sx, sy + 4);
        });

        y += sectionH + 6;
      }

      // === HOURLY FORECAST (Next 12h) ===
      let allHours: Array<{ hour: string; temp: number; rain: number }> = [];
      
      if (hourlyData?.data && Array.isArray(hourlyData.data)) {
        allHours = hourlyData.data.slice(0, 12).map((raw: unknown) => {
          const item = (raw ?? {}) as Record<string, unknown>;
          const temperature = item.temperature as { temperature?: number } | undefined;
          const rain = item.rain as { precipitation?: number } | number | undefined;
          const date = String(item.date ?? "");
          const hourMatch = date.match(/(?:T| )(\d{2}):\d{2}/);
          const hour = hourMatch ? `${hourMatch[1]}h` : "";
          const tempValue = temperature?.temperature ?? Number(item.temp ?? 0);
          const rainValue =
            typeof rain === "object" && rain !== null ? Number(rain.precipitation ?? 0) : Number(rain ?? 0);
          return {
            hour,
            temp: Number.isFinite(tempValue) ? tempValue : 0,
            rain: Number.isFinite(rainValue) ? rainValue : 0,
          };
        });
      }

      if (allHours.length > 0) {
        const sectionH = 30;
        checkPageBreak(sectionH + 6);
        drawRoundedRect(pdf, margin, y, contentWidth, sectionH, 3, "#FFFFFF", darkColor);
        
        drawRoundedRect(pdf, margin, y, contentWidth, 8, 2, darkColor);
        pdf.setFontSize(9);
        pdf.setFont("helvetica", "bold");
        pdf.setTextColor("#FFFFFF");
        pdf.text("PRÓXIMAS 12 HORAS", margin + 4, y + 5.5);

        const usableW = contentWidth - 8; // 4mm padding each side
        const hourWidth = usableW / allHours.length;
        allHours.forEach((h, i) => {
          const hx = margin + 4 + i * hourWidth;

          pdf.setFontSize(6);
          pdf.setFont("helvetica", "bold");
          pdf.setTextColor(mediumGray);
          pdf.text(h.hour, hx, y + 15);

          pdf.setFontSize(9);
          pdf.setFont("helvetica", "bold");
          pdf.setTextColor(textColor);
          pdf.text(`${Math.round(h.temp)}°`, hx, y + 21);

          if (h.rain > 0) {
            pdf.setFontSize(5);
            pdf.setTextColor("#3B82F6");
            pdf.text(`${h.rain.toFixed(1)}mm`, hx, y + 26);
          }
        });

        y += sectionH + 6;
      }

      // === 15-DAY FORECAST (with proper per-row pagination) ===
      const forecastData = Array.isArray(dailyData?.data) ? dailyData.data.slice(0, 15) : [];
      
      if (forecastData.length > 0) {
        const rowHeight = 6;
        const headerH = 8;
        const tableHeaderH = 5;
        const sectionTitleH = headerH + tableHeaderH + 2; // title bar + column headers + gap

        const cols = { 
          date: margin + 4, 
          condition: margin + 38, 
          min: margin + 100, 
          max: margin + 120, 
          rain: margin + 145 
        };

        const drawSectionHeader = () => {
          drawRoundedRect(pdf, margin, y, contentWidth, headerH, 2, darkColor);
          pdf.setFontSize(9);
          pdf.setFont("helvetica", "bold");
          pdf.setTextColor("#FFFFFF");
          pdf.text("PREVISÃO 15 DIAS", margin + 4, y + 5.5);
          y += headerH + 1;
        };

        const drawColumnHeaders = () => {
          pdf.setFontSize(6);
          pdf.setFont("helvetica", "bold");
          pdf.setTextColor(mediumGray);
          pdf.text("DATA", cols.date, y + 3);
          pdf.text("CONDIÇÃO", cols.condition, y + 3);
          pdf.text("MÍN", cols.min, y + 3);
          pdf.text("MÁX", cols.max, y + 3);
          pdf.text("CHUVA", cols.rain, y + 3);
          y += tableHeaderH + 1;
        };

        // Initial section header
        checkPageBreak(sectionTitleH + rowHeight);
        drawSectionHeader();
        drawColumnHeaders();

        forecastData.forEach((raw: unknown, index: number) => {
          const day = (raw ?? {}) as Record<string, unknown>;
          const temperature = day.temperature as { min?: number; max?: number } | undefined;
          const rain = day.rain as { probability?: number } | undefined;
          const textIcon = day.text_icon as { icon?: { day?: string } } | undefined;
          // Check if this row fits; if not, break to new page and redraw headers
          if (y + rowHeight > maxY) {
            pdf.addPage();
            y = margin;
            drawSectionHeader();
            drawColumnHeaders();
          }

          // Zebra striping
          if (index % 2 === 1) {
            pdf.setFillColor(lightGray);
            pdf.rect(margin, y - 1, contentWidth, rowHeight, "F");
          }

          const minTemp = temperature?.min ?? 0;
          const maxTemp = temperature?.max ?? 0;
          const rainProb = rain?.probability ?? 0;
          const icon = textIcon?.icon?.day || "1";

          let dateLabel = String(day.date ?? "-");
          if (index === 0) dateLabel = "Hoje";
          else if (index === 1) dateLabel = "Amanhã";
          else {
            try {
              const date = new Date(`${String(day.date ?? "")}T12:00:00`);
              const weekdays = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
              dateLabel = `${weekdays[date.getDay()]}, ${date.getDate().toString().padStart(2, "0")}/${(date.getMonth() + 1).toString().padStart(2, "0")}`;
            } catch {
              // keep original
            }
          }

          pdf.setFontSize(7);
          pdf.setFont("helvetica", index < 2 ? "bold" : "normal");
          pdf.setTextColor(textColor);
          pdf.text(dateLabel, cols.date, y + 3);

          pdf.setFont("helvetica", "normal");
          const conditionText = getConditionText(icon).substring(0, 22);
          pdf.text(conditionText, cols.condition, y + 3);

          pdf.setTextColor("#3B82F6");
          pdf.text(`${Math.round(minTemp)}°C`, cols.min, y + 3);
          
          pdf.setTextColor("#F97316");
          pdf.text(`${Math.round(maxTemp)}°C`, cols.max, y + 3);

          pdf.setTextColor(rainProb > 50 ? "#3B82F6" : mediumGray);
          pdf.text(`${rainProb}%`, cols.rain, y + 3);

          y += rowHeight;
        });

        y += 6;
      }

      // === STATISTICS SUMMARY ===
      if (forecastData.length > 0) {
        const summaryH = 22;
        checkPageBreak(summaryH + 6);

        const temps = forecastData.map((raw: unknown) => {
          const d = (raw ?? {}) as Record<string, unknown>;
          const temperature = d.temperature as { min?: number; max?: number } | undefined;
          return {
            min: temperature?.min ?? 0,
            max: temperature?.max ?? 0,
          };
        });
        const avgMin = temps.reduce((sum, t) => sum + t.min, 0) / temps.length;
        const avgMax = temps.reduce((sum, t) => sum + t.max, 0) / temps.length;
        const overallMin = Math.min(...temps.map((t) => t.min));
        const overallMax = Math.max(...temps.map((t) => t.max));
        const avgRain =
          forecastData.reduce((sum, raw: unknown) => {
            const d = (raw ?? {}) as Record<string, unknown>;
            const rain = d.rain as { probability?: number } | undefined;
            return sum + (rain?.probability ?? 0);
          }, 0) / forecastData.length;

        drawRoundedRect(pdf, margin, y, contentWidth, summaryH, 3, lightGray);

        pdf.setFontSize(8);
        pdf.setFont("helvetica", "bold");
        pdf.setTextColor(textColor);
        pdf.text("RESUMO ESTATÍSTICO", margin + 4, y + 6);

        const statWidth = contentWidth / 5;
        const statData = [
          { label: "Mín. Média", value: `${avgMin.toFixed(1)}°C`, color: "#3B82F6" },
          { label: "Máx. Média", value: `${avgMax.toFixed(1)}°C`, color: "#F97316" },
          { label: "Mín. Absoluta", value: `${overallMin.toFixed(0)}°C`, color: "#06B6D4" },
          { label: "Máx. Absoluta", value: `${overallMax.toFixed(0)}°C`, color: "#EF4444" },
          { label: "Prob. Chuva", value: `${avgRain.toFixed(0)}%`, color: "#3B82F6" },
        ];

        statData.forEach((stat, i) => {
          const sx = margin + 4 + i * statWidth;
          pdf.setFontSize(6);
          pdf.setFont("helvetica", "normal");
          pdf.setTextColor(mediumGray);
          pdf.text(stat.label, sx, y + 12);
          
          pdf.setFontSize(10);
          pdf.setFont("helvetica", "bold");
          pdf.setTextColor(stat.color);
          pdf.text(stat.value, sx, y + 18);
        });

        y += summaryH + 6;
      }

      // === FOOTER (on each page) ===
      const totalPages = pdf.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        pdf.setPage(i);
        const footerY = pageHeight - 8;
        pdf.setDrawColor(darkColor);
        pdf.setLineWidth(0.3);
        pdf.line(margin, footerY - 3, pageWidth - margin, footerY - 3);

        pdf.setFontSize(6);
        pdf.setTextColor(mediumGray);
        pdf.text("Dados: Open-Meteo", margin, footerY);
        pdf.text("Grupo Avanço • Previsão do Tempo", pageWidth / 2, footerY, { align: "center" });
        pdf.text(`Página ${i} de ${totalPages}`, pageWidth - margin, footerY, { align: "right" });
      }

      const fileName = `relatorio-${location.city.toLowerCase().replace(/\s+/g, "-")}-${new Date().toISOString().split("T")[0]}.pdf`;
      pdf.save(fileName);

      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 2000);

      toast({
        title: "PDF gerado!",
        description: `Relatório de ${location.city} baixado.`,
      });
    } catch (error) {
      console.error("Erro ao gerar PDF:", error);
      toast({
        title: "Erro ao gerar PDF",
        description: "Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={generatePdf}
      disabled={isGenerating}
      className="h-8 w-8 p-0 sm:w-auto sm:px-3 sm:gap-1.5 transition-all"
    >
      {isGenerating ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : showSuccess ? (
        <Check className="h-3.5 w-3.5 text-green-500" />
      ) : (
        <FileDown className="h-3.5 w-3.5" />
      )}
      <span className="hidden sm:inline text-xs">{showSuccess ? "OK!" : "PDF"}</span>
    </Button>
  );
};
