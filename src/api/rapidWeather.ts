import type { City, Condition, Summary, WeatherBundle } from "../types";
import { generateWeather } from "../lib/mockWeather";
import { deriveAlerts, moonPhaseAt } from "../lib/astro";
import { mapCondition } from "./openWeather";

const BASE = "https://weather-api167.p.rapidapi.com/api/weather/current";
const HOST = "weather-api167.p.rapidapi.com";
const DAY = 86400000;

type JsonRecord = Record<string, unknown>;

interface RapidCurrent {
  temp: number;
  feelsLike: number;
  condition: Condition;
  high: number;
  low: number;
  humidity: number;
  wind: number;
  windGust: number;
  windDeg: number;
  uv: number;
  visibility: number;
  pressure: number;
  dewPoint: number;
  cloudCover: number;
  precip: number;
  sunrise?: number;
  sunset?: number;
  updatedAt: number;
  tz?: number;
}

const asRecord = (value: unknown): JsonRecord | undefined =>
  value !== null && typeof value === "object" && !Array.isArray(value) ? (value as JsonRecord) : undefined;

const numeric = (...values: unknown[]): number | undefined => {
  for (const value of values) {
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) return Number(value);
  }
  return undefined;
};

const text = (...values: unknown[]): string | undefined =>
  values.find((value): value is string => typeof value === "string" && value.length > 0);

function timestamp(value: unknown): number | undefined {
  const n = numeric(value);
  if (n !== undefined) return n > 1e12 ? n : n * 1000;
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

function conditionFrom(weather: JsonRecord, root: JsonRecord): Condition {
  const id = numeric(weather.id, root.weather_id, root.condition_id);
  if (id !== undefined) return mapCondition(id, text(weather.icon) ?? "d");
  const description = `${text(weather.main, weather.description, root.condition, root.description) ?? ""}`.toLowerCase();
  if (description.includes("thunder") || description.includes("storm")) return "storm";
  if (description.includes("snow") || description.includes("sleet")) return "snow";
  if (description.includes("drizzle")) return "light-rain";
  if (description.includes("rain")) return "rain";
  if (description.includes("fog") || description.includes("mist") || description.includes("haze")) return "fog";
  if (description.includes("clear") || description.includes("sun")) {
    return (text(weather.icon)?.endsWith("n") ?? false) ? "clear-night" : "sunny";
  }
  if (description.includes("few cloud") || description.includes("scattered cloud")) return "partly-cloudy";
  return "cloudy";
}

function percent(value: number | undefined, fallback: number): number {
  if (value === undefined) return fallback;
  return Math.round(Math.max(0, Math.min(100, value <= 1 ? value * 100 : value)));
}

async function fetchCurrent(city: City, key: string): Promise<RapidCurrent> {
  const url = new URL(BASE);
  url.searchParams.set("lon", String(city.lon));
  url.searchParams.set("lat", String(city.lat));
  const countryCodes: Record<string, string> = { USA: "US", UK: "GB", UAE: "AE", Türkiye: "TR" };
  const country = city.countryCode ?? countryCodes[city.country] ?? city.country;
  url.searchParams.set("place", [city.name, country].filter(Boolean).join(","));
  url.searchParams.set("units", "metric");
  url.searchParams.set("lang", "en");
  url.searchParams.set("mode", "json");

  const response = await fetch(url, {
    headers: {
      "x-rapidapi-key": key,
      "x-rapidapi-host": HOST,
      Accept: "application/json",
    },
  });
  const body: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    const payload = asRecord(body);
    const message = text(payload?.message, payload?.error) ?? `Request failed (${response.status})`;
    throw new Error(message);
  }

  const envelope = asRecord(body);
  const root = asRecord(envelope?.data) ?? asRecord(envelope?.result) ?? envelope;
  if (!root) throw new Error("The weather service returned an invalid response.");
  const current = asRecord(root.current) ?? asRecord(root.main) ?? root;
  const main = asRecord(current.main) ?? current;
  const wind = asRecord(root.wind) ?? asRecord(current.wind) ?? {};
  const clouds = asRecord(root.clouds) ?? asRecord(current.clouds) ?? {};
  const sys = asRecord(root.sys) ?? asRecord(current.sys) ?? {};
  const weatherList = Array.isArray(root.weather) ? root.weather : Array.isArray(current.weather) ? current.weather : [];
  const weather = asRecord(weatherList[0]) ?? asRecord(current.weather) ?? {};

  const temp = numeric(main.temp, main.temperature, root.temperature);
  if (temp === undefined) throw new Error("The weather service response did not include a temperature.");

  const synthetic = generateWeather(city);
  const speedMs = numeric(wind.speed, current.wind_speed, root.wind_speed) ?? synthetic.current.wind / 3.6;
  const rain = asRecord(root.rain) ?? asRecord(current.rain) ?? {};
  const pop = numeric(current.pop, root.pop, current.precipitation_probability, root.precipitation_probability);
  const rainMm = numeric(rain["1h"], rain["3h"]);
  const condition = conditionFrom(weather, root);
  const sunrise = timestamp(sys.sunrise ?? root.sunrise ?? current.sunrise);
  const sunset = timestamp(sys.sunset ?? root.sunset ?? current.sunset);
  const updatedAt = timestamp(root.dt ?? current.dt ?? root.updatedAt) ?? Date.now();
  const tz = numeric(root.timezone, current.timezone);
  const high = numeric(main.temp_max, main.tempMax, current.temp_max, root.temp_max);
  const low = numeric(main.temp_min, main.tempMin, current.temp_min, root.temp_min);
  const humidity = numeric(main.humidity, current.humidity, root.humidity) ?? synthetic.current.humidity;
  const visibilityMeters = numeric(current.visibility, root.visibility);
  const uv = numeric(current.uvi, current.uv, root.uvi, root.uv);

  return {
    temp,
    feelsLike: numeric(main.feels_like, main.feelsLike, current.feels_like, root.feels_like) ?? temp,
    condition,
    high: high === undefined ? Math.max(temp, synthetic.daily[0].high) : high,
    low: low === undefined ? Math.min(temp, synthetic.daily[0].low) : low,
    humidity: Math.max(0, Math.min(100, humidity)),
    wind: Math.max(0, speedMs * 3.6),
    windGust: Math.max(0, (numeric(wind.gust, current.wind_gust, root.wind_gust) ?? speedMs * 1.4) * 3.6),
    windDeg: numeric(wind.deg, current.wind_deg, root.wind_deg) ?? synthetic.current.windDeg,
    uv: uv ?? synthetic.current.uv,
    visibility: visibilityMeters === undefined ? synthetic.current.visibility : Math.max(0, visibilityMeters / 1000),
    pressure: numeric(main.pressure, current.pressure, root.pressure) ?? synthetic.current.pressure,
    dewPoint: numeric(current.dew_point, current.dewPoint, root.dew_point) ?? temp - ((100 - humidity) / 5),
    cloudCover: numeric(clouds.all, current.clouds, current.cloudCover, root.clouds) ?? synthetic.current.cloudCover,
    precip: percent(pop, rainMm !== undefined && rainMm > 0 ? Math.min(1, rainMm / 5) : synthetic.current.precip / 100),
    sunrise,
    sunset,
    updatedAt,
    tz,
  };
}

export async function fetchRapidWeather(city: City, key: string): Promise<WeatherBundle> {
  const live = await fetchCurrent(city, key);
  const base = generateWeather(city, live.updatedAt);
  const tz = live.tz ?? base.tz;
  const todayStart = Math.floor((live.updatedAt + tz * 1000) / DAY) * DAY - tz * 1000;
  const shift = todayStart - base.daily[0].ts;
  const current = {
    ...base.current,
    ...live,
    sunrise: live.sunrise ?? base.current.sunrise + shift,
    sunset: live.sunset ?? base.current.sunset + shift,
    moonPhase: moonPhaseAt(live.updatedAt).phase,
  };
  const daily = base.daily.map((day, index) => ({
    ...day,
    ts: day.ts + shift,
    sunrise: day.sunrise + shift,
    sunset: day.sunset + shift,
    ...(index === 0
      ? {
          condition: live.condition,
          high: live.high,
          low: live.low,
          wind: current.wind,
          humidity: current.humidity,
          uv: current.uv,
          sunrise: current.sunrise,
          sunset: current.sunset,
        }
      : {}),
  }));
  const localHour = new Date(live.updatedAt + tz * 1000).getUTCHours();
  const temperatureShift = live.temp - base.current.temp;
  const hourlyByDay = base.hourlyByDay.map((hours, dayIndex) =>
    hours.map((hour) => {
      const ts = hour.ts + shift;
      if (dayIndex === 0 && hour.hour === localHour) {
        return { ...hour, ts, temp: live.temp, feelsLike: live.feelsLike, condition: live.condition, humidity: live.humidity, wind: live.wind, precip: live.precip };
      }
      return {
        ...hour,
        ts,
        temp: Math.round((hour.temp + temperatureShift) * 10) / 10,
        feelsLike: Math.round((hour.feelsLike + temperatureShift) * 10) / 10,
      };
    })
  );
  const monthly = base.monthly.map((day, index) =>
    index === 0
      ? { ...day, ts: daily[0].ts, high: live.high, low: live.low, mean: (live.high + live.low) / 2, condition: live.condition }
      : { ...day, ts: day.ts + shift }
  );
  const partial = {
    city,
    source: "live" as const,
    tz,
    updatedAt: live.updatedAt,
    current,
    hourlyByDay,
    daily,
    monthly,
    air: base.air,
  };
  return { ...partial, alerts: deriveAlerts(partial, { tempUnit: "C", windUnit: "kmh" }) };
}

export async function fetchRapidWeatherSummary(city: City, key: string): Promise<Summary> {
  const c = await fetchCurrent(city, key);
  return {
    temp: c.temp,
    condition: c.condition,
    high: c.high,
    low: c.low,
    precip: c.precip,
    wind: c.wind,
    cloud: c.cloudCover,
    pressure: c.pressure,
    humidity: c.humidity,
  };
}

export async function testRapidApiKey(key: string): Promise<void> {
  if (!key.trim()) throw new Error("Enter an API key first.");
  const london: City = { id: "london", name: "London", country: "GB", lat: 51.5074, lon: -0.1278 };
  await fetchCurrent(london, key.trim());
}
