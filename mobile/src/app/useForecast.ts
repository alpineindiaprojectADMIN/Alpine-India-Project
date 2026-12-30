import { useEffect, useRef, useState } from "react";
import { signal } from "../data/metrics";
import { resorts, type ResortID } from "../data/resorts";
import { forecastURL, parsePair, type ForecastPair } from "../data/weather";

export function useForecast(id: ResortID, now: number) {
  const [reports, setReports] = useState<Partial<Record<ResortID, ForecastPair>>>({});
  const [levels, setLevels] = useState<Partial<Record<ResortID, boolean>>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const active = useRef<AbortController | null>(null);

  useEffect(() => {
    setError("");
    setLoading(false);
    return () => {
      active.current?.abort();
      active.current = null;
    };
  }, [id]);

  async function load() {
    void signal("forecast");
    const point = resorts[id];
    active.current?.abort();
    const task = new AbortController();
    active.current = task;
    const timeout = setTimeout(() => task.abort(), 12000);
    setLoading(true);
    setError("");
    try {
      const result = await fetch(forecastURL(point), { signal: task.signal, credentials: "omit" });
      if (!result.ok) throw Error("Unavailable");
      const report = parsePair(await result.json(), point, Date.now());
      if (active.current === task && !task.signal.aborted) setReports((prev) => ({ ...prev, [id]: report }));
    } catch {
      if (active.current === task)
        setError("Could not verify the " + point.name + " forecast. Check your connection and retry.");
    } finally {
      clearTimeout(timeout);
      if (active.current === task) {
        active.current = null;
        setLoading(false);
      }
    }
  }
  function available(area: ResortID) {
    const pair = reports[area];
    return pair && now < pair.resort.expires ? pair : undefined;
  }
  const pair = available(id);
  const expired = !!reports[id] && !pair;
  const upper = !!levels[id] && !!pair?.upper;
  const report = upper ? pair?.upper : pair?.resort;
  const selectUpper = (value: boolean) => setLevels((prev) => ({ ...prev, [id]: value }));
  return { pair, report, upper, selectUpper, available, expired, load, loading, error };
}
