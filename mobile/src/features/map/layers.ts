import data from "../../data/osm.json";
import type { ResortID } from "../../data/resorts";
import type { Point } from "./geometry";

export type Feature = (typeof data.areas)[ResortID][number];
export const colour = (f: Feature) =>
  f.kind !== "piste" ? "#7E3515" : f.grade === "novice" ? "#00623E" : "#0056B8";
export const typeLabel = (f: Feature) =>
  f.kind === "piste" ? (f.grade === "novice" ? "Novice" : "Easy") : "Lift";
export const images = {
  gulmarg: {
    Terrain: require("../../../assets/maps/gulmarg-terrain.jpg"),
    Satellite: require("../../../assets/maps/gulmarg-satellite.jpg"),
  },
  auli: {
    Terrain: require("../../../assets/maps/auli-terrain.jpg"),
    Satellite: require("../../../assets/maps/auli-satellite.jpg"),
  },
  solang: {
    Terrain: require("../../../assets/maps/solang-terrain.jpg"),
    Satellite: require("../../../assets/maps/solang-satellite.jpg"),
  },
};
export type Layer = keyof typeof images.gulmarg;
export function landmarks(
  id: ResortID,
): { title: string; point: number[]; peak?: boolean; detail?: boolean }[] {
  const first = data.areas[id][0];
  const ends = [
    { title: id === "gulmarg" ? "G1 · Base" : "Ropeway base", point: first.points[0] },
    {
      title: id === "gulmarg" ? "G4 · Upper" : "Upper terminal",
      point: (id === "gulmarg" ? data.areas.gulmarg[1] : first).points.at(-1)!,
    },
  ];
  if (id !== "gulmarg") return ends;
  return [
    ...ends,
    { title: "Apharwat", point: [74.3369937, 34.02044], peak: true },
    { title: "G2 · Mid", point: first.points.at(-1)! },
    { title: "Monkey Hills", detail: true, point: [74.3913767, 34.044551], peak: true },
    { title: "Shark’s Fin", detail: true, point: [74.3310589, 34.0158891], peak: true },
  ];
}

// Position badges away from each other and control buttons, keeping an anchor to the actual point.
export function layout(items: { text: string; point: Point; peak?: boolean }[], w: number, h: number) {
  const used = [
    [0, 0, 48, 56],
    [w - 55, 0, 55, 195],
    [0, h - 42, w, 42],
  ];
  return items.flatMap(({ text, point: [x, y], peak }) => {
    if (x < 0 || x > w || y < 0 || y > h) return [];
    const width = text.length * 6.8 + 16;
    for (const [left, top] of [
      [x + 8, y - 30],
      [x - width - 8, y - 30],
      [x + 8, y + 6],
      [x - width - 8, y + 6],
      [x - width / 2, y - 35],
      [x - width / 2, y + 10],
    ]) {
      if (
        left < 3 ||
        top < 3 ||
        left + width > w - 3 ||
        top + 22 > h - 3 ||
        used.some(
          ([a, b, c, d]) => left < a + c + 3 && left + width + 3 > a && top < b + d + 3 && top + 25 > b,
        )
      )
        continue;
      used.push([left, top, width, 22]);
      return [{ x, y, text, peak, left, top, width }];
    }
    return [];
  });
}
