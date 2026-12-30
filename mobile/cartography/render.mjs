// Build a north-up local equirectangular grid. Never stretch a UTM scene to a latitude/longitude box.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import proj4 from "proj4";
import sharp from "sharp";
import { contours } from "d3-contour";
const metadata = {};
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const read = (name) => JSON.parse(readFileSync(name + ".json"));
const palette = [
  [1200, 47, 94, 79],
  [2250, 76, 123, 99],
  [2600, 106, 148, 110],
  [2800, 153, 175, 128],
  [3000, 190, 194, 151],
  [3200, 216, 205, 172],
  [3400, 193, 183, 164],
  [3650, 182, 185, 186],
  [3950, 222, 230, 232],
  [4200, 252, 253, 255],
  [5000, 255, 255, 255],
];
function tint(z) {
  const i = clamp(
    palette.findIndex((p) => p[0] >= z),
    1,
    palette.length - 1,
  );
  const a = palette[i - 1],
    b = palette[i];
  return [1, 2, 3].map((k) => mix(a[k], b[k], (z - a[0]) / (b[0] - a[0])));
}
function sampler(spec, bytes, isSatellite) {
  const {
    ox,
    oy,
    rx,
    ry,
    bounds: [left, top, right, bottom],
    lon,
    lat,
    dx,
    dy,
    zone,
    channels,
  } = spec;
  const data = isSatellite ? bytes : new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4);
  const project = proj4("EPSG:4326", "+proj=utm +zone=" + zone + " +datum=WGS84 +units=m +no_defs");
  return (u, v) => {
    const point = [lon + dx * (u - 0.5), lat - dy * (v - 0.5)];
    const [x, y] = isSatellite ? project.forward(point) : point;
    const px = (x - ox) / rx - left - (isSatellite ? 0.5 : 0),
      py = (y - oy) / ry - top - (isSatellite ? 0.5 : 0);
    const i = Math.floor(px),
      j = Math.floor(py);
    if (i < 0 || j < 0 || i + 1 >= right - left || j + 1 >= bottom - top)
      throw Error("Outside prepared window");
    const pos = (j * (right - left) + i) * channels,
      step = (right - left) * channels;
    const channel = (k) =>
      mix(
        mix(data[pos + k], data[pos + k + channels], px - i),
        mix(data[pos + step + k], data[pos + step + k + channels], px - i),
        py - j,
      );
    return isSatellite ? [0, 1, 2].map(channel) : channel(0);
  };
}
for (const id of ["gulmarg", "auli", "solang"]) {
  const dem = read(id + "-dem"),
    sat = read(id + "-sat");
  const { lon, lat, dx, dy, width, scene, urls } = dem;
  const ground = readFileSync(id + "-dem.bin"),
    imagery = readFileSync(id + "-sat.bin");
  const z = sampler(dem, ground, false),
    rgb = sampler(sat, imagery, true);
  const size = 1080;
  const base = Buffer.alloc(size * size * 3);
  // Smooth at the native data scale for readable contours. Shade at two distances.
  const field = Array.from({ length: 271 * 271 }, (_, i) =>
    z(((i % 271) + 0.5) / 271, (Math.floor(i / 271) + 0.5) / 271),
  );
  const lines = contours()
    .size([271, 271])
    .thresholds(Array.from({ length: 34 }, (_, i) => 1000 + 100 * i))(field);
  const paths = lines
    .map((line) => {
      const d = line.coordinates
        .flatMap((rings) =>
          rings.map(
            (points) =>
              "M" + points.map((p) => p.map((n) => ((n * size) / 271).toFixed(1)).join(",")).join("L") + "Z",
          ),
        )
        .join("");
      const major = line.value % 500 === 0;
      return d
        ? '<path d="' +
            d +
            '" stroke-width="' +
            (major ? 2.2 : 1.1) +
            '" opacity="' +
            (major ? 0.56 : 0.35) +
            '"/>'
        : "";
    })
    .join("");
  const contour = Buffer.from(
    '<svg width="' +
      size +
      '" height="' +
      size +
      '" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="#373e39">' +
      paths +
      "</svg>",
  );
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size,
        v = (y + 0.5) / size;
      const grad = (a, b) =>
        (0.68 * (z(u + a / width, v + b / width) - z(u - a / width, v - b / width))) / 42 +
        (0.32 * (z(u + (3 * a) / width, v + (3 * b) / width) - z(u - (3 * a) / width, v - (3 * b) / width))) /
          126;
      const east = grad(21, 0),
        south = grad(0, 21);
      const light = (0.62 * east + 0.52 * south + 0.58) / Math.hypot(1, east, south);
      const colour = tint(z(u, v));
      for (let k = 0; k < 3; k++)
        base[(y * size + x) * 3 + k] = clamp(
          Math.round(colour[k] * (0.65 + 0.73 * light) + [0, 7, 15][k] * (1 - light)),
          0,
          255,
        );
    }
  const route = id + "-terrain.jpg";
  await sharp(base, { raw: { width: size, height: size, channels: 3 } })
    .blur(1.25)
    .composite([{ input: contour }])
    .jpeg({ quality: 90 })
    .toFile(route);
  const n = Math.ceil(width / 10);
  const image = Buffer.alloc(n * n * 3);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const channels = rgb((x + 0.5) / n, (y + 0.5) / n);
      for (let k = 0; k < 3; k++)
        image[(y * n + x) * 3 + k] = clamp(Math.round(255 * (channels[k] / 255) ** 0.76), 0, 255);
    }
  await sharp(image, { raw: { width: n, height: n, channels: 3 } })
    .jpeg({ quality: 91 })
    .toFile(id + "-satellite.jpg");
  const grid = Array.from({ length: 101 }, (_, y) =>
    Array.from({ length: 101 }, (_, x) => Math.round(z(x / 100, y / 100))),
  );
  metadata[id] = {
    lon,
    lat,
    dx,
    dy,
    width,
    scene,
    urls,
    sha256: [ground, imagery].map((b) => createHash("sha256").update(b).digest("hex")),
    grid,
  };
  await sharp(route)
    .resize(450)
    .toFile(id + "-preview.jpg");
  console.log(id, Math.min(...grid.flat()), Math.max(...grid.flat()));
}
writeFileSync("terrain.json", JSON.stringify(metadata, null, 0) + "\n");
