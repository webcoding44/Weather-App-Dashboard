import { useRef } from "react";
import Hero from "../components/Hero";
import DayCards from "../components/DayCards";
import TempChart from "../components/TempChart";
import WeatherDetails from "../components/WeatherDetails";
import QuoteCard from "../components/QuoteCard";
import PopularLocations from "../components/PopularLocations";
import { usePageAnim } from "../hooks/useAnim";

export default function HomePage() {
  const ref = useRef<HTMLDivElement>(null);
  usePageAnim(ref);
  return (
    <div ref={ref}>
      <Hero />
      <DayCards />
      <div className="mt-5 grid gap-4 xl:grid-cols-[1.8fr_1fr_0.78fr]">
        <div data-anim className="min-w-0">
          <TempChart />
        </div>
        <div data-anim className="min-w-0">
          <WeatherDetails />
        </div>
        <div data-anim className="min-w-0 md:col-span-2 xl:col-span-1">
          <QuoteCard />
        </div>
      </div>
      <div className="mt-4">
        <PopularLocations />
      </div>
    </div>
  );
}
