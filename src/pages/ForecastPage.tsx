import { useLayoutEffect, useMemo, useRef } from "react";
import gsap from "gsap";
import { AlertTriangle, CalendarDays, Clock, Cloud, Droplets, Info, Moon, Navigation, Sun, Sunrise, Sunset, Wind as WindIcon } from "lucide-react";
import { useApp } from "../context/AppContext";
import { usePageAnim } from "../hooks/useAnim";
import { Panel } from "../components/ui";
import WeatherIcon from "../components/WeatherIcon";
import { moonPhaseAt, sunTimes } from "../lib/astro";
import {
  CONDITION_LABEL,
  WIND_LABEL,
  aqiInfo,
  fmtClock,
  fmtDate,
  fmtDayLong,
  fmtDayShort,
  fmtHour,
  hoursToText,
  localDate,
  toTemp,
  toWind,
  uvLabel,
  windDir,
} from "../lib/format";
import { cn } from "../utils/cn";

/* ---------- Hourly strip ---------- */
function HourlyStrip() {
  const { bundle, settings, dayIndex } = useApp();
  const u = settings.tempUnit;
  const hours = useMemo(() => {
    const all = bundle.hourlyByDay.flat();
    if (dayIndex === 0) {
      const start = all.findIndex((h) => h.ts + 3600000 > bundle.updatedAt);
      return all.slice(Math.max(0, start), Math.max(0, start) + 24);
    }
    return bundle.hourlyByDay[dayIndex];
  }, [bundle, dayIndex]);
  const temps = hours.map((h) => h.temp);
  const min = Math.min(...temps);
  const max = Math.max(...temps);

  return (
    <Panel
      data-anim
      title={dayIndex === 0 ? "Next 24 Hours" : `Hourly · ${fmtDayLong(bundle.daily[dayIndex].ts, bundle.tz)}`}
      icon={Clock}
    >
      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {hours.map((h, i) => {
          const hgt = 18 + ((h.temp - min) / Math.max(1, max - min)) * 52;
          return (
            <div key={h.ts} className={cn("flex min-w-[72px] flex-col items-center gap-2 rounded-2xl border px-3 py-3", i === 0 && dayIndex === 0 ? "border-accent/60 bg-accent/[0.07]" : "border-white/[0.06] bg-white/[0.02]")}>
              <span className="text-[11px] text-white/55">{i === 0 && dayIndex === 0 ? "Now" : fmtHour(h.ts, bundle.tz, settings.timeFormat)}</span>
              <WeatherIcon condition={h.condition} size={22} />
              <div className="flex h-[72px] items-end">
                <div className="w-1.5 rounded-full bg-gradient-to-t from-accent/20 to-accent" style={{ height: hgt }} />
              </div>
              <span className="text-[14px] font-medium">{toTemp(h.temp, u)}°</span>
              <span className="flex items-center gap-0.5 text-[10px] text-sky-300/80">
                <Droplets size={9} />
                {h.precip}%
              </span>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

/* ---------- 7-day list ---------- */
function WeekList() {
  const { bundle, settings, dayIndex, setDayIndex } = useApp();
  const u = settings.tempUnit;
  const lo = Math.min(...bundle.daily.map((d) => d.low));
  const hi = Math.max(...bundle.daily.map((d) => d.high));
  return (
    <Panel data-anim title="7-Day Forecast" icon={CalendarDays} className="h-full">
      <div className="flex flex-col gap-1">
        {bundle.daily.map((d, i) => {
          const left = ((d.low - lo) / (hi - lo)) * 100;
          const width = ((d.high - d.low) / (hi - lo)) * 100;
          return (
            <button
              key={d.ts}
              onClick={() => setDayIndex(i)}
              className={cn("grid grid-cols-[64px_30px_1fr] items-center gap-3 rounded-xl border px-3 py-3 text-left transition-colors sm:grid-cols-[72px_30px_92px_1fr_70px_70px]", i === dayIndex ? "border-accent/50 bg-accent/[0.06]" : "border-transparent hover:bg-white/[0.04]")}
            >
              <div>
                <div className="text-[13px] font-medium">{fmtDayShort(d.ts, bundle.tz, i)}</div>
                <div className="text-[10px] text-white/40">{fmtDate(d.ts, bundle.tz).split(", ")[1]}</div>
              </div>
              <WeatherIcon condition={d.condition} size={22} />
              <div className="hidden text-[12px] text-white/60 sm:block">{CONDITION_LABEL[d.condition]}</div>
              <div className="flex items-center gap-2.5">
                <span className="w-7 text-right text-[12px] text-white/50">{toTemp(d.low, u)}°</span>
                <div className="relative h-1.5 flex-1 rounded-full bg-white/8">
                  <div className="absolute h-full rounded-full bg-gradient-to-r from-sky-300/80 to-accent" style={{ left: `${left}%`, width: `${Math.max(width, 6)}%` }} />
                </div>
                <span className="w-7 text-[12px] font-medium">{toTemp(d.high, u)}°</span>
              </div>
              <div className="hidden items-center gap-1 text-[11px] text-sky-300/80 sm:flex">
                <Droplets size={11} />
                {d.precip}%
              </div>
              <div className="hidden items-center gap-1 text-[11px] text-white/50 sm:flex">
                <WindIcon size={11} />
                {toWind(d.wind, settings.windUnit)}
              </div>
            </button>
          );
        })}
      </div>
    </Panel>
  );
}

/* ---------- Precipitation bars ---------- */
function PrecipCard() {
  const { bundle, dayIndex } = useApp();
  const ref = useRef<HTMLDivElement>(null);
  const hours = bundle.hourlyByDay[dayIndex];
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from("[data-bar]", { scaleY: 0, transformOrigin: "bottom", duration: 0.7, stagger: 0.025, ease: "power3.out" });
    }, ref);
    return () => ctx.revert();
  }, [dayIndex, bundle.city.id]);
  const total = hours.reduce((s, h) => s + h.precip, 0) / 24;
  return (
    <Panel data-anim title="Precipitation Chance" icon={Droplets} right={<span className="text-[11px] text-white/45">avg {Math.round(total)}%</span>}>
      <div ref={ref} className="flex h-[150px] items-end gap-[3px]">
        {hours.map((h) => (
          <div key={h.ts} className="group relative flex h-full flex-1 items-end">
            <div data-bar className="w-full rounded-t-sm bg-gradient-to-t from-sky-500/30 to-sky-300/80 transition-opacity group-hover:opacity-100" style={{ height: `${Math.max(3, h.precip)}%`, opacity: 0.75 }} />
            <div className="pointer-events-none absolute -top-7 left-1/2 hidden -translate-x-1/2 rounded-md bg-black/80 px-2 py-0.5 text-[10px] whitespace-nowrap group-hover:block">
              {fmtHour(h.ts, bundle.tz, "12h")} · {h.precip}%
            </div>
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[10px] text-white/40">
        <span>12 AM</span>
        <span>6 AM</span>
        <span>12 PM</span>
        <span>6 PM</span>
        <span>11 PM</span>
      </div>
    </Panel>
  );
}

/* ---------- Sun & Moon ---------- */
function SunMoonCard() {
  const { bundle, settings } = useApp();
  const c = bundle.current;
  const now = bundle.updatedAt;
  const progress = Math.max(0, Math.min(1, (now - c.sunrise) / (c.sunset - c.sunrise)));
  const isDay = now >= c.sunrise && now <= c.sunset;
  const moon = moonPhaseAt(now);
  const R = 90;
  const angle = Math.PI * (1 - progress);
  const sx = 110 + R * Math.cos(angle);
  const sy = 110 - R * Math.sin(angle);
  const length = (c.sunset - c.sunrise) / 3600000;
  const sunRef = useRef<SVGGElement>(null);
  useLayoutEffect(() => {
    const tw = gsap.fromTo(sunRef.current, { opacity: 0 }, { opacity: 1, duration: 1.2, delay: 0.4 });
    return () => {
      tw.kill();
    };
  }, []);
  void sunTimes;
  return (
    <Panel data-anim title="Sun & Moon" icon={Sun}>
      <svg viewBox="0 0 220 125" className="mx-auto w-full max-w-[300px]">
        <path d={`M20 110 A90 90 0 0 1 200 110`} fill="none" stroke="rgba(255,255,255,0.15)" strokeDasharray="3 5" />
        <path d={`M20 110 A90 90 0 0 1 ${sx} ${sy}`} fill="none" strokeWidth="2" style={{ stroke: "var(--accent)" }} />
        <line x1="10" x2="210" y1="110" y2="110" stroke="rgba(255,255,255,0.15)" />
        <g ref={sunRef}>
          {isDay ? (
            <>
              <circle cx={sx} cy={sy} r="10" style={{ fill: "var(--accent)" }} opacity="0.25" />
              <circle cx={sx} cy={sy} r="5" style={{ fill: "var(--accent)" }} />
            </>
          ) : (
            <circle cx={progress >= 1 ? 200 : 20} cy="110" r="4" fill="rgba(255,255,255,0.4)" />
          )}
        </g>
      </svg>
      <div className="mt-1 grid grid-cols-3 text-center text-[12px]">
        <div>
          <Sunrise size={15} className="mx-auto mb-1 text-accent" />
          <div className="font-medium">{fmtClock(c.sunrise, bundle.tz, settings.timeFormat)}</div>
          <div className="text-[10px] text-white/40">Sunrise</div>
        </div>
        <div>
          <Clock size={15} className="mx-auto mb-1 text-white/50" />
          <div className="font-medium">{hoursToText(length)}</div>
          <div className="text-[10px] text-white/40">Daylight</div>
        </div>
        <div>
          <Sunset size={15} className="mx-auto mb-1 text-accent" />
          <div className="font-medium">{fmtClock(c.sunset, bundle.tz, settings.timeFormat)}</div>
          <div className="text-[10px] text-white/40">Sunset</div>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
        <div className="relative h-9 w-9 overflow-hidden rounded-full bg-white/10">
          <div className="absolute inset-0 rounded-full bg-indigo-100/90" style={{ clipPath: moon.phase < 0.5 ? `inset(0 0 0 ${100 - moon.illumination * 100}%)` : `inset(0 ${100 - moon.illumination * 100}% 0 0)` }} />
        </div>
        <div>
          <div className="flex items-center gap-1.5 text-[13px]"><Moon size={12} className="text-indigo-200" />{moon.name}</div>
          <div className="text-[11px] text-white/45">{Math.round(moon.illumination * 100)}% illuminated</div>
        </div>
      </div>
    </Panel>
  );
}

/* ---------- Air quality ---------- */
function AirCard() {
  const { bundle } = useApp();
  const a = bundle.air;
  const info = aqiInfo(a.aqi);
  const pct = Math.min(1, a.aqi / 300);
  const needle = useRef<SVGGElement>(null);
  useLayoutEffect(() => {
    const tw = gsap.fromTo(needle.current, { rotate: -90, transformOrigin: "100px 100px" }, { rotate: -90 + pct * 180, duration: 1.4, ease: "elastic.out(1,0.7)", transformOrigin: "100px 100px" });
    return () => {
      tw.kill();
    };
  }, [pct]);
  const pollutants = [
    { k: "PM2.5", v: a.pm25, u: "µg/m³" },
    { k: "PM10", v: a.pm10, u: "µg/m³" },
    { k: "O₃", v: a.o3, u: "µg/m³" },
    { k: "NO₂", v: a.no2, u: "µg/m³" },
    { k: "SO₂", v: a.so2, u: "µg/m³" },
    { k: "CO", v: a.co, u: "µg/m³" },
  ];
  return (
    <Panel data-anim title="Air Quality" icon={Cloud}>
      <svg viewBox="0 0 200 115" className="mx-auto w-full max-w-[240px]">
        <defs>
          <linearGradient id="aqg" x1="0" x2="1">
            <stop offset="0" stopColor="#5fd39a" />
            <stop offset="0.35" stopColor="#e8d36a" />
            <stop offset="0.65" stopColor="#ef8b5b" />
            <stop offset="1" stopColor="#b36bd6" />
          </linearGradient>
        </defs>
        <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="url(#aqg)" strokeWidth="10" strokeLinecap="round" opacity="0.9" />
        <g ref={needle}>
          <line x1="100" y1="100" x2="100" y2="34" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
        </g>
        <circle cx="100" cy="100" r="6" fill="#0b101a" stroke="#fff" strokeWidth="2" />
      </svg>
      <div className="-mt-2 text-center">
        <div className="font-serif text-3xl" style={{ color: info.color }}>{Math.round(a.aqi)}</div>
        <div className="text-[13px] font-medium">{info.label}</div>
        <p className="mx-auto mt-1 max-w-[240px] text-[11px] leading-snug text-white/50">{info.tip}</p>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2">
        {pollutants.map((p) => (
          <div key={p.k} className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-2 py-2 text-center">
            <div className="text-[10px] text-white/45">{p.k}</div>
            <div className="text-[13px] font-medium">{Math.round(p.v * 10) / 10}</div>
          </div>
        ))}
      </div>
    </Panel>
  );
}

/* ---------- Wind compass ---------- */
function WindCard() {
  const { bundle, settings } = useApp();
  const c = bundle.current;
  const needle = useRef<SVGGElement>(null);
  useLayoutEffect(() => {
    const tw = gsap.fromTo(needle.current, { rotate: c.windDeg - 140, transformOrigin: "60px 60px" }, { rotate: c.windDeg, duration: 1.6, ease: "elastic.out(1,0.6)", transformOrigin: "60px 60px" });
    return () => {
      tw.kill();
    };
  }, [c.windDeg]);
  return (
    <Panel data-anim title="Wind" icon={WindIcon}>
      <div className="flex items-center gap-6">
        <svg viewBox="0 0 120 120" className="w-[130px] shrink-0">
          <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(255,255,255,0.12)" />
          <circle cx="60" cy="60" r="38" fill="none" stroke="rgba(255,255,255,0.06)" strokeDasharray="2 4" />
          {["N", "E", "S", "W"].map((l, i) => {
            const a = (i * Math.PI) / 2 - Math.PI / 2;
            return (
              <text key={l} x={60 + 63 * Math.cos(a) * 0.9} y={60 + 63 * Math.sin(a) * 0.9 + 3} textAnchor="middle" fontSize="8" fill={l === "N" ? "var(--accent)" : "rgba(255,255,255,0.5)"}>
                {l}
              </text>
            );
          })}
          <g ref={needle}>
            <path d="M60 18 L66 60 L60 54 L54 60 Z" style={{ fill: "var(--accent)" }} />
            <path d="M60 102 L66 60 L60 66 L54 60 Z" fill="rgba(255,255,255,0.25)" />
          </g>
          <circle cx="60" cy="60" r="3" fill="#0b101a" stroke="#fff" />
        </svg>
        <div className="flex-1 space-y-3">
          <div>
            <div className="font-serif text-3xl">
              {toWind(c.wind, settings.windUnit)}
              <span className="ml-1.5 font-sans text-xs text-white/50">{WIND_LABEL[settings.windUnit]}</span>
            </div>
            <div className="flex items-center gap-1.5 text-[12px] text-white/55"><Navigation size={11} style={{ transform: `rotate(${c.windDeg + 180}deg)` }} />From {windDir(c.windDeg)} ({Math.round(c.windDeg)}°)</div>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[12px]">
            <div className="rounded-lg bg-white/[0.04] px-3 py-2"><div className="text-[10px] text-white/45">Gusts</div>{toWind(c.windGust, settings.windUnit)} {WIND_LABEL[settings.windUnit]}</div>
            <div className="rounded-lg bg-white/[0.04] px-3 py-2"><div className="text-[10px] text-white/45">Cloud cover</div>{c.cloudCover}%</div>
          </div>
        </div>
      </div>
    </Panel>
  );
}

/* ---------- Alerts ---------- */
function AlertsCard() {
  const { alerts } = useApp();
  return (
    <Panel data-anim title="Alerts & Advisories" icon={AlertTriangle}>
      <div className="flex flex-col gap-2">
        {alerts.length === 0 && <div className="py-4 text-center text-sm text-white/45">No active alerts.</div>}
        {alerts.map((a) => (
          <div key={a.id} className="flex gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
            <div className={cn("mt-0.5", a.severity === "danger" ? "text-rose-300" : a.severity === "warning" ? "text-amber-300" : "text-sky-300")}>
              {a.severity === "info" ? <Info size={16} /> : <AlertTriangle size={16} />}
            </div>
            <div>
              <div className="text-[13px] font-medium">{a.title}</div>
              <div className="text-[12px] text-white/55">{a.desc}</div>
            </div>
          </div>
        ))}
      </div>
    </Panel>
  );
}

/* ---------- Day summary ---------- */
function DaySummary() {
  const { bundle, dayIndex, settings } = useApp();
  const d = bundle.daily[dayIndex];
  const u = settings.tempUnit;
  const items = [
    { l: "High / Low", v: `${toTemp(d.high, u)}° / ${toTemp(d.low, u)}°` },
    { l: "Rain chance", v: `${d.precip}%` },
    { l: "Humidity", v: `${d.humidity}%` },
    { l: "UV index", v: `${d.uv} · ${uvLabel(d.uv)}` },
  ];
  return (
    <div data-anim className="glass flex flex-wrap items-center gap-x-8 gap-y-4 rounded-2xl px-6 py-5">
      <div className="flex items-center gap-4">
        <WeatherIcon condition={d.condition} size={42} strokeWidth={1.2} />
        <div>
          <div className="font-serif text-2xl">{fmtDayLong(d.ts, bundle.tz)}</div>
          <div className="text-[13px] text-white/60">{CONDITION_LABEL[d.condition]} · {fmtDate(d.ts, bundle.tz)}</div>
        </div>
      </div>
      <div className="ml-auto flex flex-wrap gap-6">
        {items.map((i) => (
          <div key={i.l}>
            <div className="text-[10px] tracking-widest text-white/40 uppercase">{i.l}</div>
            <div className="mt-0.5 text-[15px] font-medium">{i.v}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ForecastPage() {
  const ref = useRef<HTMLDivElement>(null);
  const { bundle } = useApp();
  usePageAnim(ref);
  void localDate;
  return (
    <div ref={ref} className="pt-8">
      <div data-anim className="mb-6">
        <div className="mb-3 flex items-center gap-3 text-[11px] tracking-[0.22em] text-accent uppercase">
          Forecast <span className="h-px w-10 bg-accent/60" />
        </div>
        <h1 className="font-serif text-4xl sm:text-5xl">{bundle.city.name}</h1>
        <p className="mt-2 text-[14px] text-white/60">Hour-by-hour and day-by-day outlook — tap a day to explore it.</p>
      </div>
      <div className="flex flex-col gap-4">
        <DaySummary />
        <HourlyStrip />
        <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
          <WeekList />
          <div className="flex flex-col gap-4">
            <PrecipCard />
            <WindCard />
          </div>
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          <SunMoonCard />
          <AirCard />
          <AlertsCard />
        </div>
      </div>
    </div>
  );
}
