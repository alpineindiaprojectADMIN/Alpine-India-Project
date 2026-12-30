import { ids, resorts, type ResortID } from "./resorts";
import { parsePair, type ForecastPair } from "./weather";
import { valid, empty, type Rules } from "./alerts";
import { read, write, forget } from "./storage";

const cache = (id: ResortID) => "aip.weather.v2." + id;
const settings = (id: ResortID) => "aip.rules.v2." + id;
export type Options = { rules: Rules; auto: boolean };
export function options(id: ResortID): Options {
  try {
    const data = JSON.parse(read(settings(id)) || "null");
    if (valid(data?.rules) && typeof data.auto === "boolean") return data;
  } catch { /* Locked storage. */ }
  return { rules: empty, auto: false };
}
export function saveOptions(id: ResortID, value: Options) {
  write(settings(id), JSON.stringify(value));
}
export function restoreWeather() {
  const stored: Partial<Record<ResortID, ForecastPair>> = {};
  for (const id of ids) {
    try {
      const item = JSON.parse(read(cache(id)) || "null");
      if (!item) continue;
      const age = Date.now() - item.time;
      if (!Number.isSafeInteger(item.time) || age < 0 || age >= 86400000) {
        forget(cache(id));
        continue;
      }
      // Validate the entire response against its original retrieval day, including across midnight.
      stored[id] = parsePair(item.input, resorts[id], item.time);
    } catch { /* A corrupt entry must not prevent another resort from opening. */ }
  }
  return stored;
}
export function storeWeather(id: ResortID, input: unknown, time: number) {
  write(cache(id), JSON.stringify({ input, time }));
}
export function clearWeather() {
  for (const id of ids) {
    forget(cache(id));
    forget(settings(id));
  }
}
