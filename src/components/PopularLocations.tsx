import { useMemo, useState } from "react";
import { ArrowRight, Heart, MapPin, Search } from "lucide-react";
import { useApp } from "../context/AppContext";
import { CITIES, POPULAR } from "../data/cities";
import { useSummaries } from "../hooks/useSummaries";
import { toTemp, CONDITION_LABEL } from "../lib/format";
import { CityAvatar, Modal } from "./ui";
import WeatherIcon from "./WeatherIcon";
import { cn } from "../utils/cn";

function AllLocationsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { setCity, settings, city, isFavorite, toggleFavorite, pushRecent } = useApp();
  const [q, setQ] = useState("");
  const list = useMemo(() => CITIES.filter((c) => `${c.name} ${c.country}`.toLowerCase().includes(q.toLowerCase())), [q]);
  const sums = useSummaries(open ? list : []);
  return (
    <Modal open={open} onClose={onClose} title="All Locations" wide>
      <div className="mb-4 flex items-center gap-3 rounded-full border border-white/10 bg-black/30 px-4 py-2.5">
        <Search size={15} className="text-white/50" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter locations…" className="flex-1 bg-transparent text-sm outline-none placeholder:text-white/40" autoFocus />
        <span className="text-[11px] text-white/40">{list.length} places</span>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {list.map((c) => {
          const s = sums[c.id];
          return (
            <div
              key={c.id}
              className={cn("flex items-center gap-3 rounded-2xl border p-3 transition-colors hover:bg-white/5", c.id === city.id ? "border-accent/50 bg-accent/5" : "border-white/8")}
            >
              <button
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
                onClick={() => {
                  setCity(c);
                  pushRecent(c);
                  onClose();
                }}
              >
                <CityAvatar city={c} size={40} />
                <div className="min-w-0">
                  <div className="truncate text-sm text-white">{c.name}</div>
                  <div className="text-[11px] text-white/45">{s ? CONDITION_LABEL[s.condition] : "…"} · {c.country}</div>
                </div>
              </button>
              {s && (
                <div className="flex items-center gap-2">
                  <WeatherIcon condition={s.condition} size={18} />
                  <span className="w-9 text-right font-serif text-lg">{toTemp(s.temp, settings.tempUnit)}°</span>
                </div>
              )}
              <button onClick={() => toggleFavorite(c)} aria-label="Favorite" className="rounded-full p-1.5 text-white/50 hover:text-accent">
                <Heart size={15} className={cn(isFavorite(c.id) && "fill-accent text-accent")} />
              </button>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}

export default function PopularLocations() {
  const { setCity, settings, city, pushRecent } = useApp();
  const sums = useSummaries(POPULAR);
  const [open, setOpen] = useState(false);

  return (
    <>
      <section data-anim className="glass flex flex-col gap-4 rounded-2xl px-5 py-4 lg:flex-row lg:items-center">
        <div className="flex shrink-0 items-center gap-2.5">
          <MapPin size={16} className="text-accent" strokeWidth={1.7} />
          <h3 className="text-[15px] font-medium text-white/90">Popular Locations</h3>
        </div>
        <div className="no-scrollbar flex flex-1 items-center gap-5 overflow-x-auto lg:justify-between lg:gap-3 lg:px-4">
          {POPULAR.map((c) => {
            const s = sums[c.id];
            const active = c.id === city.id;
            return (
              <button
                key={c.id}
                onClick={() => {
                  setCity(c);
                  pushRecent(c);
                }}
                className="group flex shrink-0 items-center gap-3 text-left"
              >
                <CityAvatar city={c} size={44} className={cn("transition-all duration-300 group-hover:scale-110", active && "border-accent ring-2 ring-accent/40")} />
                <div>
                  <div className={cn("text-[13px] transition-colors", active ? "text-accent" : "text-white/90 group-hover:text-accent")}>{c.name}</div>
                  <div className="text-[13px] text-white/70">{s ? `${toTemp(s.temp, settings.tempUnit)}°` : "—"}</div>
                </div>
              </button>
            );
          })}
        </div>
        <button
          onClick={() => setOpen(true)}
          className="flex shrink-0 items-center justify-center gap-2 rounded-full border border-white/15 px-4 py-2 text-[12px] text-white/90 transition-colors hover:border-accent/60 hover:text-accent"
        >
          See All Locations <ArrowRight size={13} />
        </button>
      </section>
      <AllLocationsModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}
