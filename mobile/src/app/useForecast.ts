import { useEffect, useRef, useState } from "react";
import { signal } from "../data/metrics";
import { ids, resorts, type ResortID } from "../data/resorts";
import { forecastURL, parsePair, type ForecastPair } from "../data/weather";
import { clearWeather, options, restoreWeather, saveOptions, storeWeather, type Options } from "../data/weatherStore";

const defaults = () => Object.fromEntries(ids.map(id => [id, options(id)])) as Record<ResortID, Options>;

export function useForecast(id: ResortID, now: number, visible: boolean, offline: boolean) {
  const [reports, setReports] = useState(restoreWeather);
  const [settings, setSettings] = useState(defaults);
  const [levels, setLevels] = useState<Partial<Record<ResortID, boolean>>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const retryAfter = useRef<Partial<Record<ResortID, number>>>({});
  const active = useRef<AbortController | null>(null);
  const attempts = useRef<Partial<Record<ResortID, number>>>({});
  const current = settings[id];
  const [storageError, setStorageError] = useState("");
  function configure(value: Options) {
    setSettings(prev => ({ ...prev, [id]: value }));
    try {
      saveOptions(id, value);
      setStorageError("");
    } catch { setStorageError("Settings apply to this session only."); }
  }
  function resetWeather() {
    active.current?.abort();
    active.current = null;
    setLoading(false);
    clearWeather();
    setSettings(defaults());
    setLevels({});
    setReports({});
    attempts.current = {};
    retryAfter.current = {};
    setStorageError("");
    setError("");
  }
  useEffect(() => {
    setError("");
    setLoading(false);
    return () => {
      active.current?.abort();
      active.current = null;
    };
  }, [id]);

  async function request(auto = false) {
    const time = Date.now();
    if (offline || active.current) return;
    if (auto && time < (retryAfter.current[id] ?? 0)) return;
    const ago = time - (attempts.current[id] ?? 0);
    if (ago >= 0 && ago < 5000) {
      if (!auto) setError("Please wait a few seconds before refreshing.");
      return;
    }
    if (!auto) void signal("forecast");
    attempts.current[id] = time;
    const point = resorts[id];
    const task = new AbortController();
    active.current = task;
    const timeout = setTimeout(() => task.abort(), 12000);
    setLoading(true);
    setError("");
    try {
      const result = await fetch(forecastURL(point), {
        signal: task.signal, credentials: "omit", cache: "no-store",
      });
      if (!result.ok) throw Error("Unavailable");
      const input = await result.json();
      const received = Date.now();
      const pair = parsePair(input, point, received);
      if (active.current !== task || task.signal.aborted) return;
      delete retryAfter.current[id];
      setReports(prev => ({ ...prev, [id]: pair }));
      try { storeWeather(id, input, received); }
      catch { setError("Forecast available now. Couldn’t save it offline."); }
    } catch {
      if (active.current === task) {
        delete attempts.current[id];
        retryAfter.current[id] = Date.now() + 300000;
        setError("Could not verify the " + point.name + " forecast. Check your connection and retry.");
      }
    } finally {
      clearTimeout(timeout);
      if (active.current === task) {
        active.current = null;
        setLoading(false);
      }
    }
  }
  function available(area: ResortID): ForecastPair | undefined {
    const pair = reports[area];
    return pair && now < pair.resort.expires ? pair : undefined;
  }
  const pair = available(id);
  const previous = reports[id];
  const expired = !!previous && !pair;
  const saved = expired && now - previous.resort.received < 86400000 ? previous : undefined;
  const upper = !!levels[id] && !!pair?.upper;
  const report = upper ? pair?.upper : pair?.resort;
  const selectUpper = (value: boolean) => setLevels(prev => ({ ...prev, [id]: value }));
  useEffect(() => {
    if (current.auto && visible && !offline && !pair && !loading) void request(true);
  }, [id, current.auto, visible, offline, now, pair, loading]);
  return { pair, report, upper, selectUpper, available, expired, saved, current, configure, resetWeather,
    load: () => void request(), loading, error: error || storageError };
}
