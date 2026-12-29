import assert from "node:assert/strict";
import test from "node:test";
import {
  clockStart,
  conditions,
  decodeTrip,
  duration,
  emptyTrip,
  minutes,
  time,
  total,
} from "../src/data/demo.ts";

test("Zero fresh snow, depth and missing hours stay distinct", () => {
  assert.deepEqual(conditions(0, 490).report, {
    depth: 82,
    past: 0,
    twoDays: null,
    threeDays: null,
    next: 9,
  });
  assert.equal(conditions(1, 490).report.threeDays, 10);
  for (const bad of [null, NaN, -3, Infinity]) assert.equal(total([bad, 0], 2), null);
  assert.equal(total([1], 2), null);
});
test("Time windows expire independently on resume", () => {
  const start = clockStart(490, 0);
  assert.equal(minutes(start, 55 * 60_000), 545);
  assert.equal(conditions(0, 514).report.depth, 82);
  assert.equal(conditions(0, 515).report, null);
  assert.equal(conditions(0, 539).lift, "Open");
  for (const t of [0, 540, 545, 1441]) assert.equal(conditions(0, t).lift, "Unconfirmed");
  assert.equal(conditions(0, 1450).report, null);
});
test("The demo day never wraps back to current weather", () => {
  assert.equal(time(490), "08:10");
  assert.equal(time(1440), "End of demo");
  assert.equal(conditions(0, 490).daylight, duration(571));
  assert.equal(conditions(0, 1070).daylight, "0h 00m");
  assert.equal(conditions(0, 1450).daylight, null);
});
test("Only complete trip records can be restored", () => {
  const trip = emptyTrip(0, 0);
  assert.deepEqual(decodeTrip(JSON.stringify(trip)), trip);
  for (const value of [
    null,
    "broken",
    "{}",
    JSON.stringify({ ...trip, area: 7 }),
    JSON.stringify({ ...trip, checked: [1] }),
    JSON.stringify({ ...trip, point: 42 }),
  ]) {
    assert.equal(decodeTrip(value), null);
  }
});
