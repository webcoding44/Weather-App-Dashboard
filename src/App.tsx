import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { AlertTriangle, Sun } from "lucide-react";
import { AppProvider, useApp } from "./context/AppContext";
import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import { Toasts } from "./components/ui";
import HomePage from "./pages/HomePage";
import ForecastPage from "./pages/ForecastPage";
import MapsPage from "./pages/MapsPage";
import FavoritesPage from "./pages/FavoritesPage";
import SettingsPage from "./pages/SettingsPage";
import heroImg from "./assets/hero.jpg";

function Splash() {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const tw = gsap.to(ref.current, { rotate: 360, duration: 6, repeat: -1, ease: "none" });
    return () => {
      tw.kill();
    };
  }, []);
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#060a12]">
      <div ref={ref} className="text-accent">
        <Sun size={44} strokeWidth={1.1} />
      </div>
      <div className="font-serif text-xl tracking-[0.35em]">SKYVIEW</div>
      <div className="text-[10px] tracking-[0.3em] text-white/40">LOADING THE SKY…</div>
    </div>
  );
}

function HeroBackdrop() {
  const img = useRef<HTMLImageElement>(null);
  const { settings } = useApp();
  useLayoutEffect(() => {
    if (!settings.animations || !img.current) return;
    const tw = gsap.fromTo(img.current, { scale: 1.02 }, { scale: 1.1, duration: 24, yoyo: true, repeat: -1, ease: "sine.inOut" });
    return () => {
      tw.kill();
    };
  }, [settings.animations]);
  const mask = "linear-gradient(to right, transparent 0%, rgba(0,0,0,.55) 30%, #000 62%), linear-gradient(to bottom, #000 55%, transparent 100%)";
  return (
    <div
      className="pointer-events-none absolute top-0 right-0 h-[640px] w-full overflow-hidden lg:w-[82%]"
      style={{ WebkitMaskImage: mask, maskImage: mask, WebkitMaskComposite: "source-in", maskComposite: "intersect" }}
    >
      <img ref={img} src={heroImg} alt="" className="h-full w-full origin-[70%_30%] object-cover object-[70%_30%] opacity-90" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#060a12]/70 via-transparent to-transparent" />
    </div>
  );
}

function Shell() {
  const { bundle, page, loading, warning } = useApp();
  const mainRef = useRef<HTMLElement>(null);

  if (!bundle) return <Splash />;

  return (
    <div className="min-h-screen bg-[#060a12] text-white">
      <Sidebar />
      <main ref={mainRef} className="relative min-h-screen px-4 pt-5 pb-28 sm:px-6 lg:ml-[216px] lg:px-8 lg:pb-8">
        {page === "home" ? (
          <HeroBackdrop />
        ) : (
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[360px] bg-[radial-gradient(ellipse_at_80%_0%,color-mix(in_oklab,var(--accent)_14%,transparent),transparent_65%)]" />
        )}
        <div className={`pointer-events-none absolute top-0 right-0 left-0 z-50 h-0.5 overflow-hidden transition-opacity ${loading ? "opacity-100" : "opacity-0"}`}>
          <div className="h-full w-1/3 animate-[slide_1.1s_ease-in-out_infinite] bg-accent" />
        </div>
        <Topbar />
        {warning && (
          <div className="relative z-20 mt-4 flex items-center gap-2 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-2.5 text-[12.5px] text-amber-200">
            <AlertTriangle size={15} /> {warning}
          </div>
        )}
        <div key={page} className="relative z-10">
          {page === "home" && <HomePage />}
          {page === "forecast" && <ForecastPage />}
          {page === "maps" && <MapsPage />}
          {page === "favorites" && <FavoritesPage />}
          {page === "settings" && <SettingsPage />}
        </div>
      </main>
      <Toasts />
      <style>{`@keyframes slide{0%{transform:translateX(-100%)}100%{transform:translateX(300%)}}`}</style>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
