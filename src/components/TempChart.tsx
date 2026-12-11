import { useLayoutEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { Thermometer } from "lucide-react";
import { useApp } from "../context/AppContext";
import { DAY_SHORT, MONTH_SHORT, fmtDayLong, fmtHour, localDate, toTemp } from "../lib/format";
import { Panel } from "./ui";

type Mode = "today" | "week" | "month";
interface Pt {
  label: string;
  value: number;
  title: string;
  sub?: string;
}

function smoothPath(p: { x: number; y: number }[]) {
  if (p.length < 2) return "";
  let d = `M${p[0].x},${p[0].y}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] ?? p[i];
    const p1 = p[i];
    const p2 = p[i + 1];
    const p3 = p[i + 2] ?? p2;
    d += ` C${p1.x + (p2.x - p0.x) / 6},${p1.y + (p2.y - p0.y) / 6} ${p2.x - (p3.x - p1.x) / 6},${p2.y - (p3.y - p1.y) / 6} ${p2.x},${p2.y}`;
  }
  return d;
}

export default function TempChart() {
  const { bundle, dayIndex, settings } = useApp();
  const [mode, setMode] = useState<Mode>("today");
  const [hover, setHover] = useState<number | null>(null);
  const [w, setW] = useState(600);
  const wrap = useRef<HTMLDivElement>(null);
  const line = useRef<SVGPathElement>(null);
  const area = useRef<SVGPathElement>(null);
  const dots = useRef<SVGGElement>(null);
  const u = settings.tempUnit;
  const H = 220;
  const pad = { l: 40, r: 18, t: 14, b: 30 };

  useLayoutEffect(() => {
    if (!wrap.current) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, e.contentRect.width)));
    ro.observe(wrap.current);
    return () => ro.disconnect();
  }, []);

  const pts: Pt[] = useMemo(() => {
    if (mode === "today") {
      return bundle.hourlyByDay[dayIndex]
        .filter((h) => h.hour % 3 === 0)
        .map((h) => ({ label: fmtHour(h.ts, bundle.tz, "12h"), value: toTemp(h.temp, u), title: fmtHour(h.ts, bundle.tz, settings.timeFormat), sub: `Feels ${toTemp(h.feelsLike, u)}° · ${h.precip}% rain` }));
    }
    if (mode === "week") {
      return bundle.daily.map((d, i) => ({
        label: i === 0 ? "Today" : DAY_SHORT[localDate(d.ts, bundle.tz).getUTCDay()],
        value: toTemp((d.high + d.low) / 2, u),
        title: fmtDayLong(d.ts, bundle.tz),
        sub: `H ${toTemp(d.high, u)}° · L ${toTemp(d.low, u)}°`,
      }));
    }
    return bundle.monthly.map((m) => {
      const d = localDate(m.ts, bundle.tz);
      return { label: `${d.getUTCDate()} ${MONTH_SHORT[d.getUTCMonth()]}`, value: toTemp(m.mean, u), title: `${fmtDayLong(m.ts, bundle.tz)}, ${d.getUTCDate()} ${MONTH_SHORT[d.getUTCMonth()]}`, sub: `H ${toTemp(m.high, u)}° · L ${toTemp(m.low, u)}°` };
    });
  }, [mode, bundle, dayIndex, u, settings.timeFormat]);

  const vals = pts.map((p) => p.value);
  const step = u === "F" ? 10 : 5;
  const yMin = Math.floor((Math.min(...vals) - 1) / step) * step;
  let yMax = Math.ceil((Math.max(...vals) + 1) / step) * step;
  if (yMax - yMin < step * 3) yMax = yMin + step * 3;
  const iw = w - pad.l - pad.r;
  const ih = H - pad.t - pad.b;
  const xy = pts.map((p, i) => ({ x: pad.l + (i / (pts.length - 1)) * iw, y: pad.t + (1 - (p.value - yMin) / (yMax - yMin)) * ih }));
  const d = smoothPath(xy);
  const areaD = d + ` L${xy[xy.length - 1].x},${pad.t + ih} L${xy[0].x},${pad.t + ih} Z`;
  const ticks: number[] = [];
  for (let t = yMin; t <= yMax; t += step) ticks.push(t);
  const labelEvery = pts.length > 12 ? Math.ceil(pts.length / Math.max(3, Math.floor(iw / 70))) : 1;
  const showDots = pts.length <= 8;

  const animKey = `${mode}|${dayIndex}|${bundle.city.id}|${u}`;
  useLayoutEffect(() => {
    if (!settings.animations || !line.current || !area.current) return;
    const len = line.current.getTotalLength();
    const ctx = gsap.context(() => {
      gsap.fromTo(line.current, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 1.3, ease: "power2.inOut", onComplete: () => { line.current?.removeAttribute("stroke-dasharray"); } });
      gsap.fromTo(area.current, { opacity: 0 }, { opacity: 1, duration: 1.2, delay: 0.25 });
      if (dots.current) gsap.fromTo(dots.current.children, { opacity: 0, scale: 0, transformOrigin: "center" }, { opacity: 1, scale: 1, duration: 0.4, stagger: 0.09, delay: 0.4, ease: "back.out(2)" });
    });
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animKey]);

  const onMove = (e: React.MouseEvent<SVGRectElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - r.left;
    setHover(Math.max(0, Math.min(pts.length - 1, Math.round((x / r.width) * (pts.length - 1)))));
  };

  const hp = hover !== null ? { p: pts[hover], c: xy[hover] } : null;

  return (
    <Panel
      title="Temperature Trend"
      icon={Thermometer}
      right={
        <div className="flex rounded-full border border-white/10 bg-black/30 p-0.5">
          {(["today", "week", "month"] as Mode[]).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`rounded-full px-3.5 py-1 text-[11px] capitalize transition-colors ${mode === m ? "bg-white/15 text-white" : "text-white/55 hover:text-white"}`}
            >
              {m}
            </button>
          ))}
        </div>
      }
      className="h-full"
    >
      <div ref={wrap} className="relative">
        <svg width={w} height={H} className="block overflow-visible">
          <defs>
            <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" style={{ stopColor: "var(--accent)", stopOpacity: 0.55 }} />
              <stop offset="100%" style={{ stopColor: "var(--accent)", stopOpacity: 0.02 }} />
            </linearGradient>
            <filter id="glow" x="-20%" y="-50%" width="140%" height="200%">
              <feGaussianBlur stdDeviation="3" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          {ticks.map((t) => {
            const y = pad.t + (1 - (t - yMin) / (yMax - yMin)) * ih;
            return (
              <g key={t}>
                <line x1={pad.l} x2={w - pad.r} y1={y} y2={y} stroke="rgba(255,255,255,0.07)" strokeDasharray="2 5" />
                <text x={pad.l - 10} y={y + 3.5} textAnchor="end" fontSize="10" fill="rgba(255,255,255,0.5)">
                  {t}°
                </text>
              </g>
            );
          })}
          {pts.map((p, i) =>
            i % labelEvery === 0 ? (
              <text key={i} x={xy[i].x} y={H - 8} textAnchor="middle" fontSize="10" fill="rgba(255,255,255,0.5)">
                {p.label}
              </text>
            ) : null
          )}
          <path ref={area} d={areaD} fill="url(#areaGrad)" />
          <path ref={line} d={d} fill="none" strokeWidth="2.2" strokeLinecap="round" filter="url(#glow)" style={{ stroke: "var(--accent)" }} />
          <g ref={dots}>
            {showDots &&
              xy.map((c, i) => (
                <circle key={i} cx={c.x} cy={c.y} r="3.2" fill="#fff6e6" style={{ stroke: "var(--accent)" }} strokeWidth="1.5" />
              ))}
          </g>
          {hp && (
            <g pointerEvents="none">
              <line x1={hp.c.x} x2={hp.c.x} y1={pad.t} y2={pad.t + ih} stroke="rgba(255,255,255,0.25)" strokeDasharray="3 4" />
              <circle cx={hp.c.x} cy={hp.c.y} r="9" style={{ fill: "var(--accent)" }} opacity="0.2" />
              <circle cx={hp.c.x} cy={hp.c.y} r="4.5" fill="#fff" style={{ stroke: "var(--accent)" }} strokeWidth="2" />
            </g>
          )}
          <rect x={pad.l} y={pad.t} width={iw} height={ih} fill="transparent" onMouseMove={onMove} onMouseLeave={() => setHover(null)} />
        </svg>
        {hp && (
          <div
            className="glass-solid pointer-events-none absolute z-10 rounded-xl px-3 py-2 text-xs whitespace-nowrap"
            style={{ left: Math.min(Math.max(hp.c.x, 70), w - 90), top: Math.max(hp.c.y - 66, 0), transform: "translateX(-50%)" }}
          >
            <div className="text-[10px] text-white/50">{hp.p.title}</div>
            <div className="font-serif text-lg leading-tight text-accent">{hp.p.value}°</div>
            {hp.p.sub && <div className="text-[10px] text-white/55">{hp.p.sub}</div>}
          </div>
        )}
      </div>
    </Panel>
  );
}
