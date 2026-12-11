import type { Settings, WeatherAlert, WeatherBundle } from "../types";
import { CONDITION_LABEL, fmtDayLong, toTemp, toWind, WIND_LABEL, aqiInfo, isRainy } from "./format";

const HOUR = 3600000;
const DAY = 86400000;

/** Approximate sunrise / sunset for a latitude, given the local midnight timestamp. */
export function sunTimes(lat: number, midnightTs: number) {
  const d = new Date(midnightTs + 12 * HOUR);
  const doy = Math.floor((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 0)) / DAY);
  const decl = ((23.44 * Math.PI) / 180) * Math.sin((2 * Math.PI * (doy - 81)) / 365);
  const latR = (lat * Math.PI) / 180;
  const x = Math.max(-1, Math.min(1, -Math.tan(latR) * Math.tan(decl)));
  const ha = Math.acos(x);
  const length = (2 * ha * 12) / Math.PI;
  return {
    sunrise: midnightTs + (12 - length / 2) * HOUR,
    sunset: midnightTs + (12 + length / 2) * HOUR,
    length,
  };
}

const SYNODIC = 29.530588853 * DAY;
const NEW_MOON_REF = 947182440000; // 2000-01-06 18:14 UTC

export function moonPhaseAt(ts: number) {
  const phase = (((ts - NEW_MOON_REF) % SYNODIC) + SYNODIC) % SYNODIC / SYNODIC;
  const illumination = (1 - Math.cos(2 * Math.PI * phase)) / 2;
  const names = [
    "New Moon",
    "Waxing Crescent",
    "First Quarter",
    "Waxing Gibbous",
    "Full Moon",
    "Waning Gibbous",
    "Last Quarter",
    "Waning Crescent",
  ];
  const name = names[Math.round(phase * 8) % 8];
  return { phase, illumination, name };
}

export function deriveAlerts(b: Omit<WeatherBundle, "alerts">, s: Pick<Settings, "tempUnit" | "windUnit">): WeatherAlert[] {
  const out: WeatherAlert[] = [];
  const now = b.updatedAt;
  const t = (c: number) => `${toTemp(c, s.tempUnit)}°`;
  const today = b.daily[0];

  out.push({
    id: "daily",
    kind: "daily",
    severity: "info",
    title: `Today in ${b.city.name}`,
    desc: `${CONDITION_LABEL[today.condition]}, high ${t(today.high)} / low ${t(today.low)}.`,
    ts: now,
  });

  b.daily.slice(0, 3).forEach((d, i) => {
    const when = i === 0 ? "today" : i === 1 ? "tomorrow" : fmtDayLong(d.ts, b.tz);
    if (d.condition === "storm") {
      out.push({ id: `storm-${i}`, kind: "severe", severity: "danger", title: "Thunderstorm warning", desc: `Thunderstorms expected ${when}. Secure outdoor items and avoid open areas.`, ts: now });
    } else if (d.condition === "snow") {
      out.push({ id: `snow-${i}`, kind: "severe", severity: "warning", title: "Snow expected", desc: `Snowfall likely ${when}. Allow extra travel time.`, ts: now });
    } else if (isRainy(d.condition)) {
      out.push({ id: `rain-${i}`, kind: "rain", severity: "info", title: `Rain ${when}`, desc: `${d.precip}% chance of ${CONDITION_LABEL[d.condition].toLowerCase()}. Pack an umbrella.`, ts: now });
    }
  });

  if (today.uv >= 6) {
    out.push({ id: "uv", kind: "uv", severity: "warning", title: "High UV index", desc: `UV index reaches ${today.uv} today. Use SPF 30+ and seek shade at midday.`, ts: now });
  }
  if (today.high >= 35) {
    out.push({ id: "heat", kind: "severe", severity: "warning", title: "Extreme heat", desc: `Temperatures up to ${t(today.high)}. Stay hydrated.`, ts: now });
  }
  if (today.low <= -5) {
    out.push({ id: "cold", kind: "severe", severity: "warning", title: "Freezing temperatures", desc: `Lows near ${t(today.low)} tonight. Dress warmly.`, ts: now });
  }
  if (today.wind >= 40) {
    out.push({ id: "wind", kind: "severe", severity: "warning", title: "Strong winds", desc: `Winds up to ${toWind(today.wind, s.windUnit)} ${WIND_LABEL[s.windUnit]} expected.`, ts: now });
  }
  if (b.air.aqi > 100) {
    out.push({ id: "aqi", kind: "info", severity: "warning", title: "Poor air quality", desc: `AQI ${Math.round(b.air.aqi)} — ${aqiInfo(b.air.aqi).label}.`, ts: now });
  }
  return out;
}
