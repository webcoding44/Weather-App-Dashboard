import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ChevronDown, Heart, MapPin } from "lucide-react";
import { useApp } from "../context/AppContext";
import { POPULAR } from "../data/cities";
import { CONDITION_LABEL, fmtDayLong, toTemp } from "../lib/format";
import WeatherIcon from "./WeatherIcon";
import { useClickOutside } from "../hooks/useAnim";
import { cn } from "../utils/cn";

function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef(0);
  const { settings } = useApp();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!settings.animations) {
      el.textContent = String(value);
      prev.current = value;
      return;
    }
    const o = { v: prev.current };
    const tw = gsap.to(o, {
      v: value,
      duration: 1.1,
      ease: "power2.out",
      onUpdate: () => (el.textContent = String(Math.round(o.v))),
      onComplete: () => (prev.current = value),
    });
    return () => {
      tw.kill();
      prev.current = o.v;
    };
  }, [value, settings.animations]);
  return <span ref={ref}>{value}</span>;
}

export default function Hero() {
  const { bundle, dayIndex, settings, setCity, favorites, isFavorite, toggleFavorite } = useApp();
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const sunRef = useRef<HTMLDivElement>(null);
  useClickOutside(menuRef, () => setMenu(false), menu);

  const isToday = dayIndex === 0;
  const day = bundle.daily[dayIndex];
  const u = settings.tempUnit;
  const main = isToday ? bundle.current.temp : day.high;
  const cond = isToday ? bundle.current.condition : day.condition;

  useLayoutEffect(() => {
    if (!settings.animations || !sunRef.current) return;
    const tw = gsap.to(sunRef.current, { scale: 1.07, duration: 3, yoyo: true, repeat: -1, ease: "sine.inOut" });
    return () => {
      tw.kill();
    };
  }, [settings.animations]);

  useLayoutEffect(() => {
    if (!settings.animations || !sunRef.current) return;
    gsap.fromTo(sunRef.current.parentElement, { opacity: 0.2, x: 20 }, { opacity: 1, x: 0, duration: 0.7, ease: "power3.out" });
  }, [dayIndex, bundle.city.id, settings.animations]);

  const quick = [...favorites, ...POPULAR].filter((c, i, a) => a.findIndex((x) => x.id === c.id) === i).slice(0, 8);
  const loc = [bundle.city.name, bundle.city.country].filter(Boolean).join(", ");

  return (
    <section className="relative z-20 mt-10 flex flex-col gap-8 lg:mt-12 lg:flex-row lg:items-start lg:justify-between">
      <div data-anim className="max-w-[560px]">
        <div className="mb-5 flex items-center gap-3 text-[11px] tracking-[0.22em] text-accent uppercase">
          {isToday ? "Today's Weather" : `${fmtDayLong(day.ts, bundle.tz)}'s Forecast`}
          <span className="h-px w-10 bg-accent/60" />
        </div>
        <h1 className="font-serif text-[40px] leading-[1.08] text-white sm:text-[52px] xl:text-[58px]">
          Discover the
          <br />
          Weather Around You
        </h1>
        <p className="mt-5 max-w-[400px] text-[14px] leading-relaxed text-white/70">
          Accurate forecasts, beautiful insights, and a clearer view of what's ahead.
        </p>
      </div>

      <div data-anim className="flex flex-col lg:items-start lg:pr-4">
        <div ref={menuRef} className="relative">
          <div className="flex items-center gap-2">
            <button onClick={() => setMenu((m) => !m)} className="flex items-center gap-2 rounded-full px-1 py-1 text-[14px] text-white/90 hover:text-white">
              <MapPin size={15} className="text-accent" strokeWidth={2} />
              {loc}
              <ChevronDown size={14} className={cn("text-white/60 transition-transform", menu && "rotate-180")} />
            </button>
            <button
              onClick={() => toggleFavorite(bundle.city)}
              aria-label="Toggle favorite"
              className="rounded-full p-1.5 text-white/60 transition-colors hover:bg-white/10 hover:text-accent"
            >
              <Heart size={15} className={cn(isFavorite(bundle.city.id) && "fill-accent text-accent")} />
            </button>
          </div>
          {menu && (
            <div className="glass-solid absolute top-full left-0 z-40 mt-2 w-60 rounded-2xl p-2">
              {quick.map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    setCity(c);
                    setMenu(false);
                  }}
                  className={cn("flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[13px] hover:bg-white/8", c.id === bundle.city.id && "bg-white/8 text-accent")}
                >
                  {c.name}
                  <span className="text-[11px] text-white/40">{c.country}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mt-3 flex items-center gap-4">
          <div ref={sunRef} className="shrink-0">
            <WeatherIcon condition={cond} size={64} strokeWidth={1.1} />
          </div>
          <div className="font-serif text-[88px] leading-none tracking-tight text-white sm:text-[104px]">
            <CountUp value={toTemp(main, u)} />
            <span className="align-top text-[0.55em] font-light">°</span>
          </div>
        </div>
        <div className="mt-2 pl-1 text-[16px] text-white/90">{CONDITION_LABEL[cond]}</div>
        <div className="mt-1.5 pl-1 text-[12px] tracking-wide text-white/60">
          H: {toTemp(day.high, u)}° &nbsp; L: {toTemp(day.low, u)}°
        </div>
      </div>
    </section>
  );
}
