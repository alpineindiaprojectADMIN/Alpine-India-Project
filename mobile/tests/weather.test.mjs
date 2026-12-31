import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {
  parsePair,
  parseWeather,
  forecastURL,
  duration,
  cm,
  indiaTime,
  bearing,
} from "../src/data/weather.ts";
import { decode, ids, resorts, satelliteURL } from "../src/data/resorts.ts";
import { instant, sample } from "./fixtures/forecast.mjs";
const parse = (d) => parseWeather(d, resorts.gulmarg, instant);

test("Seven India dates include every two-hour interval through midnight", () => {
  const input = sample();
  input.hourly.snowfall[168] = 10; // last hour of yesterday
  input.hourly.snowfall[169] = 1;
  input.hourly.snowfall[170] = 2;
  input.hourly.snowfall[192] = 4;
  input.hourly.snowfall[336] = 5;
  input.hourly.wind_speed_10m[169] = 19;
  input.hourly.wind_direction_10m[169] = 90;
  input.hourly.wind_gusts_10m[170] = 30;
  const { forecast, expires } = parse(input);
  assert.equal(forecast.length, 7);
  for (const d of forecast) {
    assert.equal(d.slots.length, 12);
    assert.equal(d.slots[0].from, "00:00");
    assert.equal(d.slots[11].until, "24:00");
    assert.equal(
      d.sun,
      d.slots.reduce((sum, w) => sum + w.sun, 0),
    );
    assert.equal(
      d.snow,
      d.slots.reduce((sum, w) => sum + w.snow, 0),
    );
  }
  const [first, second] = forecast;
  assert.equal(first.date, "2026-12-29");
  assert.equal(first.slots[0].snow, 3);
  assert.equal(first.slots[0].wind, 19);
  assert.equal(bearing(first.slots[0].direction), "E");
  assert.equal(first.slots[0].gust, 30);
  assert.equal(first.snow, 7);
  assert.equal(second.snow, 0);
  assert.equal(first.slots[11].snow, 4);
  assert.equal(forecast[6].date, "2027-01-04");
  assert.equal(forecast[6].slots[11].snow, 5);
  assert.equal(duration(first.sun), "6h 00m");
  assert.equal(duration(first.daylight), "10h 00m");
  assert.equal(indiaTime(expires), "2026-12-29T23:00");
});

test("Snow depth, new snow and missing readings stay distinct", () => {
  const d = sample();
  d.hourly.snowfall[150] = null;
  d.hourly.sunshine_duration[179] = null;
  d.hourly.wind_speed_10m[173] = null;
  const report = parse(d);
  assert.equal(report.depth, 82);
  assert.deepEqual(report.past, [0, null, null, null]);
  assert.equal(report.last, null);
  assert.equal(report.forecast[0].sun, null);
  assert.equal(report.forecast[0].slots[5].sun, null);
  assert.equal(report.forecast[0].wind, null);
  assert.equal(cm(0.01), "<0.1 cm");
  assert.equal(cm(null), "—");
  assert.equal(cm(0), "0 cm");
  assert.equal(duration(null), "—");
});

test("Reject shifted, stale, implausible or mismatched API responses", () => {
  for (const change of [
    (d) => (d.latitude = 30),
    (d) => (d.utc_offset_seconds = 0),
    (d) => (d.hourly_units.sunshine_duration = "h"),
    (d) => d.hourly.time.pop(),
    (d) => (d.hourly.snowfall[11] = -1),
    (d) => (d.hourly.sunshine_duration[11] = 3601),
    (d) => (d.daily.time[7] = "2026-12-28"),
    (d) => (d.daily.sunset[7] = "2026-12-29T06:45"),
    (d) => (d.hourly.wind_speed_10m[29] = Infinity),
    (d) => (d.elevation = 10),
  ]) {
    const d = sample();
    change(d);
    assert.throws(() => parse(d));
  }
  assert.throws(() => parseWeather(sample(), resorts.gulmarg, instant + 86400000));
});

test("Each resort uses a fixed forecast point and a satellite link", () => {
  const geo = JSON.parse(readFileSync("src/data/osm.json", "utf8"));
  for (const id of ids) {
    const point = resorts[id];
    const u = new URL(forecastURL(point));
    assert.equal(u.origin, "https://api.open-meteo.com");
    assert.equal(u.searchParams.get("latitude"), [point.lat, point.upper.lat].join(","));
    assert.equal(u.searchParams.get("longitude"), [point.lon, point.upper.lon].join(","));
    assert.equal(u.searchParams.get("forecast_days"), "8");
    assert.equal(new URL(satelliteURL(id)).searchParams.get("basemap"), "satellite");
    const items = geo.areas[id];
    assert(items.length);
    assert.deepEqual(items.find((x) => x.way === point.upper.way).points.at(-1), [
      point.upper.lon,
      point.upper.lat,
    ]);
    for (const item of items) {
      assert(item.way > 0 && item.points.length >= 2);
      for (const [x, y] of item.points) assert(Math.hypot(x - point.lon, y - point.lat) < 0.1);
    }
  }
  assert(geo.areas.solang.every((x) => x.kind !== "piste"));
  assert(geo.areas.gulmarg.some((x) => x.way === 1358174206));
});
test("Preferences restore only known resorts without duplicates", () => {
  assert.deepEqual(decode(null).favourites, []);
  assert.deepEqual(decode('{"selected":"auli","favourites":["auli","auli","solang"]}').favourites, [
    "auli",
    "solang",
  ]);
  assert.throws(() => decode("bad"));
  assert.throws(() => decode('{"selected":"x","favourites":[]}'));
});

test("Validate each altitude, shared grid cells, daily extremes and snow windows", () => {
  const lower = sample();
  const upper = sample();
  upper.location_id = 1;
  upper.elevation = 3953;
  upper.hourly.temperature_2m[168] = -14;
  upper.hourly.temperature_2m[191] = 2;
  upper.hourly.temperature_2m[192] = 9;
  upper.hourly.snowfall[190] = 50;
  for (const i of [196, 202, 214, 238]) upper.hourly.snowfall[i] = 1;
  const parseBoth = () => parsePair([lower, upper], resorts.gulmarg, instant);
  const pair = parseBoth();
  assert.equal(pair.upper.elevation, 3953);
  assert.equal(pair.upper.grid, pair.resort.grid);
  assert.equal(pair.upper.forecast[0].low, -14);
  assert.equal(pair.upper.forecast[0].high, 2);
  assert.equal(pair.upper.forecast[0].code, 2);
  assert.equal(pair.resort.forecast[0].high, -4);
  assert.deepEqual(
    pair.upper.accumulation.map((w) => w.snow),
    [1, 2, 3, 4],
  );
  upper.hourly.temperature_2m[177] = null;
  upper.hourly.snowfall[201] = null;
  upper.daily_units.weather_code = "wrong";
  const missing = parseBoth().upper;
  assert.equal(missing.forecast[0].low, null);
  assert.equal(missing.forecast[0].high, null);
  assert.equal(missing.forecast[0].code, null);
  assert.deepEqual(
    missing.accumulation.map((w) => w.snow),
    [1, null, null, null],
  );
  assert.throws(() => parsePair([upper, lower], resorts.gulmarg, instant));
  upper.elevation = lower.elevation;
  assert.equal(parseBoth().upper, undefined);
  upper.elevation = 3953;
  upper.latitude = 20;
  assert.equal(parseBoth().upper, undefined);
  assert.equal(parseBoth().resort.depth, 82);
});

test("Rider preferences preserve older favourites and discard invalid or unexpected fields", () => {
  const previous = { selected: "gulmarg", favourites: ["solang"] };
  const rider = { nickname: "Glacier", sport: "Both", home: "auli" };
  const restore = value => decode(JSON.stringify({ ...previous, rider: value }));
  assert.deepEqual(restore(undefined), previous);
  assert.deepEqual(restore({ ...rider, nickname: " Glacier ", other: true }), { ...previous, rider });
  for (const invalid of [null, { sport: "x" }, { home: "x" }, { nickname: " " },
    { nickname: "a".repeat(25) }, { nickname: "a\nb" }, { nickname: 3 }]) {
    assert.deepEqual(restore(invalid && { ...rider, ...invalid }), previous);
  }
});
