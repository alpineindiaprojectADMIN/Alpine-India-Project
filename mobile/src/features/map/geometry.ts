export type Grid = { lon: number; lat: number; width: number; dx: number; dy: number; grid: number[][] };
export type Point = [number, number];
export type Camera = { u: number; v: number; zoom: number };
export const home: Camera = { u: 0.5, v: 0.5, zoom: 1 };
export const limit = (n: number, low: number, high: number) => Math.max(low, Math.min(n, high));

// Map metres are approximated locally. Both rasters and the screen overlays share this exact projection.
export function project(g: Grid, [lon, lat]: number[]): Point {
  return [0.5 + (lon - g.lon) / g.dx, 0.5 - (lat - g.lat) / g.dy];
}
export const inside = ([u, v]: Point) => u >= 0 && v >= 0 && u <= 1 && v <= 1;
export function heightAt(g: Grid, p: Point) {
  if (!inside(p)) return null;
  const n = g.grid.length - 1;
  const x = p[0] * n,
    y = p[1] * n,
    i = Math.min(n - 1, Math.floor(x)),
    j = Math.min(n - 1, Math.floor(y));
  const row = (k: number) => g.grid[k][i] * (1 - (x - i)) + g.grid[k][i + 1] * (x - i);
  return Math.round((row(j) * (1 - (y - j)) + row(j + 1) * (y - j)) / 10) * 10;
}
export function camera(c: Camera, w: number, h: number) {
  const zoom = limit(c.zoom, 1, 8);
  const size = Math.max(w, h) * zoom;
  const x = w / size / 2,
    y = h / size / 2;
  return { u: limit(c.u, x, 1 - x), v: limit(c.v, y, 1 - y), zoom };
}
export function frame(input: Camera, w: number, h: number) {
  const c = camera(input, w, h);
  const size = Math.max(w, h) * c.zoom;
  const left = w / 2 - c.u * size,
    top = h / 2 - c.v * size;
  const screen = ([u, v]: Point): Point => [left + u * size, top + v * size];
  const world = ([x, y]: Point): Point => [(x - left) / size, (y - top) / size];
  // Retain the same geographic point under the fingers as their centre and distance change.
  function move(from: Point, to: Point, factor: number) {
    const [u, v] = world(from);
    const zoom = limit(c.zoom * factor, 1, 8);
    const d = Math.max(w, h) * zoom;
    return camera({ u: u + (w / 2 - to[0]) / d, v: v + (h / 2 - to[1]) / d, zoom }, w, h);
  }
  return { size, left, top, screen, world, move };
}
export function fit(points: Point[], w: number, h: number) {
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1]);
  const x = Math.min(...xs),
    y = Math.min(...ys),
    dx = Math.max(...xs) - x,
    dy = Math.max(...ys) - y;
  return camera(
    { u: x + dx / 2, v: y + dy / 2, zoom: (0.62 * Math.min(w / dx, h / dy)) / Math.max(w, h) },
    w,
    h,
  );
}
export function distance([x, y]: Point, [x0, y0]: Point, [x1, y1]: Point) {
  const dx = x1 - x0,
    dy = y1 - y0;
  const t = limit(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(x - x0 - t * dx, y - y0 - t * dy);
}
