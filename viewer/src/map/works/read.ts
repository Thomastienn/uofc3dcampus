// Reads the university's list of areas closed for construction for the Worker's /api/closed (booking/worker.ts): the layer
// scripts/fetch_map_layers.py saves as constructionAreas, so the map follows it without a new build.
import { latLonToWorld } from "../../campus/model.ts";
import type { Area } from "../places/closedAreas.ts";

const LAYER = "https://services5.arcgis.com/oegdSE8JU1e7fUHu/arcgis/rest/services/Construction_Area/FeatureServer/0/query?where=1%3D1&outFields=Note&outSR=4326&f=json";
const REACH = 2500; // m from the origin: the main campus and the lands round it, all the map draws

/** read: the day, on Calgary's calendar. */
export interface Closed { read: string; areas: Area[] }

/** Throws when the answer is not understood (the server says 200 to an error too), so no failure reads as nothing closed. */
export function readAreas(answer: unknown): Area[] {
  const features = (answer as { features?: unknown } | null)?.features;
  if (!Array.isArray(features) || features.length > 200) throw new Error("the list of closed areas was not understood");
  const areas = features.flatMap((f): Area[] => {
    const said = f?.attributes?.Note, note = (typeof said === "string" && said.trim().slice(0, 256)) || "Closed area", rings = f?.geometry?.rings;
    return (Array.isArray(rings) ? rings : []).flatMap((r: unknown): Area[] => {
      if (!Array.isArray(r) || r.length < 4 || r.length > 2000 || !r.every((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]))) return [];
      return [{ note, ring: r.map(([lon, lat]) => latLonToWorld(lat, lon).map((v) => Math.round(v * 10) / 10) as [number, number]) }];
    });
  });
  if (features.length && !areas.length) throw new Error("no closed area in the list has an outline");
  return areas.filter((a) => a.ring.some(([x, z]) => Math.hypot(x, z) < REACH));
}

export async function fetchClosed(fetcher: typeof fetch = fetch, today: string): Promise<Closed> {
  const r = await fetcher(LAYER, { headers: { "User-Agent": "campus-map-closed-areas-reader/1.0" }, signal: AbortSignal.timeout(10e3) });
  if (!r.ok) throw new Error(`closed areas: ${r.status}`);
  return { read: today, areas: readAreas(await r.json()) };
}
