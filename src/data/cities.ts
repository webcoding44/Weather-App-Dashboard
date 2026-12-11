import type { City } from "../types";

const px = (id: number) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&dpr=1&fit=crop&h=240&w=240`;

export const DEFAULT_CITY_ID = "beverly-hills";

export const CITIES: City[] = [
  { id: "beverly-hills", name: "Beverly Hills", country: "USA", lat: 34.0736, lon: -118.4004, base: 22, wet: 0.08 },
  { id: "new-york", name: "New York", country: "USA", lat: 40.7128, lon: -74.006, base: 18, wet: 0.35, image: px(15031292) },
  { id: "london", name: "London", country: "UK", lat: 51.5074, lon: -0.1278, base: 16, wet: 0.5, image: px(16129257) },
  { id: "tokyo", name: "Tokyo", country: "Japan", lat: 35.6762, lon: 139.6503, base: 22, wet: 0.35, image: px(7161190) },
  { id: "paris", name: "Paris", country: "France", lat: 48.8566, lon: 2.3522, base: 20, wet: 0.35, image: px(34943312) },
  { id: "sydney", name: "Sydney", country: "Australia", lat: -33.8688, lon: 151.2093, base: 24, wet: 0.3, image: px(29468766) },
  { id: "dubai", name: "Dubai", country: "UAE", lat: 25.2048, lon: 55.2708, base: 28, wet: 0.03, image: px(12909940) },
  { id: "los-angeles", name: "Los Angeles", country: "USA", lat: 34.0522, lon: -118.2437, base: 23, wet: 0.08 },
  { id: "san-francisco", name: "San Francisco", country: "USA", lat: 37.7749, lon: -122.4194, base: 17, wet: 0.2 },
  { id: "chicago", name: "Chicago", country: "USA", lat: 41.8781, lon: -87.6298, base: 14, wet: 0.35 },
  { id: "toronto", name: "Toronto", country: "Canada", lat: 43.6532, lon: -79.3832, base: 12, wet: 0.35 },
  { id: "vancouver", name: "Vancouver", country: "Canada", lat: 49.2827, lon: -123.1207, base: 12, wet: 0.55 },
  { id: "mexico-city", name: "Mexico City", country: "Mexico", lat: 19.4326, lon: -99.1332, base: 21, wet: 0.35 },
  { id: "rio", name: "Rio de Janeiro", country: "Brazil", lat: -22.9068, lon: -43.1729, base: 27, wet: 0.35 },
  { id: "buenos-aires", name: "Buenos Aires", country: "Argentina", lat: -34.6037, lon: -58.3816, base: 20, wet: 0.3 },
  { id: "reykjavik", name: "Reykjavik", country: "Iceland", lat: 64.1466, lon: -21.9426, base: 4, wet: 0.6 },
  { id: "oslo", name: "Oslo", country: "Norway", lat: 59.9139, lon: 10.7522, base: 7, wet: 0.4 },
  { id: "moscow", name: "Moscow", country: "Russia", lat: 55.7558, lon: 37.6173, base: 8, wet: 0.35 },
  { id: "berlin", name: "Berlin", country: "Germany", lat: 52.52, lon: 13.405, base: 14, wet: 0.35 },
  { id: "madrid", name: "Madrid", country: "Spain", lat: 40.4168, lon: -3.7038, base: 22, wet: 0.12 },
  { id: "rome", name: "Rome", country: "Italy", lat: 41.9028, lon: 12.4964, base: 21, wet: 0.2 },
  { id: "zurich", name: "Zurich", country: "Switzerland", lat: 47.3769, lon: 8.5417, base: 13, wet: 0.4 },
  { id: "istanbul", name: "Istanbul", country: "Türkiye", lat: 41.0082, lon: 28.9784, base: 19, wet: 0.3 },
  { id: "tehran", name: "Tehran", country: "Iran", lat: 35.6892, lon: 51.389, base: 24, wet: 0.08 },
  { id: "cairo", name: "Cairo", country: "Egypt", lat: 30.0444, lon: 31.2357, base: 29, wet: 0.02 },
  { id: "cape-town", name: "Cape Town", country: "South Africa", lat: -33.9249, lon: 18.4241, base: 20, wet: 0.25 },
  { id: "mumbai", name: "Mumbai", country: "India", lat: 19.076, lon: 72.8777, base: 31, wet: 0.35 },
  { id: "singapore", name: "Singapore", country: "Singapore", lat: 1.3521, lon: 103.8198, base: 30, wet: 0.6 },
  { id: "bangkok", name: "Bangkok", country: "Thailand", lat: 13.7563, lon: 100.5018, base: 32, wet: 0.45 },
  { id: "beijing", name: "Beijing", country: "China", lat: 39.9042, lon: 116.4074, base: 16, wet: 0.15 },
  { id: "seoul", name: "Seoul", country: "South Korea", lat: 37.5665, lon: 126.978, base: 15, wet: 0.3 },
  { id: "auckland", name: "Auckland", country: "New Zealand", lat: -36.8485, lon: 174.7633, base: 17, wet: 0.45 },
];

export const POPULAR_IDS = ["new-york", "london", "tokyo", "paris", "sydney", "dubai"];

export const getCityById = (id: string) => CITIES.find((c) => c.id === id);
export const POPULAR = POPULAR_IDS.map((id) => getCityById(id)!);
export const DEFAULT_CITY = getCityById(DEFAULT_CITY_ID)!;

export const estimateBase = (lat: number) => Math.round(30 - Math.abs(lat) * 0.45);

export function createSyntheticCity(query: string): City {
  const name = query.trim().slice(0, 80) || "Unknown location";
  const normalized = name.toLowerCase();
  let hash = 2166136261;
  for (let i = 0; i < normalized.length; i++) {
    hash = Math.imul(hash ^ normalized.charCodeAt(i), 16777619);
  }
  hash >>>= 0;
  const lat = ((hash % 120000) / 1000) - 60;
  const lon = (((Math.imul(hash, 31) >>> 0) % 340000) / 1000) - 170;

  return {
    id: `sim-${hash.toString(36)}`,
    name,
    country: "Simulated",
    lat,
    lon,
    base: estimateBase(lat),
    synthetic: true,
  };
}

export function distanceKm(aLat: number, aLon: number, bLat: number, bLon: number) {
  const R = 6371;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLon = ((bLon - aLon) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}
