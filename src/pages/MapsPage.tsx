import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { CloudRain, Cloud, Gauge, KeyRound, Layers, Thermometer, Wind } from "lucide-react";
import { useApp } from "../context/AppContext";
import { usePageAnim } from "../hooks/useAnim";
import { useSummaries } from "../hooks/useSummaries";
import { CITIES } from "../data/cities";
import { CONDITION_LABEL, WIND_LABEL, toPressure, toTemp, toWind } from "../lib/format";
import type { City, Summary } from "../types";
import WeatherIcon from "../components/WeatherIcon";
import { Panel } from "../components/ui";
import { cn } from "../utils/cn";

type LayerId = "temp" | "precip" | "wind" | "clouds" | "pressure";

const LAYERS: { id: LayerId; label: string; owm: string; icon: typeof Cloud }[] = [
  { id: "temp", label: "Temperature", owm: "temp_new", icon: Thermometer },
  { id: "precip", label: "Precipitation", owm: "precipitation_new", icon: CloudRain },
  { id: "wind", label: "Wind", owm: "wind_new", icon: Wind },
  { id: "clouds", label: "Clouds", owm: "clouds_new", icon: Cloud },
  { id: "pressure", label: "Pressure", owm: "pressure_new", icon: Gauge },
];

const ramp = (stops: [number, string][], v: number) => {
  if (v <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    if (v <= stops[i][0]) return stops[i][1];
  }
  return stops[stops.length - 1][1];
};
const TEMP_RAMP: [number, string][] = [[-10, "#6a7cff"], [0, "#4fb5ff"], [10, "#4fe0c2"], [18, "#a8e063"], [25, "#ffd24a"], [32, "#ff8a3d"], [40, "#ff4a4a"]];
const PRECIP_RAMP: [number, string][] = [[10, "#2a3a5a"], [30, "#4f8cff"], [60, "#2f6bff"], [100, "#a24bff"]];
const WIND_RAMP: [number, string][] = [[8, "#4fe0c2"], [16, "#a8e063"], [26, "#ffd24a"], [40, "#ff8a3d"], [90, "#ff4a4a"]];
const CLOUD_RAMP: [number, string][] = [[20, "#1f2a3d"], [50, "#6c7f9e"], [80, "#b8c4d6"], [100, "#f1f5fb"]];
const PRESS_RAMP: [number, string][] = [[1000, "#8a6bff"], [1010, "#4fb5ff"], [1015, "#a8e063"], [1022, "#ffd24a"], [1040, "#ff8a3d"]];

function layerColor(l: LayerId, s: Summary) {
  switch (l) {
    case "temp": return ramp(TEMP_RAMP, s.temp);
    case "precip": return ramp(PRECIP_RAMP, s.precip);
    case "wind": return ramp(WIND_RAMP, s.wind);
    case "clouds": return ramp(CLOUD_RAMP, s.cloud);
    case "pressure": return ramp(PRESS_RAMP, s.pressure);
  }
}
const LEGEND: Record<LayerId, { label: string; stops: string[]; ends: [string, string] }> = {
  temp: { label: "Temperature", stops: TEMP_RAMP.map((s) => s[1]), ends: ["-10°C", "40°C"] },
  precip: { label: "Precipitation chance", stops: PRECIP_RAMP.map((s) => s[1]), ends: ["Dry", "Heavy"] },
  wind: { label: "Wind speed", stops: WIND_RAMP.map((s) => s[1]), ends: ["Calm", "Storm"] },
  clouds: { label: "Cloud cover", stops: CLOUD_RAMP.map((s) => s[1]), ends: ["Clear", "Overcast"] },
  pressure: { label: "Sea-level pressure", stops: PRESS_RAMP.map((s) => s[1]), ends: ["Low", "High"] },
};

export default function MapsPage() {
  const ref = useRef<HTMLDivElement>(null);
  const mapEl = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const markers = useRef<L.LayerGroup | null>(null);
  const demo = useRef<L.LayerGroup | null>(null);
  const tiles = useRef<L.TileLayer | null>(null);
  const { city, bundle, favorites, setCity, settings, setPage } = useApp();
  const [layer, setLayer] = useState<LayerId>("temp");
  const [opacity, setOpacity] = useState(0.7);
  usePageAnim(ref);

  const hasKey = settings.apiKey.trim().length > 0;
  const cities = useMemo(() => {
    const all: City[] = [bundle.city, ...favorites, ...CITIES.slice(0, 14)];
    return all.filter((c, i, a) => a.findIndex((x) => x.id === c.id) === i);
  }, [bundle.city, favorites]);
  const sums = useSummaries(cities);

  /* init map */
  useEffect(() => {
    if (!mapEl.current) return;
    const m = L.map(mapEl.current, { zoomControl: false, worldCopyJump: true, minZoom: 2, zoomSnap: 0.5 }).setView([city.lat, city.lon], 4);
    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
      attribution: "© OpenStreetMap · © CARTO",
      subdomains: "abcd",
      maxZoom: 12,
    }).addTo(m);
    L.control.zoom({ position: "bottomright" }).addTo(m);
    markers.current = L.layerGroup().addTo(m);
    demo.current = L.layerGroup().addTo(m);
    map.current = m;
    const t = setTimeout(() => m.invalidateSize(), 900);
    return () => {
      clearTimeout(t);
      m.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* fly to selected city */
  useEffect(() => {
    map.current?.flyTo([city.lat, city.lon], Math.max(map.current.getZoom(), 5), { duration: 1.4 });
  }, [city.id, city.lat, city.lon]);

  /* live weather tile layer (needs API key) */
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    if (tiles.current) {
      m.removeLayer(tiles.current);
      tiles.current = null;
    }
    if (hasKey) {
      const owm = LAYERS.find((l) => l.id === layer)!.owm;
      tiles.current = L.tileLayer(`https://tile.openweathermap.org/map/${owm}/{z}/{x}/{y}.png?appid=${encodeURIComponent(settings.apiKey.trim())}`, { opacity, maxZoom: 12 }).addTo(m);
    }
  }, [hasKey, layer, settings.apiKey]);
  useEffect(() => {
    tiles.current?.setOpacity(opacity);
  }, [opacity]);

  /* markers + demo overlay */
  useEffect(() => {
    if (!markers.current || !demo.current) return;
    markers.current.clearLayers();
    demo.current.clearLayers();
    cities.forEach((c) => {
      const s = sums[c.id];
      if (!s) return;
      if (!hasKey) {
        L.circle([c.lat, c.lon], { radius: 380000, stroke: false, fillColor: layerColor(layer, s), fillOpacity: opacity * 0.38, interactive: false }).addTo(demo.current!);
        L.circle([c.lat, c.lon], { radius: 170000, stroke: false, fillColor: layerColor(layer, s), fillOpacity: opacity * 0.4, interactive: false }).addTo(demo.current!);
      }
      const value =
        layer === "temp" ? `${toTemp(s.temp, settings.tempUnit)}°` :
        layer === "precip" ? `${s.precip}%` :
        layer === "wind" ? `${toWind(s.wind, settings.windUnit)} ${WIND_LABEL[settings.windUnit]}` :
        layer === "clouds" ? `${s.cloud}%` :
        `${toPressure(s.pressure, settings.pressureUnit)}`;
      const icon = L.divIcon({
        className: "sv-marker",
        iconSize: [90, 28],
        iconAnchor: [45, 14],
        html: `<div style="display:flex;justify-content:center"><div class="sv-pin ${c.id === city.id ? "active" : ""}"><i style="background:${layerColor(layer, s)}"></i>${c.name.split(" ")[0]} · ${value}</div></div>`,
      });
      L.marker([c.lat, c.lon], { icon, title: c.name }).on("click", () => setCity(c)).addTo(markers.current!);
    });
  }, [cities, sums, layer, opacity, hasKey, city.id, settings.tempUnit, settings.windUnit, settings.pressureUnit]);

  const legend = LEGEND[layer];
  const cur = bundle.current;

  return (
    <div ref={ref} className="pt-8">
      <div data-anim className="mb-6">
        <div className="mb-3 flex items-center gap-3 text-[11px] tracking-[0.22em] text-accent uppercase">
          Maps <span className="h-px w-10 bg-accent/60" />
        </div>
        <h1 className="font-serif text-4xl sm:text-5xl">Weather Maps</h1>
        <p className="mt-2 text-[14px] text-white/60">Explore temperature, rain, wind and cloud layers across the globe.</p>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_330px]">
        <div data-anim className="glass relative overflow-hidden rounded-3xl p-1.5">
          <div ref={mapEl} className="h-[480px] w-full rounded-[20px] lg:h-[calc(100vh-290px)] lg:min-h-[520px]" />
          {/* layer chips */}
          <div className="no-scrollbar absolute top-5 right-5 left-5 z-[500] flex gap-2 overflow-x-auto">
            {LAYERS.map((l) => (
              <button
                key={l.id}
                onClick={() => setLayer(l.id)}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-[12px] backdrop-blur-md transition-colors",
                  layer === l.id ? "border-accent/70 bg-accent/20 text-white" : "border-white/12 bg-[#0a0f1a]/80 text-white/70 hover:text-white"
                )}
              >
                <l.icon size={13} /> {l.label}
              </button>
            ))}
          </div>
          {/* legend */}
          <div className="glass-solid absolute bottom-5 left-5 z-[500] w-56 rounded-2xl px-4 py-3">
            <div className="mb-2 text-[11px] text-white/70">{legend.label}</div>
            <div className="h-2 rounded-full" style={{ background: `linear-gradient(to right, ${legend.stops.join(",")})` }} />
            <div className="mt-1 flex justify-between text-[10px] text-white/45">
              <span>{legend.ends[0]}</span>
              <span>{legend.ends[1]}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <Panel data-anim title="Selected" icon={Layers}>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[15px] font-medium">{bundle.city.name}</div>
                <div className="text-[12px] text-white/50">{bundle.city.country}</div>
              </div>
              <div className="flex items-center gap-3">
                <WeatherIcon condition={cur.condition} size={30} strokeWidth={1.2} />
                <span className="font-serif text-4xl">{toTemp(cur.temp, settings.tempUnit)}°</span>
              </div>
            </div>
            <div className="mt-1 text-[12px] text-white/55">{CONDITION_LABEL[cur.condition]} · {toWind(cur.wind, settings.windUnit)} {WIND_LABEL[settings.windUnit]} wind · {cur.humidity}% humidity</div>
            <div className="mt-4">
              <div className="mb-2 flex justify-between text-[11px] text-white/50">
                <span>Layer opacity</span>
                <span>{Math.round(opacity * 100)}%</span>
              </div>
              <input type="range" min="0.1" max="1" step="0.05" value={opacity} onChange={(e) => setOpacity(+e.target.value)} className="w-full" />
            </div>
            {!hasKey && (
              <div className="mt-4 rounded-xl border border-accent/25 bg-accent/[0.06] p-3 text-[12px] leading-relaxed text-white/70">
                <div className="mb-1 flex items-center gap-1.5 text-accent"><KeyRound size={12} /> Demo overlay</div>
                Showing simulated colour zones. Add your OpenWeatherMap API key to enable real weather tile layers.
                <button onClick={() => setPage("settings")} className="mt-2 block text-accent underline-offset-2 hover:underline">Open settings →</button>
              </div>
            )}
          </Panel>

          <Panel data-anim title="Cities on map" className="flex-1" bodyClass="max-h-[340px] overflow-y-auto -mr-2 pr-2">
            <ul className="flex flex-col gap-1">
              {cities.map((c) => {
                const s = sums[c.id];
                return (
                  <li key={c.id}>
                    <button onClick={() => setCity(c)} className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-[13px] transition-colors hover:bg-white/6", c.id === city.id && "bg-white/8")}>
                      {s ? <span className="h-2.5 w-2.5 rounded-full" style={{ background: layerColor(layer, s) }} /> : <span className="h-2.5 w-2.5 rounded-full bg-white/20" />}
                      <span className="flex-1 truncate">{c.name}</span>
                      {s && <WeatherIcon condition={s.condition} size={16} />}
                      <span className="w-9 text-right text-white/80">{s ? `${toTemp(s.temp, settings.tempUnit)}°` : "–"}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}
