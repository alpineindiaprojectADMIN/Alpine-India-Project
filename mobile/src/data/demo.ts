// Synthetic values for the offline comparison. No real place, GPS or live weather.
export const areas = [
  {
    name: "Example Ridge",
    elevation: "2,650 m",
    point: "Blue Sign",
    lift: "Ridge chair",
    depth: 0.82,
    temperature: -6,
    wind: 14,
    sunset: 1061,
    sunrise: 452,
    next: 9,
  },
  {
    name: "Cedar Bowl",
    elevation: "2,180 m",
    point: "Cedar gate",
    lift: "Cedar chair",
    depth: 0.54,
    temperature: -3,
    wind: 8,
    sunset: 1075,
    sunrise: 445,
    next: 4,
  },
] as const;

export type AreaID = 0 | 1;
export const packing = ["Helmet and goggles", "Gloves and spare layer", "Water and a snack", "Charged phone"];
export type Trip = {
  area: AreaID;
  point: string;
  note: string;
  checked: boolean[];
  savedAt: number;
  clockStart: number;
};
export const key = "aip.demo.trip.v1";
export const freshTime = 490; // 08:10 IST
export const expiredTime = 545;
export function clockStart(minute: number, now = Date.now()) {
  return now - minute * 60_000;
}
export function minutes(start: number, now = Date.now()) {
  return Math.floor((now - start) / 60_000);
}
export function time(minute: number) {
  if (minute < 0 || minute >= 1440) return "End of demo";
  return [Math.floor(minute / 60), minute % 60].map((n) => String(n).padStart(2, "0")).join(":");
}
export function duration(n: number) {
  return Math.floor(n / 60) + "h " + String(n % 60).padStart(2, "0") + "m";
}

export function total(hours: (number | null)[], count: number) {
  if (count < 1 || hours.length < count) return null;
  let sum = 0;
  for (const n of hours.slice(-count)) {
    if (n === null || !Number.isFinite(n) || n < 0) return null;
    sum += n;
  }
  return Math.round(sum * 10) / 10;
}

export function conditions(id: AreaID, minute: number) {
  const area = areas[id];
  const hourly: (number | null)[] = Array(72).fill(0);
  if (id === 0) hourly[38] = null;
  else {
    hourly[16] = 7;
    hourly[64] = 3;
  }
  const current = minute >= 485 && minute < 515;
  return {
    lift: minute >= 450 && minute < 540 ? "Open" : "Unconfirmed",
    report: current
      ? {
          depth: Math.round(area.depth * 100),
          past: total(hourly, 24),
          twoDays: total(hourly, 48),
          threeDays: total(hourly, 72),
          next: area.next,
        }
      : null,
    daylight:
      minute < 0 || minute >= 1440
        ? null
        : duration(Math.max(0, area.sunset - Math.max(area.sunrise, minute))),
  };
}

export function emptyTrip(area: AreaID, start: number): Trip {
  return {
    area,
    clockStart: start,
    point: areas[area].point,
    note: "",
    checked: packing.map(() => false),
    savedAt: 0,
  };
}

export function decodeTrip(raw: string | null): Trip | null {
  if (!raw) return null;
  try {
    const t = JSON.parse(raw);
    if (
      !t ||
      (t.area !== 0 && t.area !== 1) ||
      typeof t.point !== "string" ||
      t.point.length > 60 ||
      typeof t.note !== "string" ||
      t.note.length > 80 ||
      !Array.isArray(t.checked) ||
      t.checked.length !== packing.length ||
      !t.checked.every((v: unknown) => typeof v === "boolean") ||
      !Number.isSafeInteger(t.clockStart) ||
      !Number.isSafeInteger(t.savedAt) ||
      !Number.isFinite(new Date(t.savedAt).getTime())
    )
      return null;
    return t;
  } catch {
    return null;
  }
}
