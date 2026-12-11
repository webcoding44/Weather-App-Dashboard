import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { CalendarDays, Heart, Home, Map, Settings as Cog, Sun } from "lucide-react";
import { useApp } from "../context/AppContext";
import type { PageId } from "../types";
import { cn } from "../utils/cn";

export const NAV: { id: PageId; label: string; icon: typeof Home }[] = [
  { id: "home", label: "Home", icon: Home },
  { id: "forecast", label: "Forecast", icon: CalendarDays },
  { id: "maps", label: "Maps", icon: Map },
  { id: "favorites", label: "Favorites", icon: Heart },
  { id: "settings", label: "Settings", icon: Cog },
];

export default function Sidebar() {
  const { page, setPage, settings } = useApp();
  const ref = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    if (!settings.animations) return;
    const ctx = gsap.context(() => {
      gsap.from("[data-nav]", { x: -24, opacity: 0, duration: 0.7, stagger: 0.07, ease: "power3.out", delay: 0.15 });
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
        className="fixed inset-y-0 left-0 z-40 hidden w-[216px] flex-col border-r border-white/[0.06] bg-gradient-to-b from-[#0b111c] via-[#080d16] to-[#070b13] lg:flex"
      >
        <div data-logo className="flex flex-col items-center px-4 pt-9 pb-9">
          <div data-rays className="text-accent">
            <Sun size={30} strokeWidth={1.2} />
          </div>
          <div className="mt-2 font-serif text-[19px] tracking-[0.32em] text-white">SKYVIEW</div>
          <div className="mt-1.5 text-[7.5px] tracking-[0.34em] text-white/45">WEATHER REIMAGINED</div>
        </div>

        <nav className="flex flex-col gap-1.5 px-3.5">
          {NAV.map(({ id, label, icon: Icon }) => {
            const active = page === id;
            return (
              <button
                key={id}
                data-nav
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
