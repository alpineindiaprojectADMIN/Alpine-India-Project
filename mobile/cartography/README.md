# AIP mountain maps · v0.4

[App controls](../README.md) · [Data and licences](../src/data/README.md) · [Map component](../src/features/map/AreaMap.tsx)

Each resort has two offline backgrounds and one north-up coordinate system. Shading and contours show the shape of the mountain. The satellite view is a dated photograph from space. Neither layer gives current conditions. Geometry and labels are community records with partial coverage. The maps cannot establish open runs, safe routes, slope stability or avalanche exposure.

## Reviewed coverage

| Resort | Width | Sentinel-2 L2A acquisition | Surface tile | Community overlay |
| --- | --- | --- | --- | --- |
| Gulmarg | 7.4 km | 26 Oct 2024 · 43SDT | N34 E074 | Five lift segments, one run and two novice areas |
| Auli | 6.4 km | 16 Nov 2024 · 44RLU | N30 E079 | Four lifts and two runs |
| Solang Valley | 4.1 km | 19 Nov 2024 · 43SFR | N32 E077 | Ropeway only |

Sources retrieved 30 December 2026 UTC. [Grid metadata](../src/data/terrain.json) records the exact source URLs, scene identifiers, hashes of the decoded windows and surface samples used in the app. The scenes were selected for low cloud cover from [Earth Search](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a). The [OpenStreetMap extract](../src/data/osm.json) supplies the lines and terminal coordinates. Base, mid and upper labels identify ends of mapped lift segments. They cannot verify operating status.

Gulmarg labels were reviewed against OpenStreetMap on 30 December 2026 at 20:22 UTC. See [Apharwat](https://www.openstreetmap.org/node/513142992), [Monkey Hills](https://www.openstreetmap.org/node/513152681), [Shark’s Fin](https://www.openstreetmap.org/node/13569701599), [G1](https://www.openstreetmap.org/node/513152167), [mid station](https://www.openstreetmap.org/node/324219383) and [G4](https://www.openstreetmap.org/node/324219380). Unverified summit and valley names are omitted. Please review any future additions with local operators.

## Data credits

- Relief and heights produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved. [Source](https://registry.opendata.aws/copernicus-dem/) and [licensing and citation guidelines](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM).
- Contains modified Copernicus Sentinel data 2024. [Sentinel-2 L2A true colour](https://registry.opendata.aws/sentinel-2-l2a-cogs/) and [legal notice](https://ewds.climate.copernicus.eu/licences/ec-sentinel). The scenes were reprojected, clipped and tone adjusted for small screens.
- Geometry and named features © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL](https://opendatacommons.org/licenses/odbl/1-0/). These datasets have their own terms. Keep the notices with derived maps and previews. The data providers do not endorse AIP. Accuracy and availability are not guaranteed.

## Reproduce the backgrounds

The app, Pages build and CI use committed assets. They never call the satellite or elevation catalogues. Only an approved map refresh needs a separate data build. Copy the two scripts into an empty working directory outside the repository. Use Node 22, create a private throwaway npm workspace and save this package.json there.

```json
{
  "private": true,
  "dependencies": {
    "geotiff": "2.1.3",
    "proj4": "2.15.0",
    "sharp": "0.34.3",
    "d3-contour": "4.0.2"
  }
}
```

```sh
npm install --ignore-scripts
node download.mjs
node render.mjs
```

1. The downloader requests only the public raster windows needed for each area. Reject a window crossing the available tile boundary. Review the scene, date, coordinate system and source rights before changing the list.
2. The renderer resamples the 30 m surface model and 10 m true-colour scene on the same local equirectangular grid. It derives shaded relief, an elevation colour ramp and 100 m contours with heavier 500 m lines. Green shading is lower terrain and pale shading is higher terrain. Colour does not describe snow, difficulty or vegetation.
3. Heights are interpolated from a 101 by 101 sample grid and rounded to 10 m for display. Accuracy depends on source resolution, projection and surface features. Feature ranges sample the mapped vertices. They are estimates. AIP does not derive a route or an avalanche rating.
4. Check input hashes and compare overlays at both ends of each lift. Only the six reviewed JPEGs go under `mobile/assets/maps` and the grid under `mobile/src/data`. Leave source windows and intermediate files outside Git. Run the [build and tests](../tests/README.md) and regenerate Pages. Verify the updated export after an approved merge.
