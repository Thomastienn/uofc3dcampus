// What makes a spot fair to be dropped at in "Where am I?": on a walkway in the open, off the road, clear of the walls, with buildings to
// know it by. scripts/build_drop_spots.ts chooses the spots by it, and game.test.ts holds them to it as the models and the map change.
import type { NavGraph, OsmTags } from "../../../../schema/floorplan";
import { LAND } from "../../map/ground/terrain.ts";
import { MAP_KINDS, type MapKind } from "../../map/ground/osmGround.ts";
import type { CollisionWorld } from "../collision";
import { footing } from "../footing.ts";
import { buildingAt } from "../places.ts";
import type { Point, Start } from "../motion";

/** m: how far off traffic a spot is, how near and how far the building looked at may be, and how far the others are still seen. */
const OFF_ROAD = 2, NEAR = 14, FAR = 45, SEEN = 90;
const WALKS = /^(footway|path|pedestrian|cycleway)$/, NOT_OPEN = /^(crossing|traffic_island|access_aisle)$/;
const TRAFFIC: MapKind[] = ["road", "parking", "rail", "island", "platform"];
const kinds = new Map(Object.entries(MAP_KINDS).map(([kind, { y }]) => [Math.round(100 * (y - LAND)), kind as MapKind]));

/** A walkway people walk in the open: no steps, crossing, tunnel, roofed or indoor way. */
const isOpen = (t: OsmTags = {}) => WALKS.test(t.highway ?? "") && !NOT_OPEN.test(t.footway ?? "") &&
  ![t.tunnel, t.covered, t.indoor, t.bridge].some((v) => v && v !== "no");

/** The nodes of the campus graph on open walkways that all join up with no door between, so none is in a yard one has to be let into. */
export function walkways(g: NavGraph): Point[] {
  const next = new Map<string, string[]>(), open = new Set<string>(), shut = new Set<string>();
  for (const e of g.edges) {
    if (e.kind !== "walk" || e.way === undefined) continue;
    for (const [a, b] of [[e.from, e.to], [e.to, e.from]]) (next.get(a) ?? next.set(a, []).get(a)!).push(b);
    for (const id of [e.from, e.to]) (isOpen(g.ways?.[e.way]) ? open : shut).add(id);
  }
  const met = new Set<string>();
  let most: string[] = [];
  for (const id of next.keys()) {
    if (met.has(id)) continue;
    const part = [id];
    met.add(id);
    for (const at of part) for (const to of next.get(at)!) if (!met.has(to)) met.add(to), part.push(to);
    if (part.length > most.length) most = part;
  }
  const joined = new Set(most);
  return g.nodes.filter((n) => joined.has(n.id) && open.has(n.id) && !shut.has(n.id) && n.y === undefined).map(({ point: [x, z] }) => ({ x, z }));
}

/** The buildings of the main campus itself, without the research park and the sites beyond it: component 0 of data/layout.json. */
export const mainOnes = (layout: Record<string, { component: number }>) => new Set(Object.keys(layout).filter((id) => layout[id].component === 0));

/** The first building along each of 72 headings, null for none within SEEN. */
export function outlook(grid: CollisionWorld["grid"], { x, z }: Point) {
  return Array.from({ length: 72 }, (_, i) => {
    const bearing = i * Math.PI / 36, ux = Math.sin(bearing), uz = -Math.cos(bearing);
    for (let m = 1; m <= SEEN; m += 0.5) {
      const code = buildingAt(grid, { x: x + ux * m, z: z + uz * m });
      if (code) return { bearing, m, code };
    }
    return null;
  });
}

/** Why no one should be dropped here, "" when nothing is wrong. `known`: the buildings a spot may be named after. `room`: metres clear of
 *  every wall. */
export function unfair(world: CollisionWorld, ground: Uint8Array, known: ReadonlySet<string>, p: Point, room = 1): string {
  if (!world.clear(p.x, p.z, room)) return "in or against a wall";
  const kind = (x: number, z: number) => kinds.get(Math.round(100 * (footing(ground, x, z) - LAND)));
  if (!["path", "plaza"].includes(kind(p.x, p.z) ?? "")) return "off the path";
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8;
    if (TRAFFIC.includes(kind(p.x + OFF_ROAD * Math.cos(a), p.z + OFF_ROAD * Math.sin(a))!)) return "on or beside a road";
  }
  const seen = outlook(world.grid, p).filter((s) => !!s);
  if (new Set(seen.map((s) => s.code)).size < 2) return "featureless: fewer than two buildings in sight";
  return seen.some((s) => s.m >= NEAR && s.m <= FAR && known.has(s.code)) ? "" : "featureless: no known building near enough";
}

/** The way to look at first: at a door in sight, where the signs are, else at the middle of the widest front near by. */
export function facing(grid: CollisionWorld["grid"], known: ReadonlySet<string>, p: Point, doors: { at: Point }[]): Start {
  const near = outlook(grid, p).map((s) => (s && s.m >= NEAR && s.m <= FAR && known.has(s.code) ? s : null));
  const door = doors.map(({ at }) => ({ m: Math.hypot(at.x - p.x, at.z - p.z), bearing: Math.atan2(at.x - p.x, p.z - at.z) }))
    .filter(({ m, bearing }) => {
      const s = near[(Math.round(bearing / (Math.PI / 36)) + 72) % 72];
      return s && m >= NEAR && m <= FAR && s.m > m - 4;
    }).sort((a, b) => a.m - b.m)[0];
  if (door) return { ...p, bearing: door.bearing };
  let best = 0, mid = 0;
  for (let i = 0; i < 72; i++) {
    let n = 0;
    while (n < 72 && near[(i + n) % 72] && near[(i + n) % 72]!.code === near[i]?.code) n++;
    if (n > best) best = n, mid = i + (n - 1) / 2;
  }
  return { ...p, bearing: mid * Math.PI / 36 };
}
