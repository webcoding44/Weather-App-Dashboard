import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { AlertTriangle, Bell, Check, Clock, Crosshair, Heart, Info, Loader2, MapPin, RefreshCw, Search, Settings as Cog, Star, User } from "lucide-react";
import { useApp } from "../context/AppContext";
import { useClickOutside } from "../hooks/useAnim";
import { searchCities } from "../api/weatherService";
import { POPULAR, createSyntheticCity } from "../data/cities";
import type { City } from "../types";
import { cn } from "../utils/cn";
import { fmtDate } from "../lib/format";
import { Segmented } from "./ui";
import BrandLogo from "./BrandLogo";

function useDropAnim(open: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (open && ref.current) gsap.fromTo(ref.current, { opacity: 0, y: -8, scale: 0.98 }, { opacity: 1, y: 0, scale: 1, duration: 0.25, ease: "power2.out" });
  }, [open]);
  return ref;
}

function SearchBox() {
  const { setCity, favorites, recent, pushRecent, locateMe } = useApp();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<City[]>([]);
  const [busy, setBusy] = useState(false);
  const [active, setActive] = useState(0);
  const [searchError, setSearchError] = useState("");
  const wrap = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const drop = useDropAnim(open);
  useClickOutside(wrap, () => setOpen(false), open);

  useEffect(() => {
    const query = q.trim();
    if (!query) {
      setResults([]);
      setSearchError("");
      setBusy(false);
      return;
    }
    const controller = new AbortController();
    const t = setTimeout(async () => {
      setBusy(true);
      setSearchError("");
      try {
        const r = await searchCities(query, controller.signal);
        if (controller.signal.aborted) return;
        setResults(r);
        setActive(0);
      } catch (error) {
        if (controller.signal.aborted || (error instanceof Error && error.name === "AbortError")) return;
        setResults([]);
        setSearchError(error instanceof Error ? error.message : "Could not search for this location.");
      } finally {
        if (!controller.signal.aborted) setBusy(false);
      }
    }, 550);
    return () => {
      clearTimeout(t);
      controller.abort();
    };
  }, [q]);

  // keyboard shortcut "/"
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === "/" && document.activeElement?.tagName !== "INPUT") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const suggestions: { title: string; items: City[]; icon: typeof Clock }[] = q.trim()
    ? [{ title: "Results", items: results, icon: MapPin }]
    : [
        ...(recent.length ? [{ title: "Recent", items: recent, icon: Clock }] : []),
        ...(favorites.length ? [{ title: "Favorites", items: favorites.slice(0, 4), icon: Star }] : []),
        { title: "Popular", items: POPULAR.slice(0, 4), icon: MapPin },
      ];
  const flat = suggestions.flatMap((s) => s.items);

  const choose = (c: City) => {
    setCity(c);
    pushRecent(c);
    setQ("");
    setSearchError("");
    setOpen(false);
    inputRef.current?.blur();
  };

  return (
    <div ref={wrap} className="relative w-full max-w-[430px]">
      <div className="flex items-center gap-3 rounded-full border border-white/10 bg-[#0a0f1a]/70 py-1.5 pr-1.5 pl-4 shadow-lg backdrop-blur-md transition-colors focus-within:border-accent/50">
        <MapPin size={16} className="shrink-0 text-accent" strokeWidth={1.8} />
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => Math.min(a + 1, flat.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            } else if (e.key === "Enter" && flat[active]) choose(flat[active]);
            else if (e.key === "Escape") setOpen(false);
          }}
          placeholder="Search for a city, place or location..."
          className="min-w-0 flex-1 bg-transparent text-[13px] text-white outline-none placeholder:text-white/45"
        />
        <button
          onClick={() => (flat[0] ? choose(flat[active] ?? flat[0]) : inputRef.current?.focus())}
          aria-label="Search"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-[#1a1208] transition-transform hover:scale-105"
        >
          {busy ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} strokeWidth={2.2} />}
        </button>
      </div>

      {open && (
        <div ref={drop} className="glass-solid absolute top-full right-0 left-0 z-50 mt-2 max-h-[380px] overflow-y-auto rounded-2xl p-2">
          <button onClick={() => { locateMe(); setOpen(false); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] text-accent hover:bg-white/5">
            <Crosshair size={15} /> Use my current location
          </button>
          {searchError && (
            <div className="rounded-xl px-3 py-3 text-[12px] text-rose-200">
              <div>{searchError}</div>
              <button
                onClick={() => {
                  setResults([createSyntheticCity(q)]);
                  setSearchError("");
                }}
                className="mt-2 text-accent underline-offset-2 hover:underline"
              >
                Use simulated weather for “{q.trim()}”
              </button>
            </div>
          )}
          {q.trim() && !busy && !searchError && results.length === 0 && <div className="px-3 py-6 text-center text-[13px] text-white/50">No places found for “{q}”.</div>}
          {suggestions.map((sec) =>
            sec.items.length ? (
              <div key={sec.title} className="mt-1">
                <div className="px-3 py-1.5 text-[10px] tracking-[0.18em] text-white/40 uppercase">{sec.title}</div>
                {sec.items.map((c) => {
                  const idx = flat.indexOf(c);
                  return (
                    <button
                      key={sec.title + c.id}
                      onMouseEnter={() => setActive(idx)}
                      onClick={() => choose(c)}
                      className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-[13px]", idx === active ? "bg-white/8" : "")}
                    >
                      <sec.icon size={14} className="text-white/40" />
                      <span className="text-white/90">{c.name}</span>
                      <span className={cn("ml-auto text-[11px]", c.synthetic ? "text-accent/80" : "text-white/40")}>
                        {c.synthetic ? "Simulated · Demo" : [c.country, c.region].filter(Boolean).join(", ")}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : null
          )}
          <div className="px-3 pt-2 pb-1 text-[10px] text-white/30">
            Geocoding by <a href="https://open-meteo.com/en/docs/geocoding-api" target="_blank" rel="noreferrer" className="hover:text-white/60">Open-Meteo / GeoNames</a> · Unknown places use demo weather · <kbd className="rounded border border-white/15 px-1">Enter</kbd> select
          </div>
        </div>
      )}
    </div>
  );
}

function Notifications() {
  const { alerts, unread, markAllRead, readIds, bundle, setPage } = useApp();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const drop = useDropAnim(open);
  useClickOutside(ref, () => setOpen(false), open);
  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="Notifications"
        className="relative flex h-10 w-10 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white"
      >
        <Bell size={19} strokeWidth={1.6} />
        {unread > 0 && (
          <span className="absolute top-1.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[9px] font-semibold text-[#1a1208]">{unread}</span>
        )}
      </button>
      {open && (
        <div ref={drop} className="glass-solid absolute right-0 z-50 mt-2 w-[340px] max-w-[88vw] rounded-2xl p-2">
          <div className="flex items-center justify-between px-3 py-2">
            <span className="text-sm font-medium">Notifications</span>
            <button onClick={markAllRead} className="flex items-center gap-1 text-[11px] text-accent hover:underline">
              <Check size={12} /> Mark all read
            </button>
          </div>
          <div className="max-h-[360px] overflow-y-auto">
            {alerts.length === 0 && <div className="px-3 py-8 text-center text-sm text-white/45">You're all caught up.</div>}
            {alerts.map((a) => {
              const read = readIds.includes(`${bundle.city.id}:${a.id}`);
              const Icon = a.severity === "info" ? Info : AlertTriangle;
              return (
                <div key={a.id} className={cn("flex gap-3 rounded-xl px-3 py-3", !read && "bg-white/[0.04]")}>
                  <div
                    className={cn(
                      "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                      a.severity === "danger" ? "bg-rose-500/15 text-rose-300" : a.severity === "warning" ? "bg-amber-400/15 text-amber-300" : "bg-sky-400/15 text-sky-300"
                    )}
                  >
                    <Icon size={15} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium">{a.title}</div>
                    <div className="mt-0.5 text-[12px] leading-snug text-white/55">{a.desc}</div>
                  </div>
                  {!read && <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />}
                </div>
              );
            })}
          </div>
          <button onClick={() => { setOpen(false); setPage("settings"); }} className="mt-1 w-full rounded-xl py-2 text-center text-[12px] text-white/50 hover:bg-white/5 hover:text-white">
            Notification settings
          </button>
        </div>
      )}
    </div>
  );
}

function ProfileMenu() {
  const { setPage, settings, updateSettings, refresh, bundle, locateMe } = useApp();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const drop = useDropAnim(open);
  useClickOutside(ref, () => setOpen(false), open);
  const go = (p: Parameters<typeof setPage>[0]) => {
    setOpen(false);
    setPage(p);
  };
  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="Profile menu"
        className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-[#0a0f1a]/80 text-white/90 transition-colors hover:border-accent/60"
      >
        <User size={17} strokeWidth={1.6} />
      </button>
      {open && (
        <div ref={drop} className="glass-solid absolute right-0 z-50 mt-2 w-64 rounded-2xl p-2">
          <div className="px-3 py-2.5">
            <div className="text-sm font-medium">Guest Explorer</div>
            <div className="text-[11px] text-white/45">Updated {fmtDate(bundle.updatedAt, bundle.tz)} · {bundle.source === "live" ? "Live now · modeled outlook" : "Demo data"}</div>
          </div>
          <div className="flex items-center justify-between px-3 py-2">
            <span className="text-[12px] text-white/60">Temperature</span>
            <Segmented small value={settings.tempUnit} onChange={(v) => updateSettings({ tempUnit: v })} options={[{ value: "C", label: "°C" }, { value: "F", label: "°F" }]} />
          </div>
          <div className="my-1 h-px bg-white/8" />
          {[
            { label: "Favorites", icon: Heart, on: () => go("favorites") },
            { label: "Settings", icon: Cog, on: () => go("settings") },
            { label: "Use my location", icon: Crosshair, on: () => { setOpen(false); locateMe(); } },
            { label: "Refresh data", icon: RefreshCw, on: () => { setOpen(false); refresh(); } },
          ].map((i) => (
            <button key={i.label} onClick={i.on} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] text-white/80 hover:bg-white/6 hover:text-white">
              <i.icon size={15} className="text-white/50" /> {i.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Topbar() {
  return (
    <div className="relative z-30 flex items-center gap-3 sm:gap-4">
      <BrandLogo variant="header" />
      <div className="min-w-0 flex-1">
        <SearchBox />
      </div>
      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <Notifications />
        <ProfileMenu />
      </div>
    </div>
  );
}
