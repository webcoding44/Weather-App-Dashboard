import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import gsap from "gsap";
import { Check, Info, X, AlertCircle, type LucideIcon } from "lucide-react";
import { cn } from "../utils/cn";
import type { City } from "../types";
import { useApp } from "../context/AppContext";

export function Panel({
  title,
  icon: Icon,
  right,
  children,
  className,
  bodyClass,
  ...rest
}: {
  title?: string;
  icon?: LucideIcon;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClass?: string;
} & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <section {...(rest as object)} className={cn("glass rounded-2xl p-5", className)}>
      {(title || right) && (
        <header className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {Icon && <Icon size={16} className="text-accent" strokeWidth={1.7} />}
            <h3 className="text-[15px] font-medium text-white/90">{title}</h3>
          </div>
          {right}
        </header>
      )}
      <div className={bodyClass}>{children}</div>
    </section>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  small,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  small?: boolean;
}) {
  return (
    <div className="inline-flex rounded-full border border-white/10 bg-black/30 p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-full font-medium transition-colors",
            small ? "px-3 py-1 text-[11px]" : "px-4 py-1.5 text-xs",
            value === o.value ? "bg-white/15 text-white shadow-inner" : "text-white/55 hover:text-white"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn("relative h-6 w-11 shrink-0 rounded-full border transition-colors", checked ? "border-accent/60 bg-accent/30" : "border-white/15 bg-white/5")}
    >
      <span className={cn("absolute top-0.5 h-4.5 w-4.5 rounded-full transition-all", checked ? "left-[22px] bg-accent" : "left-0.5 bg-white/60")} style={{ width: 18, height: 18 }} />
    </button>
  );
}

const GRADS = [
  ["#3a5a8c", "#1a2744"],
  ["#8c5a3a", "#3a2214"],
  ["#4a7a6e", "#17302b"],
  ["#7a4a7a", "#2b1730"],
  ["#6e6a3a", "#2b2914"],
  ["#3a7a8c", "#14303a"],
];

export function CityAvatar({ city, size = 44, className }: { city: City; size?: number; className?: string }) {
  const [broken, setBroken] = useState(false);
  const g = GRADS[Math.abs([...city.id].reduce((a, c) => a + c.charCodeAt(0), 0)) % GRADS.length];
  if (city.image && !broken) {
    return (
      <img
        src={city.image}
        alt={city.name}
        onError={() => setBroken(true)}
        loading="lazy"
        style={{ width: size, height: size }}
        className={cn("shrink-0 rounded-full border border-white/15 object-cover", className)}
      />
    );
  }
  return (
    <div
      style={{ width: size, height: size, background: `linear-gradient(135deg, ${g[0]}, ${g[1]})`, fontSize: size * 0.38 }}
      className={cn("flex shrink-0 items-center justify-center rounded-full border border-white/15 font-serif text-white/85", className)}
    >
      {city.name.charAt(0)}
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const { settings } = useApp();
  useLayoutEffect(() => {
    if (!open || !ref.current || !settings.animations) return;
    const ctx = gsap.context(() => {
      gsap.from("[data-backdrop]", { opacity: 0, duration: 0.3 });
      gsap.from("[data-dialog]", { opacity: 0, y: 30, scale: 0.96, duration: 0.45, ease: "power3.out" });
    }, ref);
    return () => ctx.revert();
  }, [open, settings.animations]);

  if (!open) return null;
  return (
    <div ref={ref} className="fixed inset-0 z-[80] flex items-center justify-center p-4" onKeyDown={(e) => e.key === "Escape" && onClose()}>
      <div data-backdrop className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div data-dialog className={cn("glass-solid relative flex max-h-[86vh] w-full flex-col rounded-3xl", wide ? "max-w-3xl" : "max-w-lg")}>
        <div className="flex items-center justify-between border-b border-white/8 px-6 py-4">
          <h2 className="font-serif text-xl">{title}</h2>
          <button onClick={onClose} className="rounded-full p-1.5 text-white/60 hover:bg-white/10 hover:text-white" aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
}

export function Toasts() {
  const { toasts } = useApp();
  return (
    <div className="pointer-events-none fixed bottom-20 right-4 z-[90] flex flex-col gap-2 lg:bottom-6 lg:right-6">
      {toasts.map((t) => (
        <ToastItem key={t.id} msg={t.msg} tone={t.tone} />
      ))}
    </div>
  );
}

function ToastItem({ msg, tone }: { msg: string; tone: "ok" | "error" | "info" }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const tween = gsap.fromTo(ref.current, { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: 0.4, ease: "power3.out" });
    return () => {
      tween.kill();
    };
  }, []);
  const Icon = tone === "ok" ? Check : tone === "error" ? AlertCircle : Info;
  return (
    <div ref={ref} className="glass-solid pointer-events-auto flex max-w-xs items-center gap-3 rounded-xl px-4 py-3 text-sm">
      <Icon size={16} className={tone === "ok" ? "text-emerald-300" : tone === "error" ? "text-rose-300" : "text-accent"} />
      <span className="text-white/90">{msg}</span>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-xl bg-white/5", className)} />;
}
