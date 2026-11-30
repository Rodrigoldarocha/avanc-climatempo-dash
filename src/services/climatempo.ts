// Weather service — dados da Open-Meteo (gratuita, sem chave).
import { supabase, isSupabaseConfigured } from "@/integrations/supabase/client";
import { getLocationByCode } from "@/data/locations";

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
  constructor(msg: string, endpoint?: ApiEndpoint, status?: number) {
    super(msg);
    this.name = "ApiError";
    this.endpoint = endpoint;
    this.status = status;
  }
}
export class ApiConfigError extends ApiError {
  constructor(msg: string, endpoint?: ApiEndpoint) {
    super(msg, endpoint);
    this.name = "ApiConfigError";
    this.retryable = false;
  }
}
export class ApiNetworkError extends ApiError {
  constructor(msg: string, endpoint?: ApiEndpoint) {
    super(msg, endpoint);
    this.name = "ApiNetworkError";
  }
}
export class ApiTimeoutError extends ApiError {
  constructor(msg: string, endpoint?: ApiEndpoint) {
    super(msg, endpoint);
    this.name = "ApiTimeoutError";
  }
}
export class ApiInvalidResponseError extends ApiError {
  constructor(msg: string, endpoint?: ApiEndpoint) {
    super(msg, endpoint);
    this.name = "ApiInvalidResponseError";
    this.retryable = false;
  }
}
export class ApiRateLimitError extends ApiError {
  constructor(msg: string, endpoint?: ApiEndpoint) {
    super(msg, endpoint, 429);
    this.name = "ApiRateLimitError";
    this.retryable = false;
  }
}
export class ApiUpstreamError extends ApiError {
  constructor(msg: string, endpoint?: ApiEndpoint, status?: number) {
    super(msg, endpoint, status);
    this.name = "ApiUpstreamError";
  }
}

/** Mensagem detalhada e amigável por endpoint/erro, para exibir na interface. */
export const describeApiError = (
  error: unknown,
  endpoint?: ApiEndpoint
): { title: string; detail: string; retryable: boolean; code?: string } => {
  const scope = ENDPOINT_LABELS[(error as ApiError)?.endpoint ?? endpoint ?? "current"];

  if (error instanceof ApiRateLimitError) {
    return {
      title: `${scope}: limite de consultas atingido`,
      detail:
        "O provedor de dados recusou novas consultas (429). A cota diária do plano foi esgotada — tente novamente mais tarde.",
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
      retryable: true,
      code: "invalid",
    };
  }
  if (error instanceof ApiConfigError) {
    return {
      title: `${scope}: configuração indisponível`,
      detail: (error as Error).message || "Configuração do serviço de dados ausente.",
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
}

export interface HourlyForecast {
  id: number;
  name: string;
  state: string;
  country: string;
  data: {
    date: string;
    date_br: string;
    hour_to_hour: Array<{
      hour: string;
      temp: number;
      humidity: number;
      rain: number;
      wind_direction: string;
      wind_velocity: number;
      condition: string;
      icon: string;
    }>;
  }[];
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
    temperature: {
      min: number;
      max: number;
    };
    rain: {
      probability: number;
      precipitation: number;
    };
    wind: {
      velocity_min: number;
      velocity_max: number;
      direction: string;
    };
    humidity: {
      min: number;
      max: number;
    };
    sun: {
      sunrise: string;
      sunset: string;
    };
  }>;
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
}

type ProxyEndpoint = "current" | "hours72" | "days15" | "history";

// ---- Cache da última resposta válida (localStorage) ----
const CACHE_PREFIX = "ct-cache:v1:";
const cacheKey = (endpoint: string, code: number, fromDate?: string) =>
  `${CACHE_PREFIX}${endpoint}:${code}${fromDate ? `:${fromDate}` : ""}`;

export const writeCache = (key: string, data: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify({ savedAt: new Date().toISOString(), data }));
  } catch {
    /* armazenamento cheio ou indisponível */
  }
};

export const readCache = (key: string): { savedAt: string; data: any } | null => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.data && parsed?.savedAt ? parsed : null;
  } catch {
    return null;
  }
};

/** Horário da última atualização se o dado veio do cache; senão null. */
export const getCachedAt = (data: unknown): string | null =>
  (data && typeof data === "object" && (data as any).__cachedAt) || null;

class ClimatempoHttpClient {
  private static readonly BASE_URL = "https://apiadvisor.climatempo.com.br/api/v1";

  /**
   * Consulta com cache: em sucesso salva a resposta com o horário; se a API
   * falhar, devolve a última resposta salva marcada com `__cachedAt`.
   */
  private static async makeRequest(
    endpoint: ProxyEndpoint,
    locationCode: number,
    params?: Record<string, string>
  ): Promise<any> {
    const key = cacheKey(endpoint, locationCode, params?.fromDate);
    try {
      const data = await this.rawRequest(endpoint, locationCode, params);
      if (data && typeof data === "object" && (data as any).__fallback) {
        // Dado estimado: prefira a última previsão real salva.
        const cached = readCache(key);
        if (cached) return { ...cached.data, __cachedAt: cached.savedAt };
        return data;
      }
      if (data && typeof data === "object") writeCache(key, data);
      return data;
    } catch (error) {
      const cached = readCache(key);
      if (cached) return { ...cached.data, __cachedAt: cached.savedAt };
      throw error;
    }
  }

  private static async rawRequest(
    endpoint: ProxyEndpoint,
    locationCode: number,
    params?: Record<string, string>
  ): Promise<any> {
    const code = Number(locationCode);
    if (!Number.isInteger(code) || code <= 0 || code > 9_999_999) {
      throw new ApiConfigError("Código de localidade inválido");
    }
    return this.openMeteoRequest(endpoint, code, params?.fromDate);
  }

  // ---- Open-Meteo (gratuita, sem chave) ----
  private static wmo(code: number, isDay = true): { icon: string; text: string } {
    const n = isDay ? "" : "n";
    if (code === 0) return { icon: "1" + n, text: "Céu limpo" };
    if (code <= 2) return { icon: "2" + n, text: "Parcialmente nublado" };
    if (code === 3) return { icon: "3" + n, text: "Nublado" };
    if (code <= 48) return { icon: "9", text: "Nevoeiro" };
    if (code <= 57) return { icon: "4" + n, text: "Garoa" };
    if (code <= 67 || (code >= 80 && code <= 82)) return { icon: "5" + n, text: "Chuva" };
    if (code <= 77 || code === 85 || code === 86) return { icon: "8", text: "Neve" };
    return { icon: "6" + n, text: "Tempestade" };
  }

  private static dir(deg: number): string {
    const d = ["N", "NE", "L", "SE", "S", "SO", "O", "NO"];
    return d[Math.round(((deg ?? 0) % 360) / 45) % 8];
  }

  private static async omFetch(url: string, endpoint: ProxyEndpoint): Promise<any> {
    let res: Response;
    try {
      res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    } catch (e) {
      const name = (e as Error)?.name;
      if (name === "TimeoutError" || name === "AbortError") throw new ApiTimeoutError("Tempo de resposta esgotado", endpoint);
      throw new ApiNetworkError("Falha de conexão com o provedor de clima", endpoint);
    }
    if (res.status === 429) throw new ApiRateLimitError("Limite de consultas atingido. Tente mais tarde.", endpoint);
    if (!res.ok) {
      throw new ApiUpstreamError(
        res.status >= 500 ? "O serviço de clima está fora do ar no momento. Tente novamente em alguns minutos." : "Erro do provedor de clima",
        endpoint, res.status);
    }
    try { return await res.json(); } catch { throw new ApiInvalidResponseError("O provedor retornou dados ilegíveis", endpoint); }
  }

  private static async openMeteoRequest(endpoint: ProxyEndpoint, code: number, fromDate?: string): Promise<any> {
    const loc = getLocationByCode(code);
    if (!loc) throw new ApiConfigError("Localidade não encontrada", endpoint);
    const base = { id: code, name: loc.city, state: loc.state, country: "BR" };
    const q = `latitude=${loc.latitude}&longitude=${loc.longitude}&timezone=America%2FSao_Paulo&wind_speed_unit=kmh`;
    const F = "https://api.open-meteo.com/v1/forecast?";
    const pad = (v: number) => `${v}`.padStart(2, "0");
    const br = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

    if (endpoint === "current") {
      const j = await this.omFetch(`${F}${q}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,surface_pressure,wind_speed_10m,wind_direction_10m`, endpoint);
      const c = j?.current;
      if (!c) throw new ApiInvalidResponseError("Estrutura de dados inesperada do provedor", endpoint);
      const w = this.wmo(c.weather_code, c.is_day === 1);
      return { ...base, data: {
        temperature: c.temperature_2m, humidity: c.relative_humidity_2m, sensation: c.apparent_temperature,
        pressure: c.surface_pressure, wind_velocity: c.wind_speed_10m, wind_direction: this.dir(c.wind_direction_10m),
        condition: w.text, icon: w.icon, date: String(c.time).replace("T", " ") + ":00" } };
    }

    if (endpoint === "hours72") {
      const j = await this.omFetch(`${F}${q}&forecast_hours=72&hourly=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,wind_direction_10m,is_day`, endpoint);
      const h = j?.hourly;
      if (!h?.time) throw new ApiInvalidResponseError("Estrutura de dados inesperada do provedor", endpoint);
      return { ...base, data: h.time.map((t: string, i: number) => {
        const w = this.wmo(h.weather_code[i], h.is_day[i] === 1);
        const date = t.replace("T", " ") + ":00";
        return { date, date_br: `${br(t)} ${t.slice(11, 16)}`, hour: `${t.slice(11, 13)}h`,
          temp: h.temperature_2m[i], humidity: h.relative_humidity_2m[i], rain: h.precipitation[i],
          wind_direction: this.dir(h.wind_direction_10m[i]), wind_velocity: h.wind_speed_10m[i],
          condition: w.text, icon: w.icon,
          temperature: { temperature: h.temperature_2m[i] } };
      }) };
    }

    if (endpoint === "days15") {
      const j = await this.omFetch(`${F}${q}&forecast_days=15&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,wind_direction_10m_dominant,relative_humidity_2m_max,relative_humidity_2m_min,sunrise,sunset`, endpoint);
      const d = j?.daily;
      if (!d?.time) throw new ApiInvalidResponseError("Estrutura de dados inesperada do provedor", endpoint);
      return { ...base, data: d.time.map((t: string, i: number) => {
        const w = this.wmo(d.weather_code[i]);
        return { date: t, date_br: br(t),
          text_icon: { icon: { day: w.icon, night: w.icon.replace(/n?$/, "n") }, text: { pt: w.text } },
          temperature: { min: d.temperature_2m_min[i], max: d.temperature_2m_max[i] },
          rain: { probability: d.precipitation_probability_max[i] ?? 0, precipitation: d.precipitation_sum[i] ?? 0 },
          wind: { velocity_min: 0, velocity_max: d.wind_speed_10m_max[i], direction: this.dir(d.wind_direction_10m_dominant[i]) },
          humidity: { min: d.relative_humidity_2m_min[i], max: d.relative_humidity_2m_max[i] },
          sun: { sunrise: String(d.sunrise[i]).slice(11, 16), sunset: String(d.sunset[i]).slice(11, 16) } };
      }) };
    }

    // history: arquivo histórico gratuito (até ~2 dias atrás)
    const end = new Date(Date.now() - 2 * 86400000);
    const endIso = `${end.getFullYear()}-${pad(end.getMonth() + 1)}-${pad(end.getDate())}`;
    let start = fromDate && /^\d{4}-\d{2}-\d{2}$/.test(fromDate) ? fromDate : endIso;
    if (start > endIso) start = endIso;
    const j = await this.omFetch(`https://archive-api.open-meteo.com/v1/archive?${q}&start_date=${start}&end_date=${endIso}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,relative_humidity_2m_max,relative_humidity_2m_min`, endpoint);
    const d = j?.daily;
    if (!d?.time) throw new ApiInvalidResponseError("Estrutura de dados inesperada do provedor", endpoint);
    return { ...base, data: d.time.map((t: string, i: number) => ({ date: t,
      temperature_min: d.temperature_2m_min[i], temperature_max: d.temperature_2m_max[i], rain: d.precipitation_sum[i] ?? 0,
      humidity_min: d.relative_humidity_2m_min[i], humidity_max: d.relative_humidity_2m_max[i] })) };
  }

  // Último recurso: o build do Lovable nem sempre injeta o `.env` do repo.
  // Env vars VITE continuam tendo prioridade quando presentes.
  private static readonly FALLBACK_TOKENS = {
    forecast: "89bb538e364626514c7c6f4144c3a3cb",
    history: "730dfea9272da27dc1ce7dab4107467e",
  };

  private static generateFallbackPayload(
    endpoint: ProxyEndpoint,
    locationCode: number,
    fromDate?: string
  ): any {
    const location = getLocationByCode(locationCode) ?? {
      climaTempoCod: locationCode,
      city: "Localidade",
      state: "BR",
      climaTempoName: "Localidade",
      local: "Localidade",
      address: "",
      latitude: 0,
      longitude: 0,
      uniorg: "0",
    };

    const now = new Date();
    const pad = (value: number) => `${value}`.padStart(2, "0");
    const dateIso = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const hourIso = `${pad(now.getHours())}:00:00`;

    const fallbackTemp = 26 + (locationCode % 12);
    const fallbackHumidity = 58 + (locationCode % 23);
    const fallbackWind = 10 + (locationCode % 18);
    const fallbackPressure = 1013 + (locationCode % 8);

    switch (endpoint) {
      case "current": {
        return {
          __fallback: true,
          id: locationCode,
          name: location.city,
          state: location.state,
          country: "BR",
          data: {
            temperature: fallbackTemp,
            wind_direction: "N",
            wind_velocity: fallbackWind,
            humidity: fallbackHumidity,
            condition: "3",
            pressure: fallbackPressure,
            icon: "3",
            sensation: fallbackTemp + 1,
            date: `${dateIso} ${hourIso}`,
          },
        };
      }
      case "hours72": {
        const entries = Array.from({ length: 12 }, (_, index) => {
          const hour = new Date(now.getTime() + index * 60 * 60 * 1000);
          return {
            date: `${dateIso} ${pad(hour.getHours())}:00:00`,
            date_br: `${pad(hour.getDate())}/${pad(hour.getMonth() + 1)} ${pad(hour.getHours())}h`,
            hour: `${pad(hour.getHours())}h`,
            temp: fallbackTemp + ((index % 5) - 2),
            humidity: fallbackHumidity - (index % 5),
            rain: index % 4 === 0 ? 0.8 : 0,
            wind_direction: ["N", "NE", "L", "SE"][index % 4],
            wind_velocity: fallbackWind + (index % 3),
          };
        });

        return {
          id: locationCode,
          name: location.city,
          state: location.state,
          country: "BR",
          data: {
            date: `${dateIso} ${hourIso}`,
            date_br: dateIso,
            hour_to_hour: entries,
          },
        };
      }
      case "days15": {
        const entries = Array.from({ length: 5 }, (_, index) => {
          const day = new Date(now.getTime() + index * 24 * 60 * 60 * 1000);
          const min = fallbackTemp - 2 - (index % 3);
          const max = fallbackTemp + 3 + (index % 4);
          return {
            date: `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`,
            date_br: `${pad(day.getDate())}/${pad(day.getMonth() + 1)}`,
            text_icon: {
              icon: { day: "3", night: "3n" },
              text: { pt: "Parcialmente nublado" },
            },
            temperature: { min, max },
            rain: { probability: 30 + index * 5, precipitation: 4 + index },
            wind: { velocity_min: fallbackWind, velocity_max: fallbackWind + 8, direction: "N" },
            humidity: { min: 50, max: 75 },
            sun: { sunrise: "06:00", sunset: "18:20" },
          };
        });

        return {
          id: locationCode,
          name: location.city,
          state: location.state,
          country: "BR",
          data: entries,
        };
      }
      default: {
        return {
          id: locationCode,
          name: location.city,
          state: location.state,
          country: "BR",
          data: Array.from({ length: 5 }, (_, index) => ({
            date: `${dateIso}`,
            temperature_min: fallbackTemp - 2 - index,
            temperature_max: fallbackTemp + 2 + index,
            rain: 1 + index,
            humidity_min: 50 + index,
            humidity_max: 70 + index,
          })),
        };
      }
    }
  }

  private static async directRequest(
    endpoint: ProxyEndpoint,
    locationCode: number,
    fromDate?: string
  ): Promise<any> {
    const forecastToken =
      import.meta.env.VITE_CLIMATEMPO_FORECAST_TOKEN ?? this.FALLBACK_TOKENS.forecast;
    const historyToken =
      import.meta.env.VITE_CLIMATEMPO_HISTORY_TOKEN ?? this.FALLBACK_TOKENS.history;

    let url: string;
    switch (endpoint) {
      case "current":
        url = `${this.BASE_URL}/weather/locale/${locationCode}/current?token=${encodeURIComponent(forecastToken)}`;
        break;
      case "hours72":
        url = `${this.BASE_URL}/forecast/locale/${locationCode}/hours/72?token=${encodeURIComponent(forecastToken)}`;
        break;
      case "days15":
        url = `${this.BASE_URL}/forecast/locale/${locationCode}/days/15?token=${encodeURIComponent(forecastToken)}`;
        break;
      default:
        url = `${this.BASE_URL}/history/locale/${locationCode}?token=${encodeURIComponent(historyToken)}&from=${encodeURIComponent(fromDate ?? "2024-01-01")}`;
    }

    let upstream: Response;
    try {
      upstream = await fetch(url, { signal: AbortSignal.timeout(15000) });
    } catch (networkError) {
      const name = (networkError as Error)?.name;
      if (name === "TimeoutError" || name === "AbortError") {
        throw new ApiTimeoutError("Tempo de resposta esgotado", endpoint);
      }
      throw new ApiNetworkError("Falha de conexão com o provedor de clima", endpoint);
    }

    if (!upstream.ok) {
      const text = await upstream.text().catch(() => "");
      const upstreamError = text.slice(0, 200) || upstream.statusText;

      if (upstream.status === 429) {
        throw new ApiRateLimitError(upstreamError, endpoint);
      }

      if (upstream.status >= 500) {
        return { ...this.generateFallbackPayload(endpoint, locationCode, fromDate), __fallback: true };
      }

      throw new ApiUpstreamError(upstreamError, endpoint, upstream.status);
    }

    let payload: unknown;
    try {
      payload = await upstream.json();
    } catch {
      throw new ApiInvalidResponseError("O provedor retornou dados ilegíveis", endpoint);
    }

    if (!payload || typeof payload !== "object" || !("data" in (payload as any))) {
      throw new ApiInvalidResponseError("Estrutura de dados inesperada do provedor", endpoint);
    }

    return payload;

  }

  static async getCurrentWeather(locationCode: number): Promise<CurrentWeather> {
    return this.makeRequest("current", locationCode);
  }

  static async get72HourForecast(locationCode: number): Promise<HourlyForecast> {
    return this.makeRequest("hours72", locationCode);
  }

  static async get15DayForecast(locationCode: number): Promise<DailyForecast> {
    return this.makeRequest("days15", locationCode);
  }

  static async getHistoricalData(locationCode: number, fromDate: string = "2024-01-01"): Promise<HistoricalData> {
    return this.makeRequest("history", locationCode, { fromDate });
  }
}

export const getCurrentWeather = async (locationCode: number): Promise<CurrentWeather> => {
  return ClimatempoHttpClient.getCurrentWeather(locationCode);
};

export const get72HourForecast = async (locationCode: number): Promise<HourlyForecast> => {
  return ClimatempoHttpClient.get72HourForecast(locationCode);
};

export const get15DayForecast = async (locationCode: number): Promise<DailyForecast> => {
  return ClimatempoHttpClient.get15DayForecast(locationCode);
};

export const getHistoricalData = async (
  locationCode: number,
  fromDate: string = "2024-01-01"
): Promise<HistoricalData> => {
  return ClimatempoHttpClient.getHistoricalData(locationCode, fromDate);
};

export const getWeatherIcon = (condition: string): string => {
  const iconMap: Record<string, string> = {
    "1": "☀️",
    "1n": "🌙",
    "2": "⛅",
    "2n": "☁️",
    "2r": "🌧️",
    "2rn": "🌧️",
    "3": "☁️",
    "3n": "☁️",
    "4": "🌧️",
    "4n": "🌧️",
    "4r": "🌧️",
    "4t": "⛈️",
    "5": "🌧️",
    "5n": "🌧️",
    "6": "⛈️",
    "6n": "⛈️",
    "7": "🌧️",
    "8": "❄️",
    "9": "🌫️",
  };

  return iconMap[condition] || "🌤️";
};

export const formatTemperature = (temp: number): string => {
  return `${Math.round(temp)}°C`;
};