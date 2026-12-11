import type { Condition, Settings } from "../types";

export const toTemp = (c: number, u: Settings["tempUnit"]) => Math.round(u === "C" ? c : (c * 9) / 5 + 32);

export const WIND_LABEL: Record<Settings["windUnit"], string> = { kmh: "km/h", mph: "mph", ms: "m/s" };
export const toWind = (kmh: number, u: Settings["windUnit"]) =>
  Math.round(u === "kmh" ? kmh : u === "mph" ? kmh * 0.621371 : kmh / 3.6);

export const toPressure = (hpa: number, u: Settings["pressureUnit"]) =>
  u === "hPa" ? String(Math.round(hpa)) : u === "inHg" ? (hpa * 0.02953).toFixed(2) : String(Math.round(hpa * 0.75006));

export const toDistance = (km: number, u: Settings["distanceUnit"]) =>
  u === "km" ? Math.round(km * 10) / 10 : Math.round(km * 0.621371 * 10) / 10;

const pad = (n: number) => String(n).padStart(2, "0");

export const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const DAY_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** A Date whose UTC fields represent the wall-clock time in the city. */
export const localDate = (ts: number, tz: number) => new Date(ts + tz * 1000);

export function fmtHour(ts: number, tz: number, f: Settings["timeFormat"]) {
  const h = localDate(ts, tz).getUTCHours();
  return f === "24h" ? `${pad(h)}:00` : `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;
}

export function fmtClock(ts: number, tz: number, f: Settings["timeFormat"]) {
  const d = localDate(ts, tz);
  const h = d.getUTCHours();
  const m = pad(d.getUTCMinutes());
  return f === "24h" ? `${pad(h)}:${m}` : `${h % 12 || 12}:${m} ${h < 12 ? "AM" : "PM"}`;
}

export const fmtDayShort = (ts: number, tz: number, i?: number) =>
  i === 0 ? "Today" : DAY_SHORT[localDate(ts, tz).getUTCDay()];

export const fmtDayLong = (ts: number, tz: number) => DAY_LONG[localDate(ts, tz).getUTCDay()];

export function fmtDate(ts: number, tz: number) {
  const d = localDate(ts, tz);
  return `${DAY_SHORT[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTH_SHORT[d.getUTCMonth()]}`;
}

export const CONDITION_LABEL: Record<Condition, string> = {
  sunny: "Sunny",
  "clear-night": "Clear",
  "partly-cloudy": "Partly Cloudy",
  cloudy: "Cloudy",
  fog: "Foggy",
  "light-rain": "Light Rain",
  rain: "Rain",
  storm: "Thunderstorm",
  snow: "Snow",
};

export function uvLabel(uv: number) {
  if (uv < 3) return "Low";
  if (uv < 6) return "Moderate";
  if (uv < 8) return "High";
  if (uv < 11) return "Very High";
  return "Extreme";
}

export function aqiInfo(aqi: number) {
  if (aqi <= 50) return { label: "Good", color: "#5fd39a", tip: "Air quality is satisfactory. Enjoy the outdoors." };
  if (aqi <= 100) return { label: "Moderate", color: "#e8d36a", tip: "Acceptable, though sensitive people should take care." };
  if (aqi <= 150) return { label: "Unhealthy for Sensitive", color: "#f0a04b", tip: "Sensitive groups should limit prolonged outdoor effort." };
  if (aqi <= 200) return { label: "Unhealthy", color: "#ef6b5b", tip: "Everyone may begin to feel health effects." };
  if (aqi <= 300) return { label: "Very Unhealthy", color: "#b36bd6", tip: "Avoid outdoor exertion." };
  return { label: "Hazardous", color: "#9b2f4a", tip: "Stay indoors and keep windows closed." };
}

const DIRS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
export const windDir = (deg: number) => DIRS[Math.round((((deg % 360) + 360) % 360) / 22.5) % 16];

export const isRainy = (c: Condition) => c === "light-rain" || c === "rain" || c === "storm";

export const hoursToText = (h: number) => `${Math.floor(h)}h ${pad(Math.round((h % 1) * 60))}m`;
