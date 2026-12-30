// Open-Meteo timestamps are local wall times. Work on a fixed IST clock even on phones abroad.
const HOUR = 3600000;
const offset = HOUR * 5.5;
const history = 7 * 24;
const days = 7;
const length = history + (days + 1) * 24; // the midnight after day seven closes its last interval
type Point = { lat: number; lon: number };
type Pair = Point & { upper: Point };
type Value = number | null;
const measures = {
  temperature_2m: ["°C", -100, 100],
  sunshine_duration: ["s", 0, 3600],
  wind_speed_10m: ["km/h", 0, 500],
  wind_gusts_10m: ["km/h", 0, 500],
  wind_direction_10m: ["°", 0, 360],
  snowfall: ["cm", 0, 1000],
  snow_depth: ["m", 0, 100],
} as const;
type Field = keyof typeof measures;
const fields = Object.keys(measures) as Field[];
type ResponseData = {
  location_id?: number;
  latitude: number;
  longitude: number;
  elevation: number;
  utc_offset_seconds: number;
  hourly_units: Record<string, string>;
  hourly: Record<Field, Value[]> & { time: string[] };
  daily_units: Record<string, string>;
  daily: { weather_code?: Value[]; time: string[]; sunrise: string[]; sunset: string[] };
};

export function forecastURL(p: Pair) {
  return (
    "https://api.open-meteo.com/v1/forecast?latitude=" +
    [p.lat, p.upper.lat].join(",") +
    "&longitude=" +
    [p.lon, p.upper.lon].join(",") +
    "&timezone=Asia%2FKolkata&past_days=7&forecast_days=8&hourly=" +
    fields.join(",") +
    "&daily=sunrise,sunset,weather_code"
  );
}
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 16);
export const indiaTime = (now: number) => iso(now + offset);
export const dateLabel = (date: string) =>
  new Date(date + "T00:00:00Z").toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
export function duration(s: Value) {
  if (s === null) return "—";
  const m = Math.round(s / 60);
  if (s > 0 && !m) return "<1m";
  return m < 60 ? m + "m" : Math.floor(m / 60) + "h " + String(m % 60).padStart(2, "0") + "m";
}
export function cm(n: Value) {
  if (n === null) return "—";
  return (n > 0 && n < 0.1 ? "<0.1" : Number(n.toFixed(1))) + " cm";
}
export const altitude = (metres: number) => metres.toLocaleString("en-GB") + " m";
export const degrees = (n: Value) => (n === null ? "—" : Math.round(n) + "°");
export const speed = (n: Value) => (n === null ? "—" : String(Math.round(n)));
export const bearing = (n: Value) =>
  n === null ? "" : ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(n / 45) % 8];

function combine(values: Value[], peak = false) {
  if (!values.length || values.some((v) => v === null)) return null;
  const nums = values as number[];
  return peak ? Math.max(...nums) : nums.reduce((a, b) => a + b, 0);
}

function validate(d: ResponseData, p: Point, begin: number) {
  if (
    d?.utc_offset_seconds !== 19800 ||
    ![d.latitude, d.longitude, d.elevation].every(Number.isFinite) ||
    Math.hypot(d.latitude - p.lat, d.longitude - p.lon) > 0.15 ||
    d.elevation < 1500 ||
    d.elevation > 4000
  )
    throw Error("Wrong forecast area");
  if (
    d.hourly_units?.time !== "iso8601" ||
    !Array.isArray(d.hourly?.time) ||
    d.hourly.time.length !== length ||
    d.hourly.time.some((t, i) => t !== iso(begin + i * HOUR))
  )
    throw Error("Unexpected hourly window");
  for (const field of fields) {
    const [unit, min, max] = measures[field];
    const values = d.hourly[field];
    if (
      d.hourly_units[field] !== unit ||
      !Array.isArray(values) ||
      values.length !== length ||
      values.some((n) => n !== null && (!Number.isFinite(n) || n < min || n > max))
    )
      throw Error("Invalid " + field);
  }
  if (
    !Array.isArray(d.daily?.time) ||
    d.daily.time.length !== length / 24 ||
    d.daily.time.some((t, i) => t !== iso(begin + i * 24 * HOUR).slice(0, 10))
  )
    throw Error("Wrong dates");
  for (const field of ["sunrise", "sunset"] as const) {
    if (
      d.daily_units?.[field] !== "iso8601" ||
      !Array.isArray(d.daily[field]) ||
      d.daily[field].length !== length / 24 ||
      d.daily[field].some(
        (t, i) =>
          typeof t !== "string" ||
          t.slice(0, 10) !== d.daily.time[i] ||
          !/^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d$/.test(t),
      )
    )
      throw Error("Invalid solar time");
  }
}

export function parseWeather(input: unknown, p: Point, now: number) {
  const local = now + offset;
  const begin = Math.floor(local / (24 * HOUR)) * 24 * HOUR - history * HOUR;
  const d = input as ResponseData;
  validate(d, p, begin);
  const h = d.hourly;
  const hour = Math.floor((local - begin) / HOUR);
  const through = hour + 1;
  // Sunshine, snowfall and gusts describe the preceding hour. For 22–24 include 23:00 and the next midnight.
  function window(start: number, n: number) {
    const end = start + n;
    const preceding = (field: Field) => h[field].slice(start + 1, end + 1);
    return {
      snow: combine(preceding("snowfall")),
      sun: combine(preceding("sunshine_duration")),
      gust: combine(preceding("wind_gusts_10m"), true),
      wind: combine(h.wind_speed_10m.slice(start, end), true),
    };
  }
  if (fields.every((field) => h[field].slice(hour, hour + 24).every((n) => n === null)))
    throw Error("No forecast data");
  const forecast = Array.from({ length: days }, (_, i) => {
    const index = 7 + i;
    const start = index * 24;
    const rise = d.daily.sunrise[index],
      set = d.daily.sunset[index];
    if (set <= rise) throw Error("Sunset before sunrise");
    const daylight = (Date.parse(set + "Z") - Date.parse(rise + "Z")) / 1000;
    const slots = Array.from({ length: 12 }, (_, j) => {
      const slot = start + j * 2;
      const speeds = h.wind_speed_10m;
      const peak = (speeds[slot + 1] ?? -1) > (speeds[slot] ?? -1) ? slot + 1 : slot;
      return {
        from: h.time[slot].slice(11),
        until: j === 11 ? "24:00" : h.time[slot + 2].slice(11),
        ...window(slot, 2),
        temp: h.temperature_2m[slot],
        direction: h.wind_direction_10m[peak],
      };
    });
    const temps = h.temperature_2m.slice(start, start + 24);
    const complete = temps.every((temp): temp is number => temp !== null);
    const codes = d.daily.weather_code;
    const code =
      d.daily_units?.weather_code === "wmo code" && Array.isArray(codes) && codes.length === length / 24
        ? codes[index]
        : null;
    return {
      high: complete ? Math.max(...temps) : null,
      low: complete ? Math.min(...temps) : null,
      code: Number.isInteger(code) ? code : null,
      date: d.daily.time[index],
      rise: rise.slice(11),
      set: set.slice(11),
      daylight,
      ...window(start, 24),
      slots,
    };
  });
  const snow = h.snowfall;
  let last: string | null = "None in 7 days";
  for (let i = hour; i > hour - history; i--) {
    if (snow[i] === null) {
      last = null;
      break;
    }
    if ((snow[i] ?? 0) > 0) {
      last = dateLabel(h.time[i].slice(0, 10)) + " · " + h.time[i].slice(11);
      break;
    }
  }
  const depth = h.snow_depth[hour];
  const temps = h.temperature_2m.slice(hour, hour + 24);
  return {
    forecast,
    received: now,
    expires: Math.min(now + HOUR / 2, begin + through * HOUR - offset),
    grid: [d.latitude, d.longitude].join(","),
    elevation: Math.round(d.elevation),
    temperature: h.temperature_2m[hour],
    wind: h.wind_speed_10m[hour],
    depth: depth === null ? null : depth * 100,
    last,
    accumulation: [6, 12, 24, 48].map((hours) => ({ hours, snow: window(hour, hours).snow })),
    next: window(hour, 24).snow,
    gust: window(hour, 24).gust,
    low: temps.every((t): t is number => t !== null) ? Math.min(...temps) : null,
    past: [24, 48, 72, 168].map((n) => combine(snow.slice(through - n, through))),
    asOf: h.time[hour].slice(11),
  };
}
export type Report = ReturnType<typeof parseWeather>;
export type ForecastPair = { resort: Report; upper?: Report };

export function parsePair(input: unknown, area: Pair, now: number): ForecastPair {
  // A single response is usable only for the original resort query.
  const [first, second] = Array.isArray(input) ? input : [input];
  if ((first?.location_id ?? 0) !== 0 || (Array.isArray(input) && input.length > 2))
    throw Error("Unexpected forecast order");
  const resort = parseWeather(first, area, now);
  if (second?.location_id === 1) {
    try {
      const upper = parseWeather(second, area.upper, now);
      if (upper.elevation > resort.elevation) return { resort, upper };
    } catch {
      // A missing or invalid upper series must not erase the verified resort series.
    }
  }
  return { resort };
}
