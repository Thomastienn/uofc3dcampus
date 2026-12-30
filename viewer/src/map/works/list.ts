// The areas closed for construction, as every part of the app holds them: the university's list as it is now (/api/closed), else the one
// built in (data/amenities.json). Asked for once a visit, so the hatching, the routes and what stands on a site agree.
import type { NavGraph } from "../../../../schema/floorplan";
import { once } from "../../bin.ts";
import { inside } from "../../geometry.ts";
import type { Amenities } from "../places/amenities.ts";
import type { Area } from "../places/closedAreas.ts";
import type { Closed } from "./read.ts";

export const loadAmenities = once<Amenities>("/amenities.json");
const WAIT = 4000; // ms: the map does not wait longer for the live list

/** Null: no answer, or one with no list in it. A pinned ?date= has no live list, as it has no live weather. */
const live = async (): Promise<Closed | null> => new URLSearchParams(globalThis.location?.search).has("date") ? null
  : fetch("/api/closed", { signal: AbortSignal.timeout(WAIT) }).then((r) => (r.ok ? (r.json() as Promise<Closed>) : null)).then((l) => (Array.isArray(l?.areas) ? l : null)).catch(() => null);

/** The live list with the fences the built-in one knows in place of the outlines they were drawn against; an outline drawn anew counts as it is. */
export const fenced = (areas: Area[], built: Area[]): Area[] => areas.flatMap((a) => {
  const known = built.filter((b) => b.note === a.note && b.listed?.length === a.ring.length && b.listed.every(([x, z], i) => Math.hypot(x - a.ring[i][0], z - a.ring[i][1]) < 0.3));
  return known.length ? known : [a];
});

type List = { areas: Area[]; read?: string };
let now: Promise<List> | undefined;
/** Never fails: with neither list nothing is closed. `read`: the day of the live list. */
export const closedNow = () => (now ??= Promise.all([live(), loadAmenities().then((a) => a.closed ?? [], () => [])]).then(([l, built]): List => (l ? { ...l, areas: fenced(l.areas, built) } : { areas: built })));

/** Whether the line p-q goes into the ring: an end in it, or a side crossed. */
export function enters(p: number[], q: number[], ring: [number, number][]): boolean {
  if (inside([p[0], p[1]], ring) || inside([q[0], q[1]], ring)) return true;
  const side = (a: number[], b: number[], c: number[]) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  return ring.slice(1).some((b, i) => side(p, q, ring[i]) !== side(p, q, b) && side(ring[i], b, p) !== side(ring[i], b, q));
}

/** A building's model as a building site (models/<CODE>/<CODE>_site.glb), if it has one (tiers), while `at`, where it stands, is closed. */
export const siteModel = (url: string, at: [number, number], tiers: Set<string>, areas: Pick<Area, "ring">[]) => {
  const site = url.replace(".glb", "_site.glb");
  return tiers.has(site) && areas.some((a) => inside(at, a.ring)) ? site : undefined;
};

/** The merged graph with NavEdge.closed as `areas` has it: scripts/nav_closed.py's rule, for a list newer than the graph. */
export function markClosed(nav: NavGraph, areas: Area[]): NavGraph {
  const at = new Map(nav.nodes.flatMap((n) => (n.kind === "outdoor" || n.kind === "exit" ? [[n.id, n.point] as const] : [])));
  const boxed = areas.map(({ note, ring }) => { const xs = ring.map(([x]) => x), zs = ring.map(([, z]) => z); return { note, ring, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }; });
  /** p-q passes near the area at all: nearly none of 50,000 walks does, and enters() goes round the whole ring. */
  const near = (p: number[], q: number[], a: (typeof boxed)[number]) => Math.max(p[0], q[0]) >= a.x0 && Math.min(p[0], q[0]) <= a.x1 && Math.max(p[1], q[1]) >= a.z0 && Math.min(p[1], q[1]) <= a.z1;
  return { ...nav, edges: nav.edges.map((e) => {
    const p = at.get(e.from), q = at.get(e.to), note = e.kind === "walk" && p && q ? boxed.filter((a) => near(p, q, a) && enters(p, q, a.ring)).at(-1)?.note : undefined;
    if (note === e.closed) return e;
    const { closed: _, ...open } = e;
    return note ? { ...open, closed: note } : open;
  }) };
}
