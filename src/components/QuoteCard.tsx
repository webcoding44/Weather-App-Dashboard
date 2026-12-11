import { useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import quoteImg from "../assets/quote.jpg";
import { useApp } from "../context/AppContext";
import type { Condition } from "../types";

const QUOTES: Record<string, string[]> = {
  good: ["The best view comes after the storm.", "Every day is a new forecast.", "Chase the light wherever it falls."],
  rain: ["Life isn't about waiting for the storm to pass.", "Rain is just the sky's way of dreaming.", "After rain comes the brightest green."],
  snow: ["Silence has a sound when snow falls.", "Winter is the time for quiet wonder."],
  night: ["Look up — the night sky is a different weather.", "Even the darkest night will end."],
  cloud: ["Behind every cloud, the sun is waiting.", "Cloudy skies make the best sunsets."],
};
const group = (c: Condition) => (c === "sunny" || c === "partly-cloudy" ? "good" : c === "light-rain" || c === "rain" || c === "storm" ? "rain" : c === "snow" ? "snow" : c === "clear-night" ? "night" : "cloud");
const MOOD = (c: Condition) => (c === "sunny" || c === "partly-cloudy" ? ["GOOD WEATHER", "GOOD MOOD"] : c === "storm" || c === "rain" || c === "light-rain" ? ["COZY WEATHER", "CALM MOOD"] : ["SOFT WEATHER", "QUIET MOOD"]);

export default function QuoteCard() {
  const { bundle, settings } = useApp();
  const cond = bundle.current.condition;
  const list = QUOTES[group(cond)];
  const [i, setI] = useState(0);
  const textRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [m1, m2] = MOOD(cond);

  useLayoutEffect(() => {
    if (!settings.animations || !imgRef.current) return;
    const tw = gsap.to(imgRef.current, { scale: 1.12, duration: 14, yoyo: true, repeat: -1, ease: "sine.inOut" });
    return () => {
      tw.kill();
    };
  }, [settings.animations]);

  const next = () => {
    const apply = () => setI((n) => (n + 1) % list.length);
    if (!settings.animations || !textRef.current) return apply();
    gsap.to(textRef.current, { opacity: 0, y: -8, duration: 0.25, onComplete: () => { apply(); gsap.fromTo(textRef.current, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.4 }); } });
  };

  return (
    <button onClick={next} title="Click for another quote" className="group relative h-full min-h-[300px] w-full overflow-hidden rounded-2xl border border-white/10 text-left">
      <img ref={imgRef} src={quoteImg} alt="" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#050912]/95 via-[#050912]/45 to-[#050912]/10" />
      <div className="relative flex h-full flex-col justify-end p-6">
        <div className="text-[9px] tracking-[0.3em] text-white/70">
          {m1}
          <br />
          {m2}
        </div>
        <div ref={textRef} className="mt-4 font-serif text-[21px] leading-snug text-white">
          “{list[i % list.length]}”
        </div>
        <div className="mt-4 h-px w-7 bg-accent transition-all duration-500 group-hover:w-14" />
      </div>
    </button>
  );
}
