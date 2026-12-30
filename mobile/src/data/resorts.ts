export const resorts = {
  gulmarg: {
    name: "Gulmarg",
    region: "Jammu and Kashmir",
    lat: 34.054,
    lon: 74.382,
    upper: { lat: 34.0182786, lon: 74.345961, way: 41747295 },
    source: "https://jammukashmircablecar.com/projects/gulmarg-gondola.html",
    sourceName: "Gondola operator",
    satellite: "34.035,74.368",
    zoom: 13,
  },
  auli: {
    name: "Auli",
    region: "Uttarakhand",
    lat: 30.536,
    lon: 79.572,
    upper: { lat: 30.5227145, lon: 79.5622486, way: 509166700 },
    source: "https://chamoli.gov.in/tourist-place/auli/",
    sourceName: "Chamoli district",
    satellite: "30.537,79.561",
    zoom: 14,
  },
  solang: {
    name: "Solang Valley",
    region: "Himachal Pradesh",
    lat: 32.316,
    lon: 77.157,
    upper: { lat: 32.3152472, lon: 77.1462419, way: 202011453 },
    source: "https://hppwd.hp.gov.in/sites/default/files/Newsolang%20ropeway%20inspection%20%281%29.pdf",
    sourceName: "Ropeway record (PDF)",
    satellite: "32.315,77.151",
    zoom: 16,
  },
} as const;
export type ResortID = keyof typeof resorts;
export const ids = Object.keys(resorts) as ResortID[];
export const key = "aip.resorts.v1";
export type Preferences = { selected: ResortID; favourites: ResortID[] };

export function decode(raw: string | null): Preferences {
  if (!raw) return { selected: "gulmarg", favourites: [] };
  const prefs = JSON.parse(raw);
  if (
    !ids.includes(prefs?.selected) ||
    !Array.isArray(prefs.favourites) ||
    !prefs.favourites.every((id: ResortID) => ids.includes(id))
  )
    throw Error("Invalid selection");
  return { selected: prefs.selected, favourites: [...new Set<ResortID>(prefs.favourites)] };
}

export function satelliteURL(id: ResortID) {
  const area = resorts[id];
  return (
    "https://www.google.com/maps/@?api=1&map_action=map&basemap=satellite&center=" +
    encodeURIComponent(area.satellite) +
    "&zoom=" +
    area.zoom
  );
}
