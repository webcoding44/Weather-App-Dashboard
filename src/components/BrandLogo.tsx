import { useId } from "react";

type BrandLogoProps = {
  variant: "header" | "sidebar";
};

export function BrandMark({ size = 38 }: { size?: number }) {
  const gradientId = `skyview-gold-${useId().replace(/:/g, "")}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient id={gradientId} x1="10" y1="8" x2="38" y2="40" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F5D49C" />
          <stop offset="1" stopColor="#D69B50" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="15" fill="#111A29" stroke="white" strokeOpacity=".12" />
      <g data-rays stroke={`url(#${gradientId})`} strokeWidth="1.5" strokeLinecap="round">
        <path d="M24 8v3M24 25v3M12 19h3M33 19h3M15.5 10.5l2.2 2.2M30.3 23.3l2.2 2.2M32.5 10.5l-2.2 2.2M17.7 23.3l-2.2 2.2" />
      </g>
      <circle cx="24" cy="19" r="5.3" fill={`url(#${gradientId})`} />
      <path d="M9 29.5c4.2-2.1 8.8-3.1 15-3.1s10.8 1 15 3.1" stroke={`url(#${gradientId})`} strokeWidth="1.7" strokeLinecap="round" />
      <path d="M10 34c4.2-1.6 8.8-2.4 14-2.4s9.8.8 14 2.4M13 38c3.4-1 7-1.5 11-1.5s7.6.5 11 1.5" stroke="white" strokeOpacity=".55" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

export default function BrandLogo({ variant }: BrandLogoProps) {
  const sidebar = variant === "sidebar";

  return (
    <div role="img" aria-label="SkyView" className={`flex items-center ${sidebar ? "flex-col gap-2" : "min-w-0 gap-2.5"}`}>
      <BrandMark size={sidebar ? 42 : 36} />
      <div className={sidebar ? "text-center" : "hidden min-w-0 sm:block"}>
        <div className={`font-serif tracking-[0.2em] text-white ${sidebar ? "text-[19px] tracking-[0.32em]" : "text-[14px]"}`}>
          SKYVIEW
        </div>
        {sidebar && <div className="mt-1.5 text-[7.5px] tracking-[0.34em] text-white/45">WEATHER REIMAGINED</div>}
      </div>
    </div>
  );
}
