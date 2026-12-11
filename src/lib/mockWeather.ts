import type {
  AirQuality,
  City,
  Condition,
  DailyPoint,
  HourlyPoint,
  MonthlyPoint,
  Summary,
  WeatherBundle,
} from "../types";
import { estimateBase } from "../data/cities";
import { deriveAlerts, moonPhaseAt, sunTimes } from "./astro";

const HOUR = 3600000;
const DAY = 86400000;

/* ---------- deterministic PRNG ---------- */
function seedFn(str: string) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}
function rng(seed: string) {
  let a = seedFn(seed);
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const PRECIP_BY_CONDITION: Record<Condition, number> = {
  sunny: 3,
  "clear-night": 3,
  "partly-cloudy": 10,
  cloudy: 25,
  fog: 15,
  "light-rain": 60,
  rain: 85,
  storm: 90,
  snow: 75,
};
const CLOUD: Record<Condition, number> = { sunny: 6, "clear-night": 6, "partly-cloudy": 42, cloudy: 85, fog: 70, "light-rain": 90, rain: 95, storm: 96, snow: 92 };
const HUM: Record<Condition, number> = { sunny: 42, "clear-night": 50, "partly-cloudy": 54, cloudy: 66, fog: 90, "light-rain": 78, rain: 86, storm: 84, snow: 80 };
const WIND: Record<Condition, number> = { sunny: 8, "clear-night": 7, "partly-cloudy": 11, cloudy: 13, fog: 5, "light-rain": 14, rain: 20, storm: 34, snow: 15 };
const UV: Record<Condition, number> = { sunny: 8, "clear-night": 0, "partly-cloudy": 6, cloudy: 3, fog: 2, "light-rain": 2, rain: 1, storm: 1, snow: 3 };

interface Plan {
  ts: number;
  c: Condition;
  hi: number;
  lo: number;
  precip: number;
  hum: number;
  wind: number;
  uv: number;
}

/** Fixed preset so the default city matches the design reference exactly. */
const PRESETS: Record<string, { days: { c: Condition; hi: number; lo: number }[]; feels: number; hum: number; wind: number; uv: number; vis: number; pressure: number }> = {
  "beverly-hills": {
    days: [
      { c: "sunny", hi: 26, lo: 16 },
      { c: "partly-cloudy", hi: 24, lo: 14 },
      { c: "cloudy", hi: 22, lo: 13 },
      { c: "light-rain", hi: 20, lo: 12 },
      { c: "sunny", hi: 23, lo: 14 },
      { c: "partly-cloudy", hi: 25, lo: 15 },
      { c: "sunny", hi: 27, lo: 17 },
    ],
    feels: 23,
    hum: 68,
    wind: 12,
    uv: 6,
    vis: 10,
    pressure: 1013,
  },
};

function pickCondition(r: number, wet: number, mean: number): Condition {
  const cold = mean < 1;
  const w: [Condition, number][] = [
    ["sunny", 0.38 * (1.25 - wet)],
    ["partly-cloudy", 0.24],
    ["cloudy", 0.16],
    [cold ? "snow" : "light-rain", wet * 0.24],
    [cold ? "snow" : "rain", wet * 0.1],
    ["storm", wet * 0.035],
    ["fog", 0.03],
  ];
  const total = w.reduce((s, [, x]) => s + x, 0);
  let acc = 0;
  for (const [c, x] of w) {
    acc += x / total;
    if (r <= acc) return c;
  }
  return "sunny";
}

export const curve = (mean: number, amp: number, h: number) => mean + amp * Math.cos((2 * Math.PI * (h - 14.5)) / 24);
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

export function generateWeather(city: City, nowMs = Date.now()): WeatherBundle {
  const tz = -new Date(nowMs).getTimezoneOffset() * 60;
  const midnight0 = Math.floor((nowMs + tz * 1000) / DAY) * DAY - tz * 1000;
  const base = city.base ?? estimateBase(city.lat);
  const wet = city.wet ?? 0.3;
  const preset = PRESETS[city.id];
  const nowHour = (nowMs - midnight0) / HOUR;

  /* ---- 30-day plan ---- */
  const plans: Plan[] = [];
  for (let i = 0; i < 30; i++) {
    const ts = midnight0 + i * DAY;
    const r = rng(`${city.id}:${ts}`);
    let c: Condition;
    let hi: number;
    let lo: number;
    if (preset && i < 7) {
      ({ c, hi, lo } = preset.days[i]);
    } else {
      let mean = base - 1 + (i === 0 ? 0 : (r() - 0.5) * 6 + Math.sin(i / 3.5) * 2);
      c = pickCondition(r(), wet, mean);
      if (c === "rain" || c === "light-rain" || c === "storm") mean -= 2;
      if (c === "sunny") mean += 1;
      const spread = 9 + r() * 3 + (1 - wet) * 3;
      hi = Math.round(mean + spread * 0.55);
      lo = Math.round(mean - spread * 0.45);
      if (i === 0) {
        hi = Math.round(base + 4);
        lo = Math.round(base - 6);
      }
    }
    const precip = clamp(PRECIP_BY_CONDITION[c] + Math.round((r() - 0.5) * 12), 0, 100);
    const hum = clamp(HUM[c] + Math.round((r() - 0.5) * 14), 20, 98);
    const wind = Math.round(WIND[c] + r() * 8);
    const uv = clamp(Math.round(UV[c] * (0.75 + r() * 0.5) - Math.abs(city.lat) / 45), 0, 12);
    plans.push({ ts, c, hi, lo, precip, hum, wind, uv });
  }
  if (preset) {
    plans[0].hum = preset.hum;
    plans[0].wind = preset.wind;
    plans[0].uv = preset.uv;
  }

  /* ---- hourly ---- */
  const curNow = base;
  const hourlyByDay: HourlyPoint[][] = [];
  for (let i = 0; i < 7; i++) {
    const p = plans[i];
    const mean = (p.hi + p.lo) / 2;
    const amp = (p.hi - p.lo) / 2;
    const r = rng(`${city.id}:h:${p.ts}`);
    const shift = i === 0 ? curNow - curve(mean, amp, nowHour) : 0;
    const arr: HourlyPoint[] = [];
    for (let h = 0; h < 24; h++) {
      let t = curve(mean, amp, h);
      if (i === 0) t += shift * Math.exp(-Math.pow((h - nowHour) / 5, 2));
      const night = h < 6 || h >= 20;
      const hp = clamp(Math.round(p.precip * (0.4 + r() * 1.2)), 0, 100);
      let cond: Condition = p.c;
      if (night && (cond === "sunny")) cond = "clear-night";
      if ((p.c === "rain" || p.c === "light-rain") && hp < 25) cond = "cloudy";
      const hum = clamp(Math.round(p.hum + (h >= 12 && h <= 17 ? -8 : 4) + (r() - 0.5) * 4), 15, 100);
      const wind = Math.round(p.wind * (0.7 + r() * 0.6));
      arr.push({
        ts: p.ts + h * HOUR,
        hour: h,
        temp: Math.round(t * 10) / 10,
        feelsLike: Math.round((t + (hum - 50) / 25 - wind / 20) * 10) / 10,
        condition: cond,
        precip: hp,
        wind,
        humidity: hum,
      });
    }
    hourlyByDay.push(arr);
  }

  /* ---- daily & monthly ---- */
  const daily: DailyPoint[] = plans.slice(0, 7).map((p) => {
    const s = sunTimes(city.lat, p.ts);
    return { ts: p.ts, condition: p.c, high: p.hi, low: p.lo, precip: p.precip, wind: p.wind, humidity: p.hum, uv: p.uv, sunrise: s.sunrise, sunset: s.sunset };
  });
  const monthly: MonthlyPoint[] = plans.map((p) => ({ ts: p.ts, high: p.hi, low: p.lo, mean: (p.hi + p.lo) / 2, condition: p.c }));

  /* ---- current ---- */
  const p0 = plans[0];
  const r0 = rng(`${city.id}:cur:${p0.ts}`);
  const temp = base;
  const hum = p0.hum;
  const current = {
    temp,
    feelsLike: preset ? preset.feels : Math.round(temp + (hum - 50) / 25 - p0.wind / 25 + 1),
    condition: p0.c,
    high: p0.hi,
    low: p0.lo,
    humidity: hum,
    wind: p0.wind,
    windGust: Math.round(p0.wind * 1.6),
    windDeg: Math.floor(r0() * 360),
    uv: p0.uv,
    visibility: preset ? preset.vis : p0.c === "fog" ? 2 : p0.c === "rain" || p0.c === "storm" ? 6 : p0.c === "snow" ? 4 : 10,
    pressure: preset ? preset.pressure : Math.round(1013 + (r0() - 0.5) * 18 - (p0.c === "storm" ? 12 : p0.c === "rain" ? 6 : 0)),
    dewPoint: Math.round((temp - (100 - hum) / 5) * 10) / 10,
    cloudCover: CLOUD[p0.c],
    precip: p0.precip,
    sunrise: daily[0].sunrise,
    sunset: daily[0].sunset,
    moonPhase: moonPhaseAt(nowMs).phase,
  };

  const ra = rng(`${city.id}:aq:${p0.ts}`);
  const aqi = Math.round(18 + ra() * 60 + (1 - wet) * 12 + (city.lon > 60 && city.lat < 40 && city.lat > 10 ? 40 : 0));
  const air: AirQuality = {
    aqi,
    pm25: Math.round(aqi * 0.28 * 10) / 10,
    pm10: Math.round(aqi * 0.5 * 10) / 10,
    o3: Math.round(30 + ra() * 50),
    no2: Math.round(8 + ra() * 30),
    so2: Math.round(2 + ra() * 10),
    co: Math.round(200 + ra() * 400),
  };

  const partial = { city, source: "mock" as const, tz, updatedAt: nowMs, current, hourlyByDay, daily, monthly, air };
  return { ...partial, alerts: deriveAlerts(partial, { tempUnit: "C", windUnit: "kmh" }) };
}

export function summaryOf(b: WeatherBundle): Summary {
  return {
    temp: b.current.temp,
    condition: b.current.condition,
    high: b.daily[0].high,
    low: b.daily[0].low,
    precip: b.current.precip,
    wind: b.current.wind,
    cloud: b.current.cloudCover,
    pressure: b.current.pressure,
    humidity: b.current.humidity,
  };
}
