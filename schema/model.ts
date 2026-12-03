/**
 * Building exterior models.
 *
 * Source: `models/<CODE>/<CODE>.glb` + `models/<CODE>/meta.json` (see models/_tools/TEMPLATE.md).
 * Index: `data/models.json` -> `ModelManifest`, written by `viewer/bake/models.ts`, which also copies
 * the .glb files and the textures they reference to `data/models/` (same relative layout).
 *
 * glTF frame: metres, +x east, +y up, +z south, origin = vertex-mean centroid of the building's
 * OSM ring at ground (y = 0: floor of the lowest above-ground storey). Placing a model is a
 * translation to its projected `centroidLatLon`; no rotation or scale.
 */
export interface BuildingModel {
  /** Building code, same as `CampusIndex` building ids, e.g. "AB". */
  code: string;
  /** Site-relative URL of the .glb, e.g. "/models/AB/AB.glb". */
  url: string;
  /** Model origin on the map, WGS84 degrees. */
  centroidLatLon: [number, number];
  /** Top of the highest geometry above y = 0, metres. */
  heightM: number;
  triangles: number;
  /** .glb size without textures. */
  bytes: number;
  /** No OSM footprint: origin is the centroid of the plan outlines, so placement is approximate. */
  approx: boolean;
  name?: string;
}

export interface ModelManifest {
  formatVersion: 1;
  models: BuildingModel[];
  /** URLs of the lighter tiers that exist, e.g. "/models/AB/AB_md.glb", "/models/AB/AB_lo.glb"; quality.ts tierUrl picks from them. */
  tiers: string[];
}
