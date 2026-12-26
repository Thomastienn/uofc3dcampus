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

/** Null: no answer. A pinned ?date= has no live list, as it has no live weather. */
const live = async (): Promise<Closed | null> => new URLSearchParams(globalThis.location?.search).has("date") ? null
  : fetch("/api/closed", { signal: AbortSignal.timeout(WAIT) }).then((r) => (r.ok ? (r.json() as Promise<Closed>) : null)).catch(() => null);

type List = { areas: Area[]; read?: string };
let now: Promise<List> | undefined;
/** Never fails: with neither list nothing is closed. `read`: the day of the live list. */
export const closedNow = () => (now ??= live().then((l): List | Promise<List> => l ?? loadAmenities().then((a) => ({ areas: a.closed ?? [] }), () => ({ areas: [] }))));

/** Whether the line p-q goes into the ring: an end in it, or a side crossed. */
export function enters(p: number[], q: number[], ring: [number, number][]): boolean {
  if (inside([p[0], p[1]], ring) || inside([q[0], q[1]], ring)) return true;
  const side = (a: number[], b: number[], c: number[]) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  return ring.slice(1).some((b, i) => side(p, q, ring[i]) !== side(p, q, b) && side(ring[i], b, p) !== side(ring[i], b, q));
}

/** The lines (pts: flat x, z) cut to what runs outside the areas, a stretch between two points at a time. */
export const around = <T extends { pts: number[] }>(lines: T[], areas: Pick<Area, "ring">[]): T[] => lines.flatMap((l) => {
  const runs: number[][] = [[]];
  for (let i = 0; i + 3 < l.pts.length; i += 2) {
    const p = l.pts.slice(i, i + 2), q = l.pts.slice(i + 2, i + 4), run = runs.at(-1)!;
    if (areas.some((a) => enters(p, q, a.ring))) runs.push([]);
    else run.push(...(run.length ? q : [...p, ...q]));
  }
  return runs.filter((r) => r.length).map((pts) => ({ ...l, pts }));
});

/** The merged graph with NavEdge.closed as `areas` has it: scripts/nav_closed.py's rule, for a list newer than the graph. */
export function fenced(nav: NavGraph, areas: Area[]): NavGraph {
  const at = new Map(nav.nodes.flatMap((n) => (n.kind === "outdoor" || n.kind === "exit" ? [[n.id, n.point] as const] : [])));
  return { ...nav, edges: nav.edges.map((e) => {
    const p = at.get(e.from), q = at.get(e.to), note = e.kind === "walk" && p && q ? areas.filter((a) => enters(p, q, a.ring)).at(-1)?.note : undefined;
    if (note === e.closed) return e;
    const { closed: _, ...open } = e;
    return note ? { ...open, closed: note } : open;
  }) };
}
