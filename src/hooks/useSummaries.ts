import { useEffect, useState } from "react";
import type { City, Summary } from "../types";
import { getSummary } from "../api/weatherService";
import { useApp } from "../context/AppContext";

/** Loads a light-weight weather summary for a list of cities (cached by the service). */
export function useSummaries(cities: City[]) {
  const { settings } = useApp();
  const [map, setMap] = useState<Record<string, Summary>>({});
  const key = cities.map((c) => c.id).join("|") + `#${settings.useLive}#${settings.apiKey}`;

  useEffect(() => {
    let off = false;
    cities.forEach((c) => {
      getSummary(c, { useLive: settings.useLive, apiKey: settings.apiKey }).then((s) => {
        if (!off) setMap((m) => ({ ...m, [c.id]: s }));
      });
    });
    return () => {
      off = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return map;
}
