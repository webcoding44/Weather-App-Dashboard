/**
 * Single entry point the UI talks to.
 *
 * - If `cfg.useLive` is on and an API key exists → RapidAPI current weather.
 * - Otherwise (or if the live request fails) → deterministic mock data.
 *
 * Replace / extend the functions below to connect a different provider.
 */
import type { ApiConfig, City, Summary, WeatherBundle } from "../types";
import { CITIES, createSyntheticCity, distanceKm, estimateBase } from "../data/cities";
import { generateWeather, summaryOf } from "../lib/mockWeather";
import { fetchRapidWeather, fetchRapidWeatherSummary, testRapidApiKey } from "./rapidWeather";

const TTL = 10 * 60 * 1000;
const GEOCODE_TTL = 24 * 60 * 60 * 1000;
const bundleCache = new Map<string, { t: number; v: WeatherBundle }>();
const summaryCache = new Map<string, { t: number; v: Summary }>();
const geocodeCache = new Map<string, { t: number; v: City[] }>();
let lastGeocodeAt = 0;

export const isLive = (cfg: ApiConfig) => cfg.useLive && cfg.apiKey.trim().length > 0;

export async function getWeather(city: City, cfg: ApiConfig, force = false): Promise<{ bundle: WeatherBundle; warning?: string }> {
  const live = isLive(cfg) && !city.synthetic;
  const key = `${live ? `live:${cfg.apiKey}` : "mock"}:${city.id}`;
  const hit = bundleCache.get(key);
  if (!force && hit && Date.now() - hit.t < TTL) return { bundle: hit.v };

  if (live) {
    try {
      const v = await fetchRapidWeather(city, cfg.apiKey.trim());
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
  const live = isLive(cfg) && !city.synthetic;
  const key = `${live ? `live:${cfg.apiKey}` : "mock"}:${city.id}`;
  const hit = summaryCache.get(key);
  if (hit && Date.now() - hit.t < TTL) return hit.v;
  let v: Summary;
  if (live) {
    try {
      v = await fetchRapidWeatherSummary(city, cfg.apiKey.trim());
    } catch {
      v = summaryOf(generateWeather(city));
    }
  } else {
    v = summaryOf(generateWeather(city));
  }
  summaryCache.set(key, { t: Date.now(), v });
  return v;
}

function abortError() {
  const error = new Error("Location search was cancelled.");
  error.name = "AbortError";
  return error;
}

async function geocodeCities(query: string, signal?: AbortSignal): Promise<City[]> {
  const key = query.trim().toLowerCase();
  const hit = geocodeCache.get(key);
  if (hit && Date.now() - hit.t < GEOCODE_TTL) return hit.v;

  const delay = Math.max(0, 1100 - (Date.now() - lastGeocodeAt));
  if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
  if (signal?.aborted) throw abortError();
  lastGeocodeAt = Date.now();

  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.searchParams.set("name", query);
  url.searchParams.set("count", "6");
  url.searchParams.set("language", "en");
  url.searchParams.set("format", "json");
  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    signal,
  });
  if (!response.ok) throw new Error(`Location search failed (${response.status}).`);

  const payload: unknown = await response.json();
  const rows = payload && typeof payload === "object" ? (payload as Record<string, unknown>).results : undefined;
  if (rows === undefined) {
    geocodeCache.set(key, { t: Date.now(), v: [] });
    return [];
  }
  if (!Array.isArray(rows)) throw new Error("Location search returned an invalid response.");
  const cities = rows.flatMap((item): City[] => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    const lat = Number(row.latitude);
    const lon = Number(row.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return [];
    const name = typeof row.name === "string" ? row.name.trim() : "";
    if (!name) return [];
    const country = typeof row.country === "string" ? row.country : "";
    return [{
      id: `${lat.toFixed(3)},${lon.toFixed(3)}`,
      name,
      country,
      countryCode: typeof row.country_code === "string" ? row.country_code.toUpperCase() : undefined,
      region: typeof row.admin1 === "string" ? row.admin1 : undefined,
      lat,
      lon,
      base: estimateBase(lat),
    }];
  });
  geocodeCache.set(key, { t: Date.now(), v: cities });
  return cities;
}

export async function searchCities(q: string, signal?: AbortSignal): Promise<City[]> {
  const term = q.trim().toLowerCase();
  if (!term) return [];
  const local = CITIES.filter((c) => `${c.name} ${c.country}`.toLowerCase().includes(term));
  if (term.length < 2) return local.slice(0, 8);
  const exact = local.find((c) => c.name.toLowerCase() === term || `${c.name}, ${c.country}`.toLowerCase() === term);
  if (exact) return [exact];
  const worldwide = await geocodeCities(q.trim(), signal);
  const unique = [...worldwide, ...local].filter((city, index, list) =>
    list.findIndex((other) => other.name.toLowerCase() === city.name.toLowerCase() && other.country.toLowerCase() === city.country.toLowerCase()) === index
  );
  return (unique.length ? unique : [createSyntheticCity(q)]).slice(0, 8);
}

export async function resolveLocation(lat: number, lon: number): Promise<City> {
  const nearest = CITIES.map((c) => ({ c, d: distanceKm(lat, lon, c.lat, c.lon) })).sort((a, b) => a.d - b.d)[0];
  if (nearest && nearest.d < 150) return nearest.c;
  return { id: `${lat.toFixed(2)},${lon.toFixed(2)}`, name: "My Location", country: "", lat, lon, base: estimateBase(lat) };
}

export async function testApiKey(key: string): Promise<{ ok: boolean; message: string }> {
  if (!key.trim()) return { ok: false, message: "Enter an API key first." };
  try {
    await testRapidApiKey(key);
    return { ok: true, message: "Connection successful — your RapidAPI key is valid." };
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
}

export function clearWeatherCache() {
  bundleCache.clear();
  summaryCache.clear();
}
