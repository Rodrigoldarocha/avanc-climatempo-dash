import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { getCurrentWeather, get15DayForecast, mapWeatherConditionCode } from "@/services/openmeteo";

const LOCATION_CODE = 3427;

const forecastPayload = {
  latitude: -10.158172,
  longitude: -48.315796,
  timezone: "America/Araguaina",
  utc_offset_seconds: -10800,
  current: {
    time: "2026-11-30T19:00",
    interval: 900,
    temperature_2m: 27.8,
    relative_humidity_2m: 84,
    apparent_temperature: 34.1,
    is_day: 0,
    precipitation: 0,
    weather_code: 0,
    surface_pressure: 980.3,
    wind_speed_10m: 1.6,
    wind_direction_10m: 276,
  },
  hourly: {
    time: Array.from({ length: 48 }, (_, hour) => {
      const day = hour < 24 ? "2026-11-30" : "2026-12-01";
      const hh = String(hour % 24).padStart(2, "0");
      return `${day}T${hh}:00`;
    }),
    temperature_2m: Array.from({ length: 48 }, () => 25),
    relative_humidity_2m: Array.from({ length: 48 }, () => 70),
    precipitation: Array.from({ length: 48 }, () => 0),
    weather_code: Array.from({ length: 48 }, () => 2),
    wind_speed_10m: Array.from({ length: 48 }, () => 12),
    wind_direction_10m: Array.from({ length: 48 }, () => 90),
    is_day: Array.from({ length: 48 }, (_, hour) => (hour % 24 >= 6 && hour % 24 < 18 ? 1 : 0)),
  },
  daily: {
    time: Array.from({ length: 16 }, (_, day) => {
      const date = new Date(Date.UTC(2026, 10, 30 + day));
      return date.toISOString().slice(0, 10);
    }),
    weather_code: Array.from({ length: 16 }, (_, day) => (day % 4 === 0 ? 61 : 3)),
    temperature_2m_max: Array.from({ length: 16 }, (_, day) => 30 + (day % 3)),
    temperature_2m_min: Array.from({ length: 16 }, (_, day) => 20 + (day % 3)),
    precipitation_probability_max: Array.from({ length: 16 }, (_, day) => (day % 4 === 0 ? 80 : 10)),
    precipitation_sum: Array.from({ length: 16 }, (_, day) => (day % 4 === 0 ? 5 : 0)),
    wind_speed_10m_max: Array.from({ length: 16 }, () => 18),
    wind_direction_10m_dominant: Array.from({ length: 16 }, () => 135),
    sunrise: Array.from({ length: 16 }, () => "2026-11-30T05:45"),
    sunset: Array.from({ length: 16 }, () => "2026-11-30T18:20"),
  },
};

describe("Open-Meteo service", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("maps WMO codes to normalized icon codes", () => {
    expect(mapWeatherConditionCode(0, true)).toBe("1");
    expect(mapWeatherConditionCode(0, false)).toBe("1n");
    expect(mapWeatherConditionCode(2, true)).toBe("2");
    expect(mapWeatherConditionCode(3, true)).toBe("3");
    expect(mapWeatherConditionCode(61, true)).toBe("4");
    expect(mapWeatherConditionCode(95, true)).toBe("4t");
    expect(mapWeatherConditionCode(99, true)).toBe("6");
    expect(mapWeatherConditionCode(45, true)).toBe("9");
  });

  it("returns current weather from the Open-Meteo payload", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify(forecastPayload), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    const data = await getCurrentWeather(LOCATION_CODE);

    expect(data.name).toBeTruthy();
    expect(data.data.temperature).toBeCloseTo(27.8);
    expect(data.data.humidity).toBe(84);
    expect(data.data.icon).toBe("1n");
    expect(data.data.condition).toBe("Céu limpo");
  });

  it("returns 15 daily entries", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify(forecastPayload), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    const data = await get15DayForecast(LOCATION_CODE);

    expect(data.data).toHaveLength(15);
    expect(data.data[0].temperature.max).toBeGreaterThan(data.data[0].temperature.min);
  });

  it("falls back to cached data when the provider fails", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify(forecastPayload), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: true, reason: "Service unavailable" }), {
          status: 500,
          headers: { "Content-Type": "application/json" },
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    const first = await getCurrentWeather(LOCATION_CODE);
    expect(first.__cachedAt).toBeUndefined();

    // Force cache expiry while keeping the stored payload.
    const raw = localStorage.getItem(`openmeteo-cache:v2:forecast:${LOCATION_CODE}`);
    expect(raw).toBeTruthy();
    const parsed = JSON.parse(raw as string);
    parsed.savedAt = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    localStorage.setItem(`openmeteo-cache:v2:forecast:${LOCATION_CODE}`, JSON.stringify(parsed));

    const second = await getCurrentWeather(LOCATION_CODE);
    expect(second.__cachedAt).toBeTruthy();
    expect(second.data.temperature).toBeCloseTo(27.8);
  });

  it("throws a clear error when the provider responds with a 500 and no cache exists", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: true, reason: "Service unavailable" }), {
          status: 500,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    await expect(getCurrentWeather(LOCATION_CODE)).rejects.toThrow(/Service unavailable/);
  });
});
