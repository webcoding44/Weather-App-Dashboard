import { useMemo, useRef, useState } from "react";
import { ArrowUpRight, Heart, Plus, Search, Star, Trash2 } from "lucide-react";
import { useApp } from "../context/AppContext";
import { usePageAnim } from "../hooks/useAnim";
import { useSummaries } from "../hooks/useSummaries";
import { CityAvatar } from "../components/ui";
import WeatherIcon from "../components/WeatherIcon";
import { CITIES } from "../data/cities";
import { CONDITION_LABEL, toTemp, toWind, WIND_LABEL } from "../lib/format";
import { cn } from "../utils/cn";
import type { City } from "../types";

type Sort = "added" | "name" | "temp";

export default function FavoritesPage() {
  const ref = useRef<HTMLDivElement>(null);
  const { favorites, toggleFavorite, clearFavorites, setCity, setPage, city, settings, pushRecent } = useApp();
  const sums = useSummaries(favorites);
  const [sort, setSort] = useState<Sort>("added");
  const [q, setQ] = useState("");
  usePageAnim(ref);

  const sorted = useMemo(() => {
    const l = [...favorites];
    if (sort === "name") l.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "temp") l.sort((a, b) => (sums[b.id]?.temp ?? -99) - (sums[a.id]?.temp ?? -99));
    return l;
  }, [favorites, sort, sums]);

  const suggestions = useMemo(
    () =>
      CITIES.filter((c) => !favorites.some((f) => f.id === c.id))
        .filter((c) => `${c.name} ${c.country}`.toLowerCase().includes(q.toLowerCase()))
        .slice(0, q ? 6 : 6),
    [favorites, q]
  );
  const open = (c: City) => {
    setCity(c);
    pushRecent(c);
    setPage("home");
  };

  return (
    <div ref={ref} className="pt-8">
      <div data-anim className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-3 flex items-center gap-3 text-[11px] tracking-[0.22em] text-accent uppercase">
            Favorites <span className="h-px w-10 bg-accent/60" />
          </div>
          <h1 className="font-serif text-4xl sm:text-5xl">Your Places</h1>
          <p className="mt-2 text-[14px] text-white/60">{favorites.length} saved {favorites.length === 1 ? "location" : "locations"} — one tap to see their sky.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-full border border-white/10 bg-black/30 p-0.5 text-xs">
            {(["added", "name", "temp"] as Sort[]).map((s) => (
              <button key={s} onClick={() => setSort(s)} className={cn("rounded-full px-3.5 py-1.5 capitalize", sort === s ? "bg-white/15 text-white" : "text-white/55 hover:text-white")}>
                {s === "added" ? "Recent" : s === "temp" ? "Warmest" : "A–Z"}
              </button>
            ))}
          </div>
          {favorites.length > 0 && (
            <button onClick={clearFavorites} className="flex items-center gap-1.5 rounded-full border border-white/10 px-3.5 py-2 text-xs text-white/60 hover:border-rose-400/50 hover:text-rose-300">
              <Trash2 size={13} /> Clear all
            </button>
          )}
        </div>
      </div>

      {favorites.length === 0 ? (
        <div data-anim className="glass flex flex-col items-center rounded-3xl px-6 py-16 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-accent/10 text-accent">
            <Heart size={24} />
          </div>
          <h3 className="font-serif text-2xl">No favorites yet</h3>
          <p className="mt-2 max-w-sm text-sm text-white/55">Save places you care about and see their weather at a glance. Add one from the suggestions below.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {sorted.map((c) => {
            const s = sums[c.id];
            const active = c.id === city.id;
            return (
              <div
                key={c.id}
                data-anim
                className={cn("glass group relative overflow-hidden rounded-3xl p-5 transition-all duration-300 hover:-translate-y-1", active && "border-accent/50")}
              >
                <div className="absolute -top-16 -right-16 h-44 w-44 rounded-full bg-accent/10 blur-3xl transition-opacity group-hover:opacity-100" />
                <div className="relative flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <CityAvatar city={c} size={48} />
                    <div>
                      <div className="text-[16px] font-medium">{c.name}</div>
                      <div className="text-[12px] text-white/50">{c.country || "Custom location"}</div>
                    </div>
                  </div>
                  <button onClick={() => toggleFavorite(c)} aria-label="Remove favorite" className="rounded-full p-2 text-accent hover:bg-white/10">
                    <Heart size={16} className="fill-accent" />
                  </button>
                </div>

                <div className="relative mt-5 flex items-end justify-between">
                  <div>
                    <div className="font-serif text-[54px] leading-none">{s ? toTemp(s.temp, settings.tempUnit) : "–"}°</div>
                    <div className="mt-1 text-[13px] text-white/65">{s ? CONDITION_LABEL[s.condition] : "Loading…"}</div>
                  </div>
                  {s && <WeatherIcon condition={s.condition} size={52} strokeWidth={1.1} />}
                </div>

                {s && (
                  <div className="relative mt-4 grid grid-cols-3 gap-2 border-t border-white/[0.07] pt-4 text-center text-[11px]">
                    <div><div className="text-white/40">H / L</div><div className="mt-0.5 text-[13px]">{toTemp(s.high, settings.tempUnit)}° / {toTemp(s.low, settings.tempUnit)}°</div></div>
                    <div><div className="text-white/40">Humidity</div><div className="mt-0.5 text-[13px]">{s.humidity}%</div></div>
                    <div><div className="text-white/40">Wind</div><div className="mt-0.5 text-[13px]">{toWind(s.wind, settings.windUnit)} {WIND_LABEL[settings.windUnit]}</div></div>
                  </div>
                )}

                <button onClick={() => open(c)} className="relative mt-4 flex w-full items-center justify-center gap-2 rounded-full border border-white/12 py-2.5 text-[12px] text-white/85 transition-colors hover:border-accent/60 hover:bg-accent/10 hover:text-accent">
                  View forecast <ArrowUpRight size={14} />
                </button>
                {active && <Star size={12} className="absolute top-5 left-[72px] fill-accent text-accent" />}
              </div>
            );
          })}
        </div>
      )}

      <section data-anim className="glass mt-8 rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-serif text-xl">Add a location</h3>
          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-black/30 px-4 py-2">
            <Search size={14} className="text-white/45" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter cities…" className="w-44 bg-transparent text-[13px] outline-none placeholder:text-white/40" />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {suggestions.length === 0 && <span className="text-sm text-white/45">No matching cities.</span>}
          {suggestions.map((c) => (
            <button key={c.id} onClick={() => toggleFavorite(c)} className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] py-1.5 pr-4 pl-2 text-[13px] transition-colors hover:border-accent/60 hover:text-accent">
              <CityAvatar city={c} size={26} />
              {c.name}
              <Plus size={13} className="text-white/45" />
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
