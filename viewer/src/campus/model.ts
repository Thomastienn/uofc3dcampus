// Building exterior models: meta.json validation and map placement. Pure (no DOM), used by models.ts and exterior.ts.
import type { BuildingModel } from "../../../schema/model";
import type { Level } from "../quality";

/** A manifest entry with its lighter level-of-detail tiers (meta.json `lods`), site-relative .glb URLs. */
export type TieredModel = BuildingModel & { lods?: { md?: string; lo?: string } };

/** The .glb for a graphics level: high hi, medium md, low lo; a missing tier falls back to hi. */
export const tierUrl = (m: TieredModel, l: Level) => (l === "medium" ? m.lods?.md : l === "low" ? m.lods?.lo : undefined) ?? m.url;

/** Cache key for glTF material i: its JSON with each texture index swapped for the image URL and sampler, so the
 *  same material in two files (whose image lists differ) gets one key, and two materials that differ never share. */
export function materialKey(json: { materials: object[]; textures?: { source?: number; sampler?: number; extensions?: { EXT_texture_webp?: { source: number } } }[]; samplers?: object[] }, images: (string | undefined)[], i: number) {
  const tex = (t: number) => {
    const x = json.textures?.[t];
    return `${images[x?.extensions?.EXT_texture_webp?.source ?? x?.source ?? -1]}#${JSON.stringify(json.samplers?.[x?.sampler ?? -1] ?? null)}`;
  };
  return JSON.stringify(json.materials[i], (k, v) => (k === "index" && typeof v === "number" ? tex(v) : v));
}

// shortcut: copies of scripts/build_layout.py LAT0/LON0/EARTH_R, update both together
const LAT0 = 51.078, LON0 = -114.13, EARTH_R = 6371008.8;
const RAD = Math.PI / 180;
/** Equirectangular is fine within ~30 km of the origin; farther means a bad coordinate. */
const MAX_KM = 30;

/** [lat, lon] -> world [x east, z south] metres, same projection as data/layout.json. */
export const latLonToWorld = (lat: number, lon: number): [number, number] => [
  (lon - LON0) * RAD * EARTH_R * Math.cos(LAT0 * RAD),
  -(lat - LAT0) * RAD * EARTH_R,
];
/** World [x, z] metres -> [lat, lon], the inverse of latLonToWorld. */
export const worldToLatLon = (x: number, z: number): [number, number] => [
  LAT0 - z / (RAD * EARTH_R),
  LON0 + x / (RAD * EARTH_R * Math.cos(LAT0 * RAD)),
];

/** World position of the model origin. glTF is already x east, y up, z south like the viewer, so no rotation. */
export function modelPosition(m: BuildingModel): [number, number, number] {
  const [x, z] = latLonToWorld(...m.centroidLatLon);
  return [x, 0, z];
}

const num = (v: unknown, min: number, max = Infinity) => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
const int = (v: unknown) => num(v, 1) && Number.isInteger(v);

/** Validate `models/<dir>/meta.json`; throws with the file and field on bad data. */
export function parseMeta(dir: string, meta: unknown): TieredModel {
  const m = meta as Record<string, unknown>;
  const fail = (why: string): never => {
    throw new Error(`models/${dir}/meta.json: ${why}`);
  };
  if (typeof m !== "object" || m === null) fail("not an object");
  if (m.building !== dir) fail(`building ${JSON.stringify(m.building)} does not match directory ${dir}`);
  const ll = m.centroid_latlon;
  if (!Array.isArray(ll) || ll.length !== 2 || !num(ll[0], -90, 90) || !num(ll[1], -180, 180)) fail(`centroid_latlon ${JSON.stringify(ll)} is not [lat, lon]`);
  const [lat, lon] = ll as [number, number];
  const km = Math.hypot(...latLonToWorld(lat, lon)) / 1000;
  if (km > MAX_KM) fail(`centroid_latlon is ${km.toFixed(0)} km from campus (lat/lon swapped?)`);
  if (!num(m.height_m, 0.1, 300)) fail(`height_m ${JSON.stringify(m.height_m)}`);
  if (!int(m.triangles)) fail(`triangles ${JSON.stringify(m.triangles)}`);
  if (!int(m.bytes)) fail(`bytes ${JSON.stringify(m.bytes)}`);
  if (m.osm != null && typeof m.osm !== "string") fail(`osm ${JSON.stringify(m.osm)}`);
  if (m.name != null && typeof m.name !== "string") fail(`name ${JSON.stringify(m.name)}`);
  const lods: Record<string, string> = {};
  for (const [tier, l] of Object.entries((m.lods ?? {}) as Record<string, { file?: unknown }>)) {
    if (tier !== "md" && tier !== "lo") fail(`lods.${tier}: tiers are md and lo`);
    if (typeof l?.file !== "string" || !/^[\w-]+\.glb$/.test(l.file)) fail(`lods.${tier}.file ${JSON.stringify(l?.file)}`);
    lods[tier] = `/models/${dir}/${l.file}`;
  }
  return {
    code: dir,
    url: `/models/${dir}/${dir}.glb`,
    centroidLatLon: [lat, lon],
    heightM: m.height_m as number,
    triangles: m.triangles as number,
    bytes: m.bytes as number,
    approx: !m.osm,
    ...(m.name ? { name: m.name as string } : {}),
    ...(Object.keys(lods).length ? { lods } : {}),
  };
}
