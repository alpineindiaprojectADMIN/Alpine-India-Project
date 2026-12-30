import { fromUrl } from "geotiff";
import proj4 from "proj4";
import { writeFileSync } from "node:fs";
const areas = {
  gulmarg: [74.367, 34.035, 7400, "S2A_43SDT_20241026_0_L2A"],
  auli: [79.562, 30.539, 6400, "S2A_44RLU_20241116_0_L2A"],
  solang: [77.151, 32.314, 4100, "S2A_43SFR_20241119_0_L2A"],
};
for (const [id, [lon, lat, width, scene]] of Object.entries(areas)) {
  const dx = width / 111320 / Math.cos((lat * Math.PI) / 180),
    dy = width / 111320;
  const [, grid, date] = scene.split("_");
  const zone = Number(grid.slice(0, 2));
  const sat =
    "https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/" +
    [zone, grid[2], grid.slice(3), date.slice(0, 4), Number(date.slice(4, 6)), scene, "TCI.tif"].join("/");
  const t = "Copernicus_DSM_COG_10_N" + Math.floor(lat) + "_00_E0" + Math.floor(lon) + "_00_DEM";
  const tile = "https://copernicus-dem-30m.s3.amazonaws.com/" + t + "/" + t + ".tif";
  const urls = [tile, sat];
  const coords = (x, y) => [lon + dx * (x - 0.5), lat - dy * (y - 0.5)];
  const transform = proj4("EPSG:4326", "+proj=utm +zone=" + zone + " +datum=WGS84 +units=m +no_defs");
  for (let i = 0; i < 2; i++) {
    const file = await fromUrl(urls[i], { maxRanges: 0, blockSize: 262144, cacheSize: 160 });
    const img = await file.getImage();
    const [ox, oy] = img.getOrigin(),
      [rx, ry] = img.getResolution();
    const xy = (x, y) => {
      const [a, b] = i ? transform.forward(coords(x, y)) : coords(x, y);
      return [(a - ox) / rx, (b - oy) / ry];
    };
    const corners = [xy(0, 0), xy(0, 1), xy(1, 0), xy(1, 1)],
      xs = corners.map((c) => c[0]),
      ys = corners.map((c) => c[1]);
    const bounds = [
      Math.floor(Math.min(...xs)) - 6,
      Math.floor(Math.min(...ys)) - 6,
      Math.ceil(Math.max(...xs)) + 6,
      Math.ceil(Math.max(...ys)) + 6,
    ];
    console.log(id, i, ox, oy, rx, ry, img.getWidth(), img.getHeight(), img.getSamplesPerPixel(), bounds);
    if (bounds[0] < 0 || bounds[1] < 0 || bounds[2] > img.getWidth() || bounds[3] > img.getHeight())
      throw Error("off-grid");
    const data = await img.readRasters({ window: bounds, interleave: true });
    const base = id + (i ? "-sat" : "-dem");
    writeFileSync(base + ".bin", Buffer.from(data.buffer));
    writeFileSync(
      base + ".json",
      JSON.stringify({
        lon,
        lat,
        width,
        dx,
        dy,
        scene,
        urls,
        zone,
        ox,
        oy,
        rx,
        ry,
        bounds,
        channels: img.getSamplesPerPixel(),
        format: data.constructor.name,
      }),
    );
    console.log("saved", base, data.constructor.name, data.length);
  }
}
