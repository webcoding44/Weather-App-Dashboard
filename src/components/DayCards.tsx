import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useApp } from "../context/AppContext";
import { CONDITION_LABEL, fmtDayShort, toTemp } from "../lib/format";
import WeatherIcon from "./WeatherIcon";
import { cn } from "../utils/cn";

export default function DayCards() {
  const { bundle, dayIndex, setDayIndex, settings } = useApp();
  const scroller = useRef<HTMLDivElement>(null);
  const scroll = (dir: number) => scroller.current?.scrollBy({ left: dir * 320, behavior: "smooth" });
  const u = settings.tempUnit;

  return (
    <div data-anim className="relative z-10 mt-9 flex items-center gap-3">
      <button
        onClick={() => scroll(-1)}
        aria-label="Previous days"
        className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/12 bg-black/30 text-white/70 transition-colors hover:border-accent/60 hover:text-white md:flex"
      >
        <ChevronLeft size={15} />
      </button>
      <div ref={scroller} className="no-scrollbar flex flex-1 gap-3 overflow-x-auto scroll-smooth py-1">
        {bundle.daily.map((d, i) => {
          const active = i === dayIndex;
          return (
            <button
              key={d.ts}
              onClick={() => setDayIndex(i)}
              className={cn(
                "group relative flex min-w-[138px] flex-1 items-center gap-3 rounded-2xl border px-4 py-4 text-left backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5",
                active
                  ? "border-accent/70 bg-accent/[0.07] shadow-[0_0_28px_-6px_var(--accent)]"
                  : "border-white/[0.08] bg-[#0a0f1a]/60 hover:border-white/20"
              )}
            >
              <WeatherIcon condition={d.condition} size={30} strokeWidth={1.3} className="shrink-0 transition-transform duration-300 group-hover:scale-110" />
              <div className="min-w-0">
                <div className="text-[14px] font-medium text-white">{fmtDayShort(d.ts, bundle.tz, i)}</div>
                <div className="truncate text-[10.5px] text-white/50">{CONDITION_LABEL[d.condition]}</div>
                <div className="mt-1.5 flex items-baseline gap-2">
                  <span className="text-[19px] font-medium text-white">{toTemp(d.high, u)}°</span>
                  <span className="text-[11px] text-white/45">{toTemp(d.low, u)}°</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
      <button
        onClick={() => scroll(1)}
        aria-label="Next days"
        className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/12 bg-black/30 text-white/70 transition-colors hover:border-accent/60 hover:text-white md:flex"
      >
        <ChevronRight size={15} />
      </button>
    </div>
  );
}
