import { useRef, useState, type ReactNode } from "react";
import { Bell, Check, Database, Eye, EyeOff, Globe2, KeyRound, Loader2, Palette, RotateCcw, Ruler, ShieldCheck, Trash2, Zap, type LucideIcon } from "lucide-react";
import { ACCENTS, useApp } from "../context/AppContext";
import { usePageAnim } from "../hooks/useAnim";
import { Panel, Segmented, Toggle } from "../components/ui";
import { clearWeatherCache, testApiKey } from "../api/weatherService";
import type { AccentKey, Settings } from "../types";
import { cn } from "../utils/cn";

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] py-3.5 first:border-t-0 first:pt-0 last:pb-0">
      <div className="min-w-0">
        <div className="text-[13.5px] text-white/90">{label}</div>
        {hint && <div className="mt-0.5 max-w-sm text-[11.5px] leading-snug text-white/45">{hint}</div>}
      </div>
      {children}
    </div>
  );
}

function Section({ title, icon, children, className }: { title: string; icon: LucideIcon; children: ReactNode; className?: string }) {
  return (
    <Panel data-anim title={title} icon={icon} className={className}>
      {children}
    </Panel>
  );
}

export default function SettingsPage() {
  const ref = useRef<HTMLDivElement>(null);
  const { settings: s, updateSettings, resetSettings, clearFavorites, refresh, toast, bundle } = useApp();
  const [key, setKey] = useState(s.apiKey);
  const [show, setShow] = useState(false);
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  usePageAnim(ref);

  const test = async () => {
    setTesting(true);
    setResult(null);
    setResult(await testApiKey(key));
    setTesting(false);
  };
  const save = () => {
    updateSettings({ apiKey: key.trim(), useLive: key.trim() ? s.useLive : false });
    clearWeatherCache();
    toast(key.trim() ? "API key saved" : "API key removed", "ok");
  };
  const notif = (k: keyof Settings["notifications"], v: boolean) => updateSettings({ notifications: { ...s.notifications, [k]: v } });

  return (
    <div ref={ref} className="pt-8">
      <div data-anim className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-3 flex items-center gap-3 text-[11px] tracking-[0.22em] text-accent uppercase">
            Settings <span className="h-px w-10 bg-accent/60" />
          </div>
          <h1 className="font-serif text-4xl sm:text-5xl">Make it yours</h1>
          <p className="mt-2 text-[14px] text-white/60">Units, appearance, alerts and data source — all saved on this device.</p>
        </div>
        <button onClick={resetSettings} className="flex items-center gap-2 rounded-full border border-white/12 px-4 py-2 text-xs text-white/70 hover:border-accent/60 hover:text-accent">
          <RotateCcw size={13} /> Reset to defaults
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Units" icon={Ruler}>
          <Row label="Temperature">
            <Segmented value={s.tempUnit} onChange={(v) => updateSettings({ tempUnit: v })} options={[{ value: "C", label: "Celsius °C" }, { value: "F", label: "Fahrenheit °F" }]} />
          </Row>
          <Row label="Wind speed">
            <Segmented value={s.windUnit} onChange={(v) => updateSettings({ windUnit: v })} options={[{ value: "kmh", label: "km/h" }, { value: "mph", label: "mph" }, { value: "ms", label: "m/s" }]} />
          </Row>
          <Row label="Pressure">
            <Segmented value={s.pressureUnit} onChange={(v) => updateSettings({ pressureUnit: v })} options={[{ value: "hPa", label: "hPa" }, { value: "inHg", label: "inHg" }, { value: "mmHg", label: "mmHg" }]} />
          </Row>
          <Row label="Distance / visibility">
            <Segmented value={s.distanceUnit} onChange={(v) => updateSettings({ distanceUnit: v })} options={[{ value: "km", label: "Kilometres" }, { value: "mi", label: "Miles" }]} />
          </Row>
          <Row label="Time format">
            <Segmented value={s.timeFormat} onChange={(v) => updateSettings({ timeFormat: v })} options={[{ value: "12h", label: "12-hour" }, { value: "24h", label: "24-hour" }]} />
          </Row>
        </Section>

        <Section title="Appearance" icon={Palette}>
          <Row label="Accent colour" hint="Used for highlights, charts and glow effects.">
            <div className="flex gap-2.5">
              {(Object.keys(ACCENTS) as AccentKey[]).map((k) => (
                <button
                  key={k}
                  title={ACCENTS[k].label}
                  onClick={() => updateSettings({ accent: k })}
                  className={cn("flex h-8 w-8 items-center justify-center rounded-full border-2 transition-transform hover:scale-110", s.accent === k ? "border-white" : "border-transparent")}
                  style={{ background: ACCENTS[k].color }}
                >
                  {s.accent === k && <Check size={14} className="text-black/70" />}
                </button>
              ))}
            </div>
          </Row>
          <Row label="Animations" hint="Entrance effects, animated charts and ambient motion (powered by GSAP).">
            <Toggle checked={s.animations} onChange={(v) => updateSettings({ animations: v })} label="Animations" />
          </Row>
        </Section>

        <Section title="Notifications" icon={Bell}>
          <Row label="Severe weather" hint="Storms, extreme heat/cold, strong winds.">
            <Toggle checked={s.notifications.severe} onChange={(v) => notif("severe", v)} label="Severe" />
          </Row>
          <Row label="Rain & snow alerts" hint="Heads-up when precipitation is expected.">
            <Toggle checked={s.notifications.rain} onChange={(v) => notif("rain", v)} label="Rain" />
          </Row>
          <Row label="Daily summary">
            <Toggle checked={s.notifications.daily} onChange={(v) => notif("daily", v)} label="Daily" />
          </Row>
          <Row label="High UV index">
            <Toggle checked={s.notifications.uv} onChange={(v) => notif("uv", v)} label="UV" />
          </Row>
        </Section>

        <Section title="Data & API" icon={Database}>
          <Row label="Data source" hint={bundle.source === "live" ? "Current conditions use RapidAPI. Forecasts, air quality and map zones are simulated." : "Showing generated demo data."}>
            <Segmented
              value={s.useLive ? "live" : "demo"}
              onChange={(v) => {
                if (v === "live" && !s.apiKey.trim()) return toast("Save an API key first to enable live data.", "error");
                updateSettings({ useLive: v === "live" });
              }}
              options={[{ value: "demo", label: "Demo" }, { value: "live", label: "Live API" }]}
            />
          </Row>
          <div className="border-t border-white/[0.06] pt-3.5">
            <label className="mb-2 flex items-center gap-2 text-[13.5px] text-white/90">
              <KeyRound size={14} className="text-accent" /> RapidAPI key
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/30 px-3 py-2 focus-within:border-accent/50">
              <input
                type={show ? "text" : "password"}
                value={key}
                onChange={(e) => {
                  setKey(e.target.value);
                  setResult(null);
                }}
                placeholder="Paste your RapidAPI key…"
                spellCheck={false}
                autoComplete="off"
                className="flex-1 bg-transparent font-mono text-[13px] outline-none placeholder:text-white/30"
              />
              <button onClick={() => setShow((v) => !v)} aria-label="Show or hide key" className="text-white/50 hover:text-white">
                {show ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button onClick={test} disabled={testing} className="flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-xs hover:border-accent/60 hover:text-accent disabled:opacity-50">
                {testing ? <Loader2 size={13} className="animate-spin" /> : <Zap size={13} />} Test connection
              </button>
              <button onClick={save} className="rounded-full bg-accent px-5 py-2 text-xs font-medium text-[#1a1208] hover:brightness-110">
                Save key
              </button>
              <button onClick={() => { refresh(); }} className="rounded-full px-3 py-2 text-xs text-white/60 hover:text-white">Refresh data</button>
            </div>
            {result && (
              <div className={cn("mt-3 flex items-start gap-2 rounded-xl px-3 py-2.5 text-[12px]", result.ok ? "bg-emerald-400/10 text-emerald-200" : "bg-rose-400/10 text-rose-200")}>
                {result.ok ? <ShieldCheck size={14} className="mt-0.5" /> : <Zap size={14} className="mt-0.5" />}
                {result.message}
              </div>
            )}
            <p className="mt-3 text-[11px] leading-relaxed text-white/40">
              RapidAPI provides current conditions; longer forecasts and air-quality details are simulated. Requests run in this browser, so use a server-side proxy before deploying publicly. The key is stored in this browser's local storage. All API logic lives in <code className="text-white/60">src/api/</code>.
            </p>
          </div>
        </Section>

        <Section title="Data management" icon={Globe2} className="lg:col-span-2">
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => {
                clearWeatherCache();
                refresh();
              }}
              className="flex items-center gap-2 rounded-full border border-white/12 px-4 py-2 text-xs text-white/75 hover:border-accent/60 hover:text-accent"
            >
              <RotateCcw size={13} /> Clear weather cache
            </button>
            <button onClick={() => { clearFavorites(); toast("Favorites cleared", "ok"); }} className="flex items-center gap-2 rounded-full border border-white/12 px-4 py-2 text-xs text-white/75 hover:border-rose-400/50 hover:text-rose-300">
              <Trash2 size={13} /> Remove all favorites
            </button>
          </div>
        </Section>
      </div>
    </div>
  );
}
