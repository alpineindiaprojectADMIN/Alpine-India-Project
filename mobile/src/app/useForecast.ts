import { useEffect, useRef, useState } from "react";
import { resorts, type ResortID } from "../data/resorts";
import { forecastURL, parseWeather, type Report } from "../data/weather";

export function useForecast(id: ResortID, now: number) {
  const [reports, setReports] = useState<Partial<Record<ResortID, Report>>>({});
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
      const report = parseWeather(await result.json(), point, Date.now());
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
  const current = reports[id];
  const expired = !!current && now >= current.expires;
  return { report: expired ? undefined : current, expired, load, loading, error };
}
