// Open-Meteo API Service — gratuita, sem chave e sem proxy.
// Documentação: https://open-meteo.com/en/docs
// Previsão: até 16 dias. Histórico: arquivo ERA5 desde 1940.
import { getLocationByCode, type Location } from "@/data/locations";

export type ApiEndpoint = "current" | "hours72" | "days15" | "history";

export const ENDPOINT_LABELS: Record<ApiEndpoint, string> = {
  current: "Clima atual",
  hours72: "Previsão 72h",
  days15: "Previsão 15 dias",
  history: "Histórico climático",
};

export class ApiError extends Error {
  endpoint?: ApiEndpoint;
  status?: number;
  retryable = true;

  constructor(message: string, endpoint?: ApiEndpoint, status?: number) {
    super(message);
    this.name = "ApiError";
    this.endpoint = endpoint;
    this.status = status;
  }
}

export class ApiConfigError extends ApiError {
  constructor(message: string, endpoint?: ApiEndpoint) {
    super(message, endpoint);
    this.name = "ApiConfigError";
    this.retryable = false;
  }
}

export class ApiNetworkError extends ApiError {
  constructor(message: string, endpoint?: ApiEndpoint) {
    super(message, endpoint);
    this.name = "ApiNetworkError";
  }
}

export class ApiTimeoutError extends ApiError {
  constructor(message: string, endpoint?: ApiEndpoint) {
    super(message, endpoint);
    this.name = "ApiTimeoutError";
  }
}

export class ApiInvalidResponseError extends ApiError {
  constructor(message: string, endpoint?: ApiEndpoint) {
    super(message, endpoint);
    this.name = "ApiInvalidResponseError";
    this.retryable = false;
  }
}

export class ApiRateLimitError extends ApiError {
  constructor(message: string, endpoint?: ApiEndpoint) {
    super(message, endpoint, 429);
    this.name = "ApiRateLimitError";
    this.retryable = false;
  }
}

export class ApiUpstreamError extends ApiError {
  constructor(message: string, endpoint?: ApiEndpoint, status?: number) {
    super(message, endpoint, status);
    this.name = "ApiUpstreamError";
  }
}

export const describeApiError = (
  error: unknown,
  endpoint?: ApiEndpoint,
): { title: string; detail: string; retryable: boolean; code?: string } => {
  const apiError = error instanceof ApiError ? error : undefined;
  const scope = ENDPOINT_LABELS[apiError?.endpoint ?? endpoint ?? "current"];

  if (error instanceof ApiRateLimitError) {
    return {
      title: `${scope}: limite de consultas atingido`,
      detail:
        "O Open-Meteo recusou novas consultas por alguns instantes. Os dados salvos continuam disponíveis e a consulta será repetida automaticamente.",
      retryable: false,
      code: "429",
    };
  }
  if (error instanceof ApiTimeoutError) {
    return {
      title: `${scope}: tempo de resposta esgotado`,
      detail: "O provedor demorou demais para responder. Você pode tentar novamente agora.",
      retryable: true,
      code: "timeout",
    };
  }
  if (error instanceof ApiNetworkError) {
    return {
      title: `${scope}: sem conexão`,
      detail: "Não foi possível alcançar o serviço de dados. Verifique sua internet e tente novamente.",
      retryable: true,
      code: "offline",
    };
  }
  if (error instanceof ApiInvalidResponseError) {
    return {
      title: `${scope}: resposta inválida`,
      detail: "O provedor respondeu em um formato inesperado. Os dados podem estar temporariamente indisponíveis.",
      retryable: false,
      code: "invalid",
    };
  }
  if (error instanceof ApiConfigError) {
    return {
      title: `${scope}: configuração indisponível`,
      detail: error.message || "Configuração do serviço de dados ausente.",
      retryable: false,
      code: "config",
    };
  }
  if (error instanceof ApiUpstreamError) {
    return {
      title: `${scope}: falha no provedor${error.status ? ` (${error.status})` : ""}`,
      detail: error.message || "O provedor de dados retornou um erro.",
      retryable: true,
      code: error.status ? String(error.status) : "upstream",
    };
  }

  return {
    title: `${scope}: falha ao carregar`,
    detail: error instanceof Error ? error.message : "Erro desconhecido ao consultar os dados.",
    retryable: true,
  };
};

export interface CurrentWeather {
  id: number;
  name: string;
  state: string;
  country: string;
  data: {
    temperature: number;
    wind_direction: string;
    wind_velocity: number;
    humidity: number;
    condition: string;
    pressure: number;
    icon: string;
    sensation: number;
    date: string;
  };
  __cachedAt?: string;
}

export interface HourlyForecast {
  id: number;
  name: string;
  state: string;
  country: string;
  data: Array<{
    date: string;
    date_br: string;
    hour: string;
    temp: number;
    humidity: number;
    rain: number;
    wind_direction: string;
    wind_velocity: number;
    condition: string;
    icon: string;
  }>;
  __cachedAt?: string;
}

export interface DailyForecast {
  id: number;
  name: string;
  state: string;
  country: string;
  data: Array<{
    date: string;
    date_br: string;
    text_icon: {
      icon: { day: string; night: string };
      text: { pt: string };
    };
    temperature: { min: number; max: number };
    rain: { probability: number; precipitation: number };
    wind: { velocity_min: number; velocity_max: number; direction: string };
    humidity: { min: number; max: number };
    sun: { sunrise: string; sunset: string };
  }>;
  __cachedAt?: string;
}

export interface HistoricalData {
  id: number;
  name: string;
  state: string;
  country: string;
  data: Array<{
    date: string;
    temperature_min: number;
    temperature_max: number;
    rain: number;
    humidity_min: number;
    humidity_max: number;
  }>;
  __cachedAt?: string;
}

type NullableNumber = number | null;

interface OpenMeteoForecast {
  latitude?: number;
  longitude?: number;
  timezone?: string;
  utc_offset_seconds?: number;
  current?: {
    time: string;
    temperature_2m: number;
    relative_humidity_2m: number;
    apparent_temperature: number;
    is_day: number;
    precipitation: number;
    weather_code: number;
    surface_pressure: number;
    wind_speed_10m: number;
    wind_direction_10m: number;
  };
  hourly?: {
    time?: string[];
    temperature_2m?: NullableNumber[];
    relative_humidity_2m?: NullableNumber[];
    precipitation?: NullableNumber[];
    weather_code?: NullableNumber[];
    wind_speed_10m?: NullableNumber[];
    wind_direction_10m?: NullableNumber[];
    is_day?: NullableNumber[];
  };
  daily?: {
    time?: string[];
    weather_code?: NullableNumber[];
    temperature_2m_max?: NullableNumber[];
    temperature_2m_min?: NullableNumber[];
    precipitation_probability_max?: NullableNumber[];
    precipitation_sum?: NullableNumber[];
    wind_speed_10m_max?: NullableNumber[];
    wind_direction_10m_dominant?: NullableNumber[];
    sunrise?: string[];
    sunset?: string[];
  };
  error?: boolean;
  reason?: string;
  __cachedAt?: string;
}

interface CacheEntry {
  savedAt: string;
  data: unknown;
}

const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const ARCHIVE_URL = "https://archive-api.open-meteo.com/v1/archive";
const CACHE_PREFIX = "openmeteo-cache:v2:";
const FORECAST_CACHE_TTL_MS = 60 * 60 * 1000;
const HISTORY_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const inFlightRequests = new Map<string, Promise<OpenMeteoForecast>>();

const forecastCacheKey = (locationCode: number) => `${CACHE_PREFIX}forecast:${locationCode}`;
const historyCacheKey = (locationCode: number, fromDate: string) =>
  `${CACHE_PREFIX}history:${locationCode}:${fromDate}`;

export const writeCache = (key: string, data: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify({ savedAt: new Date().toISOString(), data }));
  } catch {
    // Caching is optional when storage is unavailable or full.
  }
};

export const readCache = (key: string): CacheEntry | null => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== "object" ||
      !("data" in parsed) ||
      !("savedAt" in parsed) ||
      typeof parsed.savedAt !== "string" ||
      !parsed.data ||
      typeof parsed.data !== "object"
    ) {
      return null;
    }
    return parsed as CacheEntry;
  } catch {
    return null;
  }
};

export const getCachedAt = (data: unknown): string | null => {
  if (data && typeof data === "object" && "__cachedAt" in data) {
    const value = (data as { __cachedAt?: unknown }).__cachedAt;
    return typeof value === "string" ? value : null;
  }
  return null;
};

const compassDirection = (degrees: number): string => {
  const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return directions[Math.round((Number(degrees) || 0) / 45) % directions.length];
};

const WMO_CONDITIONS: Record<number, { text: string; icon: string }> = {
  0: { text: "Céu limpo", icon: "1" },
  1: { text: "Predomínio de sol", icon: "2" },
  2: { text: "Parcialmente nublado", icon: "2" },
  3: { text: "Nublado", icon: "3" },
  45: { text: "Neblina", icon: "9" },
  48: { text: "Neblina com geada", icon: "9" },
  51: { text: "Garoa leve", icon: "4" },
  53: { text: "Garoa", icon: "4" },
  55: { text: "Garoa forte", icon: "4" },
  56: { text: "Garoa congelante", icon: "4" },
  57: { text: "Garoa congelante", icon: "4" },
  61: { text: "Chuva leve", icon: "4" },
  63: { text: "Chuva", icon: "4" },
  65: { text: "Chuva forte", icon: "4" },
  66: { text: "Chuva congelante", icon: "4" },
  67: { text: "Chuva congelante", icon: "4" },
  71: { text: "Neve leve", icon: "8" },
  73: { text: "Neve", icon: "8" },
  75: { text: "Neve forte", icon: "8" },
  77: { text: "Grãos de neve", icon: "8" },
  80: { text: "Pancadas de chuva", icon: "4" },
  81: { text: "Pancadas de chuva", icon: "4" },
  82: { text: "Pancadas fortes", icon: "4t" },
  85: { text: "Pancadas de neve", icon: "8" },
  86: { text: "Pancadas de neve forte", icon: "8" },
  95: { text: "Trovoada", icon: "4t" },
  96: { text: "Trovoada com granizo", icon: "6" },
  99: { text: "Trovoada com granizo", icon: "6" },
};

const nightIcon = (icon: string, isDay: boolean): string => {
  if (isDay) return icon;
  return ["1", "2", "3", "4", "5"].includes(icon) ? `${icon}n` : icon;
};

export const mapWeatherConditionCode = (code: number, isDay = true): string => {
  const condition = WMO_CONDITIONS[code] ?? { text: "Condição variável", icon: "2" };
  return nightIcon(condition.icon, isDay);
};

const conditionText = (code: number): string =>
  (WMO_CONDITIONS[code] ?? { text: "Condição variável" }).text;

const numberOrZero = (value: unknown): number =>
  typeof value === "number" && Number.isFinite(value) ? value : 0;

const ensureLocation = (locationCode: number, endpoint: ApiEndpoint): Location => {
  const location = getLocationByCode(locationCode);
  if (!location) {
    throw new ApiConfigError("Localidade não encontrada na lista monitorada.", endpoint);
  }
  return location;
};

const pad = (value: number) => String(value).padStart(2, "0");

const formatISODate = (date: Date): string =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const yesterday = (): Date => {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  return date;
};

const sixMonthsAgo = (): Date => {
  const date = new Date();
  date.setMonth(date.getMonth() - 6);
  return date;
};

const buildForecastUrl = (location: Location): string => {
  const url = new URL(FORECAST_URL);
  url.searchParams.set("latitude", location.latitude.toFixed(4));
  url.searchParams.set("longitude", location.longitude.toFixed(4));
  url.searchParams.set(
    "current",
    [
      "temperature_2m",
      "relative_humidity_2m",
      "apparent_temperature",
      "is_day",
      "precipitation",
      "weather_code",
      "surface_pressure",
      "wind_speed_10m",
      "wind_direction_10m",
    ].join(","),
  );
  url.searchParams.set(
    "hourly",
    [
      "temperature_2m",
      "relative_humidity_2m",
      "precipitation",
      "weather_code",
      "wind_speed_10m",
      "wind_direction_10m",
      "is_day",
    ].join(","),
  );
  url.searchParams.set(
    "daily",
    [
      "weather_code",
      "temperature_2m_max",
      "temperature_2m_min",
      "precipitation_probability_max",
      "precipitation_sum",
      "wind_speed_10m_max",
      "wind_direction_10m_dominant",
      "sunrise",
      "sunset",
    ].join(","),
  );
  url.searchParams.set("timezone", "auto");
  url.searchParams.set("forecast_days", "16");
  url.searchParams.set("temperature_unit", "celsius");
  url.searchParams.set("wind_speed_unit", "kmh");
  url.searchParams.set("precipitation_unit", "mm");
  return url.toString();
};

const buildForecastBatchUrl = (locations: Location[]): string => {
  const url = new URL(FORECAST_URL);
  url.searchParams.set("latitude", locations.map((l) => l.latitude.toFixed(4)).join(","));
  url.searchParams.set("longitude", locations.map((l) => l.longitude.toFixed(4)).join(","));
  url.searchParams.set(
    "current",
    [
      "temperature_2m",
      "relative_humidity_2m",
      "apparent_temperature",
      "is_day",
      "precipitation",
      "weather_code",
      "surface_pressure",
      "wind_speed_10m",
      "wind_direction_10m",
    ].join(","),
  );
  url.searchParams.set(
    "hourly",
    [
      "temperature_2m",
      "relative_humidity_2m",
      "precipitation",
      "weather_code",
      "wind_speed_10m",
      "wind_direction_10m",
      "is_day",
    ].join(","),
  );
  url.searchParams.set(
    "daily",
    [
      "weather_code",
      "temperature_2m_max",
      "temperature_2m_min",
      "precipitation_probability_max",
      "precipitation_sum",
      "wind_speed_10m_max",
      "wind_direction_10m_dominant",
      "sunrise",
      "sunset",
    ].join(","),
  );
  url.searchParams.set("timezone", "auto");
  url.searchParams.set("forecast_days", "16");
  url.searchParams.set("temperature_unit", "celsius");
  url.searchParams.set("wind_speed_unit", "kmh");
  url.searchParams.set("precipitation_unit", "mm");
  return url.toString();
};

const chunkArray = <T,>(items: T[], size: number): T[][] => {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) chunks.push(items.slice(i, i + size));
  return chunks;
};

const FORECAST_BATCH_CACHE_KEY = `${CACHE_PREFIX}forecast-batch`;

const fetchForecastBatchUncached = async (locations: Location[]): Promise<OpenMeteoForecast[]> => {
  const chunks = chunkArray(locations, 25);
  const collected: OpenMeteoForecast[] = [];
  for (const chunk of chunks) {
    const url = buildForecastBatchUrl(chunk);
    const payload = (await requestJson(url, "current")) as unknown;
    const arr = Array.isArray(payload) ? payload : [payload];
    collected.push(...(arr as OpenMeteoForecast[]));
  }
  if (collected.length !== locations.length) {
    throw new ApiInvalidResponseError("Resposta em lote incompleta do provedor.", "current");
  }
  return collected;
};

export const getForecastBatch = async (locations: Location[]): Promise<OpenMeteoForecast[]> => {
  const cached = readCache(FORECAST_BATCH_CACHE_KEY);
  if (cached && Date.now() - Date.parse(cached.savedAt) < FORECAST_CACHE_TTL_MS) {
    return cached.data as OpenMeteoForecast[];
  }

  let pending = inFlightRequests.get(FORECAST_BATCH_CACHE_KEY);
  if (!pending) {
    pending = fetchForecastBatchUncached(locations)
      .then((data) => {
        writeCache(FORECAST_BATCH_CACHE_KEY, data);
        return data;
      })
      .catch((error) => {
        throw error;
      });
    inFlightRequests.set(FORECAST_BATCH_CACHE_KEY, pending);
  }

  try {
    return await pending;
  } catch (error) {
    if (cached) {
      return { ...(cached.data as OpenMeteoForecast[]), __cachedAt: cached.savedAt } as unknown as OpenMeteoForecast[];
    }
    throw error;
  } finally {
    if (inFlightRequests.get(FORECAST_BATCH_CACHE_KEY) === pending) {
      inFlightRequests.delete(FORECAST_BATCH_CACHE_KEY);
    }
  }
};

const buildArchiveUrl = (location: Location, fromDate: string, toDate: string): string => {
  const url = new URL(ARCHIVE_URL);
  url.searchParams.set("latitude", location.latitude.toFixed(4));
  url.searchParams.set("longitude", location.longitude.toFixed(4));
  url.searchParams.set("start_date", fromDate);
  url.searchParams.set("end_date", toDate);
  url.searchParams.set("daily", "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum");
  url.searchParams.set("hourly", "relative_humidity_2m");
  url.searchParams.set("timezone", "auto");
  url.searchParams.set("temperature_unit", "celsius");
  url.searchParams.set("precipitation_unit", "mm");
  return url.toString();
};

const throwProviderError = (
  payload: OpenMeteoForecast,
  endpoint: ApiEndpoint,
  status?: number,
): never => {
  const reason =
    typeof payload.reason === "string" && payload.reason.trim()
      ? payload.reason
      : "O Open-Meteo não conseguiu responder a esta consulta.";

  if (status === 429) {
    throw new ApiRateLimitError(reason, endpoint);
  }
  if (status === 400 || status === 422) {
    throw new ApiConfigError(reason, endpoint);
  }
  if (status && status >= 500) {
    throw new ApiUpstreamError(reason, endpoint, status);
  }
  throw new ApiUpstreamError(reason, endpoint, status);
};

const requestJson = async (
  url: string,
  endpoint: ApiEndpoint,
): Promise<OpenMeteoForecast> => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  let response: Response;
  try {
    response = await fetch(url, { signal: controller.signal });
  } catch (error) {
    if (controller.signal.aborted || (error instanceof Error && error.name === "AbortError")) {
      throw new ApiTimeoutError("Tempo de resposta esgotado.", endpoint);
    }
    throw new ApiNetworkError("Falha de conexão com o Open-Meteo.", endpoint);
  } finally {
    clearTimeout(timeout);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ApiInvalidResponseError("O provedor retornou dados ilegíveis.", endpoint);
  }

  if (!payload || typeof payload !== "object") {
    throw new ApiInvalidResponseError("Estrutura de dados inesperada do provedor.", endpoint);
  }

  const data = payload as OpenMeteoForecast;
  if (!response.ok || data.error) {
    throwProviderError(data, endpoint, response.status);
  }

  return data;
};

const makeCachedRequest = async (
  key: string,
  ttl: number,
  fetcher: () => Promise<OpenMeteoForecast>,
  endpoint: ApiEndpoint,
): Promise<OpenMeteoForecast> => {
  const cached = readCache(key);
  let response: OpenMeteoForecast;

  if (cached && Date.now() - Date.parse(cached.savedAt) < ttl) {
    response = cached.data as OpenMeteoForecast;
  } else {
    try {
      let pending = inFlightRequests.get(key);
      if (!pending) {
        pending = fetcher().then((data) => {
          writeCache(key, data);
          return data;
        });
        inFlightRequests.set(key, pending);
      }

      try {
        response = await pending;
      } finally {
        if (inFlightRequests.get(key) === pending) inFlightRequests.delete(key);
      }
    } catch (error) {
      if (!cached) throw error;
      response = { ...(cached.data as OpenMeteoForecast), __cachedAt: cached.savedAt };
    }
  }

  return response;
};

const getForecastResponse = (location: Location, endpoint: ApiEndpoint) =>
  makeCachedRequest(
    forecastCacheKey(location.climaTempoCod),
    FORECAST_CACHE_TTL_MS,
    () => requestJson(buildForecastUrl(location), endpoint),
    endpoint,
  );

const requireCurrent = (response: OpenMeteoForecast) => {
  if (!response.current) {
    throw new ApiInvalidResponseError("Clima atual ausente na resposta.", "current");
  }
  return response.current;
};

const requireHourly = (response: OpenMeteoForecast) => {
  const hourly = response.hourly;
  if (!hourly || !Array.isArray(hourly.time) || hourly.time.length === 0) {
    throw new ApiInvalidResponseError("Previsão horária ausente na resposta.", "hours72");
  }
  return hourly;
};

const requireDaily = (response: OpenMeteoForecast, endpoint: ApiEndpoint) => {
  const daily = response.daily;
  if (!daily || !Array.isArray(daily.time) || daily.time.length === 0) {
    throw new ApiInvalidResponseError("Previsão diária ausente na resposta.", endpoint);
  }
  return daily;
};

const aggregateByDate = (times: string[], values?: NullableNumber[]) => {
  const byDate = new Map<string, number[]>();
  if (!Array.isArray(values)) return byDate;
  times.forEach((time, index) => {
    const value = values[index];
    if (typeof value !== "number" || !Number.isFinite(value)) return;
    const date = time.slice(0, 10);
    const bucket = byDate.get(date) ?? [];
    bucket.push(value);
    byDate.set(date, bucket);
  });
  return byDate;
};

export const mapCurrentWeather = (response: OpenMeteoForecast, location: Location): CurrentWeather => {
  const current = requireCurrent(response);
  return {
    id: location.climaTempoCod,
    name: location.city,
    state: location.state,
    country: "BR",
    data: {
      temperature: numberOrZero(current.temperature_2m),
      wind_direction: compassDirection(current.wind_direction_10m),
      wind_velocity: numberOrZero(current.wind_speed_10m),
      humidity: numberOrZero(current.relative_humidity_2m),
      condition: conditionText(current.weather_code),
      pressure: numberOrZero(current.surface_pressure),
      icon: mapWeatherConditionCode(current.weather_code, current.is_day === 1),
      sensation: numberOrZero(current.apparent_temperature),
      date: current.time,
    },
    ...(response.__cachedAt ? { __cachedAt: response.__cachedAt } : {}),
  };
};

export const mapHourlyForecast = (response: OpenMeteoForecast, location: Location): HourlyForecast => {
  const hourly = requireHourly(response);
  const times = hourly.time ?? [];
  const currentKey = (response.current?.time ?? "").slice(0, 13);
  const startIndex = currentKey
    ? Math.max(0, times.findIndex((time) => time.slice(0, 13) >= currentKey))
    : 0;
  const safeStart = startIndex === -1 ? 0 : startIndex;

  const data = times
    .slice(safeStart)
    .map((time, offset) => {
      const index = safeStart + offset;
      const temperature = hourly.temperature_2m?.[index];
      if (typeof temperature !== "number" || !Number.isFinite(temperature)) return null;

      const [date, clock = ""] = time.split("T");
      const code = numberOrZero(hourly.weather_code?.[index]);
      const isDay = hourly.is_day?.[index] !== 0;

      return {
        date: `${date}T${clock}:00`,
        date_br: date.split("-").reverse().join("/"),
        hour: `${clock.slice(0, 2)}h`,
        temp: temperature,
        humidity: numberOrZero(hourly.relative_humidity_2m?.[index]),
        rain: numberOrZero(hourly.precipitation?.[index]),
        wind_direction: compassDirection(numberOrZero(hourly.wind_direction_10m?.[index])),
        wind_velocity: numberOrZero(hourly.wind_speed_10m?.[index]),
        condition: conditionText(code),
        icon: mapWeatherConditionCode(code, isDay),
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null)
    .slice(0, 72);

  return {
    id: location.climaTempoCod,
    name: location.city,
    state: location.state,
    country: "BR",
    data,
    ...(response.__cachedAt ? { __cachedAt: response.__cachedAt } : {}),
  };
};

export const mapDailyForecast = (response: OpenMeteoForecast, location: Location): DailyForecast => {
  const daily = requireDaily(response, "days15");
  const hourly = response.hourly;
  const times = daily.time ?? [];

  const humidityByDate = aggregateByDate(hourly?.time ?? [], hourly?.relative_humidity_2m);
  const windByDate = aggregateByDate(hourly?.time ?? [], hourly?.wind_speed_10m);
  const rainByDate = aggregateByDate(hourly?.time ?? [], hourly?.precipitation);

  const data = times.slice(0, 15).map((date, index) => {
    const code = numberOrZero(daily.weather_code?.[index]);
    const humidityValues = humidityByDate.get(date) ?? [];
    const windValues = windByDate.get(date) ?? [];
    const rainValues = rainByDate.get(date) ?? [];

    const probability = daily.precipitation_probability_max?.[index];
    const precipitation = daily.precipitation_sum?.[index];
    const fallbackProbability = rainValues.length
      ? Math.round((rainValues.filter((value) => value > 0.1).length / rainValues.length) * 100)
      : 0;

    return {
      date,
      date_br: date.split("-").reverse().join("/"),
      text_icon: {
        icon: {
          day: mapWeatherConditionCode(code, true),
          night: mapWeatherConditionCode(code, false),
        },
        text: { pt: conditionText(code) },
      },
      temperature: {
        min: numberOrZero(daily.temperature_2m_min?.[index]),
        max: numberOrZero(daily.temperature_2m_max?.[index]),
      },
      rain: {
        probability:
          typeof probability === "number" && Number.isFinite(probability)
            ? Math.round(probability)
            : fallbackProbability,
        precipitation:
          typeof precipitation === "number" && Number.isFinite(precipitation)
            ? precipitation
            : rainValues.reduce((sum, value) => sum + value, 0),
      },
      wind: {
        velocity_min: windValues.length ? Math.min(...windValues) : 0,
        velocity_max: numberOrZero(daily.wind_speed_10m_max?.[index]),
        direction: compassDirection(numberOrZero(daily.wind_direction_10m_dominant?.[index])),
      },
      humidity: {
        min: humidityValues.length ? Math.min(...humidityValues) : 0,
        max: humidityValues.length ? Math.max(...humidityValues) : 0,
      },
      sun: {
        sunrise: daily.sunrise?.[index] ?? "",
        sunset: daily.sunset?.[index] ?? "",
      },
    };
  });

  return {
    id: location.climaTempoCod,
    name: location.city,
    state: location.state,
    country: "BR",
    data,
    ...(response.__cachedAt ? { __cachedAt: response.__cachedAt } : {}),
  };
};

const mapHistoricalData = (response: OpenMeteoForecast, location: Location): HistoricalData => {
  const daily = requireDaily(response, "history");
  const times = daily.time ?? [];
  const humidityByDate = aggregateByDate(
    response.hourly?.time ?? [],
    response.hourly?.relative_humidity_2m,
  );

  const data = times
    .map((date, index) => {
      const min = daily.temperature_2m_min?.[index];
      const max = daily.temperature_2m_max?.[index];
      if (typeof min !== "number" || typeof max !== "number") return null;

      const humidityValues = humidityByDate.get(date) ?? [];
      return {
        date,
        temperature_min: min,
        temperature_max: max,
        rain: numberOrZero(daily.precipitation_sum?.[index]),
        humidity_min: humidityValues.length ? Math.min(...humidityValues) : 0,
        humidity_max: humidityValues.length ? Math.max(...humidityValues) : 0,
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  if (data.length === 0) {
    throw new ApiInvalidResponseError("Dados históricos ausentes na resposta.", "history");
  }

  return {
    id: location.climaTempoCod,
    name: location.city,
    state: location.state,
    country: "BR",
    data,
    ...(response.__cachedAt ? { __cachedAt: response.__cachedAt } : {}),
  };
};

export const getCurrentWeather = async (locationCode: number): Promise<CurrentWeather> => {
  const location = ensureLocation(locationCode, "current");
  const response = await getForecastResponse(location, "current");
  return mapCurrentWeather(response, location);
};

export const getCurrentWeatherBatch = async (
  locations: Location[],
): Promise<CurrentWeather[]> => {
  const responses = await getForecastBatch(locations);
  return locations.map((location, index) => mapCurrentWeather(responses[index], location));
};

export const get72HourForecast = async (locationCode: number): Promise<HourlyForecast> => {
  const location = ensureLocation(locationCode, "hours72");
  const response = await getForecastResponse(location, "hours72");
  return mapHourlyForecast(response, location);
};

export const get15DayForecast = async (locationCode: number): Promise<DailyForecast> => {
  const location = ensureLocation(locationCode, "days15");
  const response = await getForecastResponse(location, "days15");
  return mapDailyForecast(response, location);
};

export const getHistoricalData = async (
  locationCode: number,
  fromDate: string = formatISODate(sixMonthsAgo()),
): Promise<HistoricalData> => {
  const location = ensureLocation(locationCode, "history");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fromDate)) {
    throw new ApiConfigError("Data inicial do histórico inválida.", "history");
  }

  const endDate = formatISODate(yesterday());
  const startDate = fromDate > endDate ? endDate : fromDate;
  const response = await makeCachedRequest(
    historyCacheKey(locationCode, startDate),
    HISTORY_CACHE_TTL_MS,
    () => requestJson(buildArchiveUrl(location, startDate, endDate), "history"),
    "history",
  );

  return mapHistoricalData(response, location);
};

export const getWeatherIcon = (condition: string): string => {
  const iconMap: Record<string, string> = {
    "1": "☀️",
    "1n": "🌙",
    "2": "⛅",
    "2n": "☁️",
    "3": "☁️",
    "3n": "☁️",
    "4": "🌧️",
    "4n": "🌧️",
    "4t": "⛈️",
    "5": "🌧️",
    "6": "⛈️",
    "8": "❄️",
    "9": "🌫️",
  };

  return iconMap[condition] || "🌤️";
};

export const formatTemperature = (temp: number): string => `${Math.round(temp)}°C`;
