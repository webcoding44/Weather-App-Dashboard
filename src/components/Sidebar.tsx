import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { CalendarDays, Heart, Home, Map, MapPin, RefreshCw, Settings as Cog } from "lucide-react";
import { useApp } from "../context/AppContext";
import type { PageId } from "../types";
import { cn } from "../utils/cn";
import BrandLogo from "./BrandLogo";
import WeatherIcon from "./WeatherIcon";
import { CONDITION_LABEL, toTemp } from "../lib/format";

export const NAV: { id: PageId; label: string; icon: typeof Home }[] = [
  { id: "home", label: "Home", icon: Home },
  { id: "forecast", label: "Forecast", icon: CalendarDays },
  { id: "maps", label: "Maps", icon: Map },
  { id: "favorites", label: "Favorites", icon: Heart },
  { id: "settings", label: "Settings", icon: Cog },
];

export default function Sidebar() {
  const { page, setPage, settings, bundle, refresh, favorites, setCity, pushRecent } = useApp();
  const ref = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    if (!settings.animations) return;
    const ctx = gsap.context(() => {
      gsap.from("[data-logo]", { y: -14, opacity: 0, duration: 0.8, ease: "power3.out" });
      gsap.to("[data-rays]", { rotate: 360, duration: 40, repeat: -1, ease: "none", transformOrigin: "50% 50%" });
    }, ref);
    return () => ctx.revert();
  }, [settings.animations]);

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        ref={ref}
        className="fixed inset-y-0 left-0 z-40 hidden w-[216px] flex-col overflow-y-auto border-r border-white/[0.06] bg-gradient-to-b from-[#0b111c] via-[#080d16] to-[#070b13] lg:flex"
      >
        <div data-logo className="flex flex-col items-center px-4 pt-9 pb-9">
          <BrandLogo variant="sidebar" />
        </div>

        <nav className="flex flex-col gap-1.5 px-3.5">
          {NAV.map(({ id, label, icon: Icon }) => {
            const active = page === id;
            return (
              <button
                key={id}
                onClick={() => setPage(id)}
                className={cn(
                  "group flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-[13.5px] transition-all duration-300",
                  active
                    ? "border-white/10 bg-gradient-to-r from-white/[0.13] to-white/[0.05] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                    : "border-transparent text-white/70 hover:bg-white/[0.04] hover:text-white"
                )}
              >
                <Icon size={17} strokeWidth={1.6} className={cn("transition-colors", active ? "text-accent" : "text-white/70 group-hover:text-accent")} />
                {label}
              </button>
            );
          })}
        </nav>

        {favorites.length > 0 && (
          <section className="mx-3.5 mt-6 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-3" aria-label="Saved places">
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="text-[10px] tracking-[0.15em] text-white/45 uppercase">Saved places</span>
              <button onClick={() => setPage("favorites")} className="text-[10px] text-accent/80 hover:text-accent">View all</button>
            </div>
            <div className="flex flex-col gap-0.5">
              {favorites.slice(0, 4).map((favorite) => (
                <button
                  key={favorite.id}
                  onClick={() => {
                    setCity(favorite);
                    pushRecent(favorite);
                    setPage("home");
                  }}
                  className="flex min-w-0 items-center gap-2.5 rounded-xl px-2 py-2 text-left text-[12px] text-white/70 transition-colors hover:bg-white/[0.06] hover:text-white"
                >
                  <MapPin size={13} className="shrink-0 text-accent/80" />
                  <span className="min-w-0 flex-1 truncate">{favorite.name}</span>
                  <span className="max-w-[52px] truncate text-[10px] text-white/35">{favorite.country}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        <section className="mx-3.5 mt-6 rounded-2xl border border-white/[0.07] bg-white/[0.035] p-3.5" aria-label="Current weather">
          <div className="flex items-center justify-between text-[10px] tracking-[0.15em] text-white/45 uppercase">
            <span>Right now</span>
            <button onClick={refresh} aria-label="Refresh weather" className="rounded-full p-1 text-white/45 transition-colors hover:bg-white/10 hover:text-accent">
              <RefreshCw size={12} />
            </button>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <div className="min-w-0">
              <div className="truncate text-[12px] font-medium text-white/85">{bundle.city.name}</div>
              <div className="mt-0.5 text-[10px] text-white/45">{CONDITION_LABEL[bundle.current.condition]}</div>
            </div>
            <div className="flex items-center gap-1.5">
              <WeatherIcon condition={bundle.current.condition} size={23} />
              <span className="font-serif text-[24px]">{toTemp(bundle.current.temp, settings.tempUnit)}°</span>
            </div>
          </div>
          <div className="mt-2 border-t border-white/[0.07] pt-2 text-[10px] text-white/45">
            H: {toTemp(bundle.current.high, settings.tempUnit)}° <span className="mx-1.5 text-white/20">/</span> L: {toTemp(bundle.current.low, settings.tempUnit)}°
          </div>
        </section>

        <div className="mt-auto px-6 pb-7">
          <p className="text-[11px] leading-relaxed text-white/55">
            Different skies.
            <br />
            Same beautiful
            <br />
            planet.
          </p>
          <div className="mt-3 flex gap-1.5">
            <span className="h-px w-3.5 bg-accent/70" />
            <span className="h-px w-3.5 bg-white/30" />
          </div>
          <svg viewBox="0 0 160 60" className="mt-6 w-full text-white/35" fill="none" stroke="currentColor" strokeWidth="0.8">
            <path d="M0 58 L28 28 L40 40 L62 10 L84 38 L98 24 L120 46 L138 30 L160 58" />
            <path d="M62 10 L56 22 L62 19 L68 24 Z" opacity=".7" />
            <path d="M0 58 H160" opacity=".4" />
            <path d="M28 28 L22 38 M98 24 L94 32" opacity=".5" />
          </svg>
        </div>
      </aside>

      {/* Mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-50 flex justify-around border-t border-white/10 bg-[#080d16]/95 px-2 py-2 backdrop-blur-xl lg:hidden">
        {NAV.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setPage(id)}
            className={cn("flex flex-1 flex-col items-center gap-1 rounded-lg py-1.5 text-[10px]", page === id ? "text-accent" : "text-white/55")}
          >
            <Icon size={19} strokeWidth={1.6} />
            {label}
          </button>
        ))}
      </nav>
    </>
  );
}
