/**
 * Single entry point the UI talks to.
 *
 * - If `cfg.useLive` is on and an API key exists → OpenWeatherMap.
 * - Otherwise (or if the live request fails) → deterministic mock data.
 *
 * Replace / extend the functions below to connect a different provider.
 */
import type { ApiConfig, City, Summary, WeatherBundle } from "../types";
import { CITIES, distanceKm, estimateBase } from "../data/cities";
import { generateWeather, summaryOf } from "../lib/mockWeather";
import { fetchOpenWeather, fetchOpenWeatherSummary, geocode, pingKey, reverseGeocode } from "./openWeather";

const TTL = 10 * 60 * 1000;
const bundleCache = new Map<string, { t: number; v: WeatherBundle }>();
const summaryCache = new Map<string, { t: number; v: Summary }>();

export const isLive = (cfg: ApiConfig) => cfg.useLive && cfg.apiKey.trim().length > 0;
const mode = (cfg: ApiConfig) => (isLive(cfg) ? `live:${cfg.apiKey}` : "mock");

export async function getWeather(city: City, cfg: ApiConfig, force = false): Promise<{ bundle: WeatherBundle; warning?: string }> {
  const key = `${mode(cfg)}:${city.id}`;
  const hit = bundleCache.get(key);
  if (!force && hit && Date.now() - hit.t < TTL) return { bundle: hit.v };

  if (isLive(cfg)) {
    try {
      const v = await fetchOpenWeather(city, cfg.apiKey.trim());
      bundleCache.set(key, { t: Date.now(), v });
      return { bundle: v };
    } catch (e) {
      return { bundle: generateWeather(city), warning: `Live data unavailable: ${(e as Error).message}. Showing demo data.` };
    }
  }
  // small artificial latency so loading states are visible & realistic
  await new Promise((r) => setTimeout(r, 250));
  const v = generateWeather(city);
  bundleCache.set(key, { t: Date.now(), v });
  return { bundle: v };
}

export async function getSummary(city: City, cfg: ApiConfig): Promise<Summary> {
  const key = `${mode(cfg)}:${city.id}`;
  const hit = summaryCache.get(key);
  if (hit && Date.now() - hit.t < TTL) return hit.v;
  let v: Summary;
  if (isLive(cfg)) {
    try {
      v = await fetchOpenWeatherSummary(city, cfg.apiKey.trim());
    } catch {
      v = summaryOf(generateWeather(city));
    }
  } else {
    v = summaryOf(generateWeather(city));
  }
  summaryCache.set(key, { t: Date.now(), v });
  return v;
}

export async function searchCities(q: string, cfg: ApiConfig): Promise<City[]> {
  const term = q.trim().toLowerCase();
  if (!term) return [];
  if (isLive(cfg)) {
    try {
      const res = await geocode(q.trim(), cfg.apiKey.trim());
      if (res.length) return res;
    } catch {
      /* fall through to local list */
    }
  }
  return CITIES.filter((c) => `${c.name} ${c.country}`.toLowerCase().includes(term)).slice(0, 8);
}

export async function resolveLocation(lat: number, lon: number, cfg: ApiConfig): Promise<City> {
  if (isLive(cfg)) {
    try {
      const c = await reverseGeocode(lat, lon, cfg.apiKey.trim());
      if (c) return c;
    } catch {
      /* ignore */
    }
  }
  const nearest = CITIES.map((c) => ({ c, d: distanceKm(lat, lon, c.lat, c.lon) })).sort((a, b) => a.d - b.d)[0];
  if (nearest && nearest.d < 150) return nearest.c;
  return { id: `${lat.toFixed(2)},${lon.toFixed(2)}`, name: "My Location", country: "", lat, lon, base: estimateBase(lat) };
}

export async function testApiKey(key: string): Promise<{ ok: boolean; message: string }> {
  if (!key.trim()) return { ok: false, message: "Enter an API key first." };
  try {
    await pingKey(key.trim());
    return { ok: true, message: "Connection successful — your key is valid." };
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
}

export function clearWeatherCache() {
  bundleCache.clear();
  summaryCache.clear();
}
