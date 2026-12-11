import { Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Moon, Sun, type LucideIcon } from "lucide-react";
import type { Condition } from "../types";
import { cn } from "../utils/cn";

const MAP: Record<Condition, { Icon: LucideIcon; cls: string }> = {
  sunny: { Icon: Sun, cls: "text-amber-300 drop-shadow-[0_0_10px_rgba(252,211,77,0.55)]" },
  "clear-night": { Icon: Moon, cls: "text-indigo-200 drop-shadow-[0_0_8px_rgba(165,180,252,0.45)]" },
  "partly-cloudy": { Icon: CloudSun, cls: "text-amber-200 drop-shadow-[0_0_8px_rgba(252,211,77,0.35)]" },
  cloudy: { Icon: Cloud, cls: "text-slate-300" },
  fog: { Icon: CloudFog, cls: "text-slate-400" },
  "light-rain": { Icon: CloudDrizzle, cls: "text-sky-300" },
  rain: { Icon: CloudRain, cls: "text-sky-400" },
  storm: { Icon: CloudLightning, cls: "text-violet-300 drop-shadow-[0_0_8px_rgba(196,181,253,0.45)]" },
  snow: { Icon: CloudSnow, cls: "text-sky-100" },
};

export default function WeatherIcon({
  condition,
  size = 24,
  className,
  strokeWidth = 1.6,
}: {
  condition: Condition;
  size?: number;
  className?: string;
  strokeWidth?: number;
}) {
  const { Icon, cls } = MAP[condition];
  return <Icon size={size} strokeWidth={strokeWidth} className={cn(cls, className)} />;
}
