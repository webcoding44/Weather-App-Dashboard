import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { AccentKey, City, PageId, Settings, WeatherAlert, WeatherBundle } from "../types";
import { DEFAULT_CITY, getCityById } from "../data/cities";
import { clearWeatherCache, getWeather, resolveLocation } from "../api/weatherService";
import { deriveAlerts } from "../lib/astro";

export const ACCENTS: Record<AccentKey, { label: string; color: string }> = {
  gold: { label: "Golden Hour", color: "#e8b974" },
  sky: { label: "Clear Sky", color: "#7cc4f5" },
  emerald: { label: "Aurora", color: "#5fd3a2" },
  rose: { label: "Twilight", color: "#f08fa6" },
  violet: { label: "Nebula", color: "#b69cf5" },
};

export const DEFAULT_SETTINGS: Settings = {
  tempUnit: "C",
  windUnit: "kmh",
  pressureUnit: "hPa",
  distanceUnit: "km",
  timeFormat: "12h",
  accent: "gold",
  animations: true,
  useLive: false,
  apiKey: "",
  notifications: { severe: true, daily: true, rain: true, uv: false },
};

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function usePersist<T>(key: string, initial: T) {
  const [v, setV] = useState<T>(() => load(key, initial));
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(v));
    } catch {
      /* ignore */
    }
  }, [key, v]);
  return [v, setV] as const;
}

const pageFromHash = (): PageId => {
  const h = window.location.hash.replace("#/", "").replace("#", "");
  return (["home", "forecast", "maps", "favorites", "settings"].includes(h) ? h : "home") as PageId;
};

interface Toast {
  id: number;
  msg: string;
  tone: "ok" | "error" | "info";
}

interface AppState {
  page: PageId;
  setPage: (p: PageId) => void;
  settings: Settings;
  updateSettings: (patch: Partial<Settings>) => void;
  resetSettings: () => void;
  city: City;
  setCity: (c: City) => void;
  bundle: WeatherBundle;
  loading: boolean;
  warning?: string;
  refresh: () => void;
  dayIndex: number;
  setDayIndex: (i: number) => void;
  favorites: City[];
  isFavorite: (id: string) => boolean;
  toggleFavorite: (c: City) => void;
  clearFavorites: () => void;
  alerts: WeatherAlert[];
  unread: number;
  markAllRead: () => void;
  readIds: string[];
  locateMe: () => void;
  recent: City[];
  pushRecent: (c: City) => void;
  toasts: Toast[];
  toast: (msg: string, tone?: Toast["tone"]) => void;
}

const Ctx = createContext<AppState | null>(null);

export function useApp() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useApp must be used inside <AppProvider>");
  return c;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = usePersist<Settings>("skyview.settings", DEFAULT_SETTINGS);
  const [favorites, setFavorites] = usePersist<City[]>("skyview.favorites", [
    getCityById("new-york")!,
    getCityById("tokyo")!,
    getCityById("paris")!,
  ]);
  const [recent, setRecent] = usePersist<City[]>("skyview.recent", []);
  const [city, setCityState] = usePersist<City>("skyview.city", DEFAULT_CITY);
  const [page, setPageState] = useState<PageId>(pageFromHash);
  const [bundle, setBundle] = useState<WeatherBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [warning, setWarning] = useState<string | undefined>();
  const [dayIndex, setDayIndex] = useState(0);
  const [tick, setTick] = useState(0);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastId = useRef(0);

  const s = settings;
  const merged = useMemo<Settings>(() => ({ ...DEFAULT_SETTINGS, ...s, notifications: { ...DEFAULT_SETTINGS.notifications, ...s.notifications } }), [s]);

  const toast = useCallback((msg: string, tone: Toast["tone"] = "info") => {
    const id = ++toastId.current;
    setToasts((t) => [...t, { id, msg, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3600);
  }, []);

  /* routing */
  useEffect(() => {
    const on = () => setPageState(pageFromHash());
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  const setPage = useCallback((p: PageId) => {
    window.location.hash = `#/${p}`;
    setPageState(p);
    window.scrollTo({ top: 0 });
  }, []);

  /* accent */
  useEffect(() => {
    document.documentElement.style.setProperty("--accent", ACCENTS[merged.accent].color);
  }, [merged.accent]);

  /* weather loading */
  const cfgKey = `${merged.useLive}|${merged.apiKey}`;
  useEffect(() => {
    let off = false;
    setLoading(true);
    getWeather(city, { useLive: merged.useLive, apiKey: merged.apiKey }, tick > 0)
      .then(({ bundle: b, warning: w }) => {
        if (off) return;
        setBundle(b);
        setWarning(w);
        setDayIndex(0);
        setLoading(false);
      })
      .catch(() => !off && setLoading(false));
    return () => {
      off = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city.id, cfgKey, tick]);

  const setCity = useCallback(
    (c: City) => {
      setCityState(c);
      setDayIndex(0);
    },
    [setCityState]
  );

  const pushRecent = useCallback(
    (c: City) => setRecent((r) => [c, ...r.filter((x) => x.id !== c.id)].slice(0, 5)),
    [setRecent]
  );

  const refresh = useCallback(() => {
    clearWeatherCache();
    setTick((t) => t + 1);
    toast("Refreshing weather…", "info");
  }, [toast]);

  const locateMe = useCallback(() => {
    if (!navigator.geolocation) return toast("Geolocation isn't supported by this browser.", "error");
    toast("Finding your location…", "info");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const c = await resolveLocation(pos.coords.latitude, pos.coords.longitude, { useLive: merged.useLive, apiKey: merged.apiKey });
        setCity(c);
        pushRecent(c);
        toast(`Location set to ${c.name}`, "ok");
      },
      () => toast("Couldn't access your location. Check browser permissions.", "error"),
      { timeout: 10000 }
    );
  }, [merged.useLive, merged.apiKey, setCity, pushRecent, toast]);

  const isFavorite = useCallback((id: string) => favorites.some((f) => f.id === id), [favorites]);
  const toggleFavorite = useCallback(
    (c: City) => {
      setFavorites((f) => {
        const has = f.some((x) => x.id === c.id);
        toast(has ? `${c.name} removed from favorites` : `${c.name} added to favorites`, has ? "info" : "ok");
        return has ? f.filter((x) => x.id !== c.id) : [...f, c];
      });
    },
    [setFavorites, toast]
  );
  const clearFavorites = useCallback(() => setFavorites([]), [setFavorites]);

  const updateSettings = useCallback((patch: Partial<Settings>) => setSettings((p) => ({ ...p, ...patch })), [setSettings]);
  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    toast("Settings restored to defaults", "ok");
  }, [setSettings, toast]);

  /* alerts */
  const alerts = useMemo(() => {
    if (!bundle) return [];
    const { alerts: _a, ...rest } = bundle;
    void _a;
    const n = merged.notifications;
    return deriveAlerts(rest, merged).filter((a) => {
      if (a.kind === "severe") return n.severe;
      if (a.kind === "daily") return n.daily;
      if (a.kind === "rain") return n.rain;
      if (a.kind === "uv") return n.uv;
      return true;
    });
  }, [bundle, merged]);
  const unread = alerts.filter((a) => !readIds.includes(`${bundle?.city.id}:${a.id}`)).length;
  const markAllRead = useCallback(() => setReadIds(alerts.map((a) => `${bundle?.city.id}:${a.id}`)), [alerts, bundle]);

  const value: AppState = {
    page,
    setPage,
    settings: merged,
    updateSettings,
    resetSettings,
    city,
    setCity,
    bundle: bundle as WeatherBundle,
    loading,
    warning,
    refresh,
    dayIndex,
    setDayIndex,
    favorites,
    isFavorite,
    toggleFavorite,
    clearFavorites,
    alerts,
    unread,
    markAllRead,
    readIds,
    locateMe,
    recent,
    pushRecent,
    toasts,
    toast,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
