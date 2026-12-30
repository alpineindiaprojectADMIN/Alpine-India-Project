import type { Report } from "./weather";

export const thresholds = {
  fresh: [1, 5, 10, 20, 30],
  snow: [1, 5, 10, 20, 30],
  gust: [30, 50, 70, 90],
  cold: [0, -5, -10, -15, -20],
  morning: [6, 7, 8, 9],
};
export type Rule = keyof typeof thresholds;
export const keys = Object.keys(thresholds) as Rule[];
export type Rules = Record<Rule, number | null> & { upper: boolean };
export const empty: Rules = { fresh: null, snow: null, gust: null, cold: null, morning: null, upper: false };
export function valid(value: unknown): value is Rules {
  const r = value as Rules;
  return typeof r?.upper === "boolean" && Object.keys(r).length === keys.length + 1 &&
    keys.every(k => r[k] === null || thresholds[k].includes(r[k] as number));
}

export type Snapshot = Pick<Report, "past" | "next" | "gust" | "low" | "expires" | "received" | "temperature" | "depth" | "asOf">;
export function evaluate(rules: Rules, r: Snapshot | undefined, now: number) {
  const matches: string[] = [];
  const missing: string[] = [];
  if (!r || now < r.received || now >= r.expires) return { matches, missing, active: false };
  const check = (key: Rule, label: string, value: number | null, unit: string) => {
    const limit = rules[key];
    if (limit === null) return;
    if (value === null) missing.push(label);
    else if (key === "cold" ? value <= limit : value >= limit)
      matches.push(label + " " + Number(value.toFixed(1)) + unit);
  };
  check("fresh", "Snow past 24 h", r.past[0], " cm");
  check("snow", "Snow next 24 h", r.next, " cm");
  check("gust", "Gusts next 24 h", r.gust, " km/h");
  check("cold", "Low next 24 h", r.low, "°C");
  return { matches, missing, active: true };
}

export function summary(r: Snapshot) {
  const parts = [];
  if (r.temperature !== null) parts.push(Math.round(r.temperature) + "°C");
  if (r.past[0] !== null) parts.push(Number(r.past[0].toFixed(1)) + " cm past 24 h");
  if (r.next !== null) parts.push(Number(r.next.toFixed(1)) + " cm next 24 h");
  if (r.gust !== null) parts.push("Gusts to " + Math.round(r.gust) + " km/h");
  return parts.join(" · ");
}
