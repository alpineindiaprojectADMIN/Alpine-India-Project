import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import {
  camera,
  distance,
  fit,
  frame,
  heightAt,
  home,
  inside,
  project,
} from "../src/features/map/geometry.ts";
import { resorts, ids } from "../src/data/resorts.ts";

const terrain = JSON.parse(readFileSync("src/data/terrain.json"));
const features = JSON.parse(readFileSync("src/data/osm.json")).areas;

test("all reviewed geometry and both forecast points fall inside the terrain grids", () => {
  let bytes = 0;
  for (const id of ids) {
    const g = terrain[id];
    assert.equal(g.grid.length, 101);
    assert(
      g.grid.every(
        (row) => row.length === 101 && row.every((x) => Number.isInteger(x) && x >= 1000 && x < 5000),
      ),
    );
    assert.deepEqual(project(g, [g.lon, g.lat]), [0.5, 0.5]);
    assert.equal(heightAt(g, [0.5, -1]), null);
    const all = features[id].flatMap((f) => f.points);
    for (const end of [resorts[id], resorts[id].upper]) all.push([end.lon, end.lat]);
    for (const p of all) assert(inside(project(g, p)));
    assert.match(g.scene, /^S2[AB]_\w+_2024\d{4}_0_L2A$/);
    for (const layer of ["terrain", "satellite"]) {
      const name = "assets/maps/" + id + "-" + layer + ".jpg";
      const image = readFileSync(name);
      assert.equal(image.readUInt16BE(), 0xffd8);
      bytes += statSync(name).size;
    }
  }
  assert(bytes < 1500000);
});

test("zoom, pinch and panning preserve the same point and keep the map within bounds", () => {
  for (const [w, h] of [
    [300, 300],
    [320, 430],
    [530, 350],
  ]) {
    const before = frame(home, w, h);
    const after = frame(before.move([w * 0.4, h * 0.45], [w * 0.44, h * 0.4], 2), w, h);
    const [x, y] = after.screen(before.world([w * 0.4, h * 0.45]));
    assert(Math.abs(x - w * 0.44) < 0.001 && Math.abs(y - h * 0.4) < 0.001);
    const edge = camera({ u: 10, v: -12, zoom: 20 }, w, h);
    assert.equal(edge.zoom, 8);
    const bounded = frame(edge, w, h);
    assert(inside(bounded.world([0, 0])));
    assert(inside(bounded.world([w, h])));
    for (const id of ids)
      for (const f of features[id]) {
        const points = f.points.map((p) => project(terrain[id], p));
        const map = frame(fit(points, w, h), w, h);
        for (const p of points) {
          const [a, b] = map.screen(p);
          assert(a >= 0 && a <= w && b >= 0 && b <= h);
        }
      }
  }
  assert.equal(distance([50, 5], [0, 0], [100, 0]), 5);
  assert.equal(distance([12, 4], [0, 0], [9, 0]), 5);
});
