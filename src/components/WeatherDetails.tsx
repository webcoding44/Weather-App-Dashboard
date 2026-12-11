import { Droplets, Eye, Gauge, Sun, Thermometer, Wind, Info } from "lucide-react";
import { useApp } from "../context/AppContext";
import { WIND_LABEL, toDistance, toPressure, toTemp, toWind, uvLabel } from "../lib/format";
import { Panel } from "./ui";

export default function WeatherDetails() {
  const { bundle, settings: s, dayIndex } = useApp();
  const c = bundle.current;
  const d = bundle.daily[dayIndex];
  const today = dayIndex === 0;

  const rows = [
    { icon: Thermometer, label: "Feels Like", value: `${toTemp(c.feelsLike, s.tempUnit)}°` },
    { icon: Droplets, label: "Humidity", value: `${today ? c.humidity : d.humidity}%` },
    { icon: Wind, label: "Wind Speed", value: `${toWind(today ? c.wind : d.wind, s.windUnit)} ${WIND_LABEL[s.windUnit]}` },
    { icon: Sun, label: "UV Index", value: `${today ? c.uv : d.uv} (${uvLabel(today ? c.uv : d.uv)})` },
    { icon: Eye, label: "Visibility", value: `${toDistance(c.visibility, s.distanceUnit)} ${s.distanceUnit}` },
    { icon: Gauge, label: "Pressure", value: `${toPressure(c.pressure, s.pressureUnit)} ${s.pressureUnit}` },
  ];

  return (
    <Panel title="Weather Details" icon={Info} className="h-full">
      <ul className="flex flex-col">
        {rows.map((r, i) => (
          <li key={r.label} className={`flex items-center justify-between py-[11px] text-[13px] ${i ? "border-t border-white/[0.05]" : ""}`}>
            <span className="flex items-center gap-3 text-white/65">
              <r.icon size={15} strokeWidth={1.5} className="text-accent/90" />
              {r.label}
            </span>
            <span className="font-medium text-white">{r.value}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
