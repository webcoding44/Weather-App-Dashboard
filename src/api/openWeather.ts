/**
 * OpenWeatherMap adapter.
 *
 * Endpoints used:
 *  - One Call 3.0     /data/3.0/onecall      (current + 48h hourly + 8 days daily)
 *  - Air Pollution    /data/2.5/air_pollution
 *  - Current weather  /data/2.5/weather      (cheap summary for city lists)
 *  - Geocoding        /geo/1.0/direct | /geo/1.0/reverse
 *
 * Everything is mapped into the app's own `WeatherBundle` type, so the UI never
 * depends on the provider. To swap providers, write another adapter that
 * returns the same shapes.
 */
import type { AirQuality, City, Condition, DailyPoint, HourlyPoint, Summary, WeatherBundle } from "../types";
import { curve, generateWeather, PRECIP_BY_CONDITION } from "../lib/mockWeather";
import { deriveAlerts, moonPhaseAt } from "../lib/astro";
import { estimateBase } from "../data/cities";

const BASE = "https://api.openweathermap.org";
const HOUR = 3600000;
const DAY = 86400000;

export function mapCondition(id: number, icon = "d"): Condition {
  if (id >= 200 && id < 300) return "storm";
  if (id >= 300 && id < 400) return "light-rain";
  if (id === 500 || id === 520) return "light-rain";
  if (id >= 500 && id < 600) return "rain";
  if (id >= 600 && id < 700) return "snow";
  if (id >= 700 && id < 800) return "fog";
  if (id === 800) return icon.endsWith("n") ? "clear-night" : "sunny";
  if (id === 801 || id === 802) return "partly-cloudy";
  return "cloudy";
}

async function getJson(url: string) {
  const res = await fetch(url);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = (body && (body as { message?: string }).message) || `Request failed (${res.status})`;
    throw new Error(res.status === 401 ? `Invalid API key — ${msg}` : msg);
  }
  return body;
}

const kmh = (ms: number) => Math.round(ms * 3.6);

export async function fetchOpenWeather(city: City, key: string): Promise<WeatherBundle> {
  const q = `lat=${city.lat}&lon=${city.lon}&appid=${encodeURIComponent(key)}`;
  const [oc, aqRes] = await Promise.all([
    getJson(`${BASE}/data/3.0/onecall?${q}&units=metric&exclude=minutely`),
    getJson(`${BASE}/data/2.5/air_pollution?${q}`).catch(() => null),
  ]);

  const tz: number = oc.timezone_offset ?? 0;
  const nowMs: number = oc.current.dt * 1000;
  const midnight0 = Math.floor((nowMs + tz * 1000) / DAY) * DAY - tz * 1000;

  const daily: DailyPoint[] = (oc.daily as any[]).slice(0, 7).map((d) => ({
    ts: midnight0 + Math.round((d.dt * 1000 - midnight0) / DAY) * DAY,
    condition: mapCondition(d.weather[0].id),
    high: d.temp.max,
    low: d.temp.min,
    precip: Math.round((d.pop ?? 0) * 100),
    wind: kmh(d.wind_speed),
    humidity: d.humidity,
    uv: Math.round(d.uvi ?? 0),
    sunrise: d.sunrise * 1000,
    sunset: d.sunset * 1000,
  }));

  // Hourly: real values where the API provides them (next 48h), synthesised from daily min/max otherwise.
  const hourly = oc.hourly as any[];
  const hourlyByDay: HourlyPoint[][] = daily.map((d, i) => {
    const mean = (d.high + d.low) / 2;
    const amp = (d.high - d.low) / 2;
    return Array.from({ length: 24 }, (_, h) => {
      const ts = midnight0 + i * DAY + h * HOUR;
      const real = hourly.find((x) => Math.abs(x.dt * 1000 - ts) < 30 * 60 * 1000);
      if (real) {
        return {
          ts,
          hour: h,
          temp: real.temp,
          feelsLike: real.feels_like,
          condition: mapCondition(real.weather[0].id, real.weather[0].icon),
          precip: Math.round((real.pop ?? 0) * 100),
          wind: kmh(real.wind_speed),
          humidity: real.humidity,
        };
      }
      const t = curve(mean, amp, h);
      return {
        ts,
        hour: h,
        temp: Math.round(t * 10) / 10,
        feelsLike: Math.round(t * 10) / 10,
        condition: d.condition === "sunny" && (h < 6 || h >= 20) ? "clear-night" : d.condition,
        precip: d.precip,
        wind: d.wind,
        humidity: d.humidity,
      };
    });
  });

  // The 30-day outlook isn't part of One Call; fill with the generator and overwrite the real days.
  const synthetic = generateWeather({ ...city, base: Math.round(oc.current.temp) }, nowMs);
  const monthly = synthetic.monthly.map((m, i) =>
    daily[i] ? { ts: daily[i].ts, high: daily[i].high, low: daily[i].low, mean: (daily[i].high + daily[i].low) / 2, condition: daily[i].condition } : m
  );

  const c = oc.current;
  const comp = aqRes?.list?.[0]?.components;
  const aqIdx: number = aqRes?.list?.[0]?.main?.aqi ?? 1;
  const air: AirQuality = {
    aqi: [0, 25, 75, 125, 175, 250][aqIdx] ?? 25,
    pm25: comp?.pm2_5 ?? 0,
    pm10: comp?.pm10 ?? 0,
    o3: comp?.o3 ?? 0,
    no2: comp?.no2 ?? 0,
    so2: comp?.so2 ?? 0,
    co: comp?.co ?? 0,
  };

  const partial = {
    city,
    source: "live" as const,
    tz,
    updatedAt: nowMs,
    current: {
      temp: c.temp,
      feelsLike: c.feels_like,
      condition: mapCondition(c.weather[0].id, c.weather[0].icon),
      high: daily[0].high,
      low: daily[0].low,
      humidity: c.humidity,
      wind: kmh(c.wind_speed),
      windGust: kmh(c.wind_gust ?? c.wind_speed * 1.4),
      windDeg: c.wind_deg ?? 0,
      uv: Math.round(c.uvi ?? 0),
      visibility: Math.round(((c.visibility ?? 10000) / 1000) * 10) / 10,
      pressure: c.pressure,
      dewPoint: c.dew_point,
      cloudCover: c.clouds,
      precip: hourly[0] ? Math.round((hourly[0].pop ?? 0) * 100) : daily[0].precip,
      sunrise: c.sunrise * 1000,
      sunset: c.sunset * 1000,
      moonPhase: moonPhaseAt(nowMs).phase,
    },
    hourlyByDay,
    daily,
    monthly,
    air,
  };
  return { ...partial, alerts: deriveAlerts(partial, { tempUnit: "C", windUnit: "kmh" }) };
}

/** One cheap call (free-tier compatible) used for city lists & map markers. */
export async function fetchOpenWeatherSummary(city: City, key: string): Promise<Summary> {
  const d = await getJson(`${BASE}/data/2.5/weather?lat=${city.lat}&lon=${city.lon}&units=metric&appid=${encodeURIComponent(key)}`);
  const condition = mapCondition(d.weather[0].id, d.weather[0].icon);
  return {
    temp: d.main.temp,
    condition,
    high: d.main.temp_max,
    low: d.main.temp_min,
    precip: PRECIP_BY_CONDITION[condition],
    wind: kmh(d.wind?.speed ?? 0),
    cloud: d.clouds?.all ?? 0,
    pressure: d.main.pressure,
    humidity: d.main.humidity,
  };
}

export async function geocode(query: string, key: string): Promise<City[]> {
  const rows = (await getJson(`${BASE}/geo/1.0/direct?q=${encodeURIComponent(query)}&limit=6&appid=${encodeURIComponent(key)}`)) as any[];
  return rows.map((r) => ({
    id: `${r.lat.toFixed(2)},${r.lon.toFixed(2)}`,
    name: r.name,
    country: [r.state, r.country].filter(Boolean).join(", "),
    lat: r.lat,
    lon: r.lon,
    base: estimateBase(r.lat),
  }));
}

export async function reverseGeocode(lat: number, lon: number, key: string): Promise<City | null> {
  const rows = (await getJson(`${BASE}/geo/1.0/reverse?lat=${lat}&lon=${lon}&limit=1&appid=${encodeURIComponent(key)}`)) as any[];
  const r = rows[0];
  if (!r) return null;
  return {
    id: `${lat.toFixed(2)},${lon.toFixed(2)}`,
    name: r.name,
    country: r.country,
    lat,
    lon,
    base: estimateBase(lat),
  };
}

export async function pingKey(key: string): Promise<void> {
  await getJson(`${BASE}/data/2.5/weather?q=London&appid=${encodeURIComponent(key)}`);
}
