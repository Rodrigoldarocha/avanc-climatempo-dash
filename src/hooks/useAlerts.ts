import { useQuery } from "@tanstack/react-query";
import { locations } from "@/data/locations";
import {
  buildAlertsForLocationData,
  runWithConcurrency,
  RAIN_MM_H_THRESHOLD,
  RAIN_PROB_THRESHOLD,
  type WeatherAlert,
} from "@/lib/alerts";
import { getForecastBatch, mapDailyForecast, mapHourlyForecast } from "@/services/openmeteo";

export const ALERTS_QUERY_KEY = ["alerts", "7d", RAIN_MM_H_THRESHOLD, RAIN_PROB_THRESHOLD] as const;

export function useAlerts() {
  return useQuery<WeatherAlert[]>({
    queryKey: ALERTS_QUERY_KEY,
    queryFn: async () => {
      const responses = await getForecastBatch(locations);
      const collected: WeatherAlert[] = [];
      locations.forEach((location, index) => {
        try {
          const daily = mapDailyForecast(responses[index], location);
          const hourly = mapHourlyForecast(responses[index], location);
          collected.push(...buildAlertsForLocationData(location, daily, hourly));
        } catch {
          // A single location must not break the whole alert list.
        }
      });
      return collected;
    },
    staleTime: 1000 * 60 * 10,
    refetchInterval: 1000 * 60 * 10,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: false,
  });
}