const hour = 3600000;
export const instant = Date.parse("2026-12-29T22:40:00+05:30");
const first = Date.UTC(2026, 11, 22);
const repeat = (value) => Array(360).fill(value);
const time = (i) => new Date(first + i * hour).toISOString().slice(0, 16);
export function sample(lat = 34.054, lon = 74.382) {
  const days = Array.from({ length: 15 }, (_, i) => time(i * 24).slice(0, 10));
  const hourly = {
    time: Array.from({ length: 360 }, (_, i) => time(i)),
    temperature_2m: repeat(-4),
    wind_speed_10m: repeat(12),
    wind_direction_10m: repeat(315),
    wind_gusts_10m: repeat(24),
    snow_depth: repeat(0.82),
    snowfall: repeat(0),
    sunshine_duration: Array.from({ length: 360 }, (_, i) => (i % 24 >= 9 && i % 24 <= 14 ? 3600 : 0)),
  };
  return {
    latitude: lat,
    longitude: lon,
    elevation: 2650,
    utc_offset_seconds: 19800,
    hourly,
    hourly_units: {
      time: "iso8601",
      temperature_2m: "°C",
      wind_speed_10m: "km/h",
      wind_direction_10m: "°",
      wind_gusts_10m: "km/h",
      snow_depth: "m",
      snowfall: "cm",
      sunshine_duration: "s",
    },
    daily_units: { weather_code: "wmo code", time: "iso8601", sunrise: "iso8601", sunset: "iso8601" },
    daily: {
      weather_code: days.map(() => 2),
      time: days,
      sunrise: days.map((x) => x + "T07:30"),
      sunset: days.map((x) => x + "T17:30"),
    },
  };
}
