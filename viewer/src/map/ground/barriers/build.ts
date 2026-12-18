// Every mapped barrier on the main campus as upright shapes in one batch: data/osm_ground.json barriers (lines) and points
// (gates, bumps), and the fences the survey saw that OSM lacks. Pure: osmGround.ts bakes it.
// Heights are the OSM height tag, else the usual one of the kind (a guess, docs/research/outdoor-ground.md).
import type { Point } from "../../../../../schema/floorplan";
import { Batch } from "../../../geometry.ts";
import type { Terrain } from "../terrain.ts";
import { cycleBarrier, gate, heightBar, liftGate, type Opening } from "./gates.ts";
import { fence, hedge, wall } from "./lines.ts";
import type { Gap, Way } from "./shapes.ts";

type Tags = Record<string, string>;
export interface Barrier { barrier: string; type: string | null; line: Point[]; tags: Tags }
export interface Spot { at: Point; tags: Tags }

/** Look by OSM fence_type; anything else is a plain 1.2 m metal fence. */
const FENCE_TYPES: Record<string, { h: number; color: number }> = {
  chain_link: { h: 1.8, color: 0x8f959b }, railing: { h: 1.05, color: 0x4c5056 }, wire: { h: 1.2, color: 0x8f959b },
};
const FENCE = { h: 1.2, color: 0x6e737a };

/** Fences the survey saw that OSM does not map as barriers. */
export const FENCES: { line: number[][]; h: number; color: number }[] = [
  // 32 Ave NW median, post and rail: midway between the two OSM carriageways, short of the signals at both ends
  { h: 1.1, color: 0x7d838a, line: [[51.081498, -114.13], [51.081503, -114.12976], [51.081533, -114.12942], [51.081603, -114.12883], [51.081731, -114.12826], [51.081892, -114.12775], [51.081956, -114.12757]] },
  // Lot 54, galvanised chain-link round the compound: the OSM parking ring way/25619406
  { h: 2, color: 0x9aa0a6, line: [[51.07622, -114.1422], [51.07578, -114.1422], [51.07578, -114.14232], [51.07572, -114.14232], [51.07572, -114.14306], [51.07622, -114.14306], [51.07622, -114.1422]] },
  // Field 1, grey chain-link: only the road (north) side of the OSM pitch ring way/189431061 was seen
  { h: 1.35, color: 0x8f959b, line: [[51.07859, -114.13759], [51.07825, -114.13887]] },
  // Child Care Centre yard, galvanised chain-link behind the shrubs (Street View): west side of the OSM grounds way/119065140
  { h: 1.5, color: 0x9aa0a6, line: [[51.07858, -114.12479], [51.07856, -114.12484], [51.07848, -114.12496], [51.07843, -114.12499], [51.07835, -114.12498], [51.07829, -114.12494], [51.07823, -114.12488]] },
  // west playground, green chain-link: OSM way/1552357218
  { h: 1.2, color: 0x3f6b4a, line: [[51.0782, -114.12433], [51.07814, -114.12427], [51.07807, -114.12446], [51.07813, -114.12451], [51.0782, -114.12433]] },
];

const CONCRETE = 0xc4c1ba, RUBBER = 0x84868b;
const BUMP = 0.5, BUMP_H = 0.07; // m: how far a speed bump runs along the road, and its height

/** A height or clearance tag in metres: "2", "2 m", "6'6\""; null when missing or anything else. */
export function metres(tag?: string): number | null {
  const ft = /^(\d+)'(?:(\d+)")?$/.exec(tag ?? "");
  if (ft) return (+ft[1] * 12 + +(ft[2] ?? 0)) * 0.0254;
  return /^\d+(\.\d+)?( ?m)?$/.test(tag ?? "") ? parseFloat(tag!) : null;
}

const NEAR = 0.6; // m: a node is on the way or barrier this close
/** Direction along the closest segment within NEAR of p, and its half width; null when none is. */
function on(p: Point, ways: Way[]) {
  let best: { u: Point; half: number } | null = null, least = NEAR;
  for (const [a, b, half] of ways) {
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
    if (!l) continue;
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (l * l))), d = Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz);
    if (d < least) (least = d), (best = { u: [dx / l, dz / l], half });
  }
  return best;
}

const GATES = new Set(["gate", "swing_gate"]);
const closed = (t: Tags) => t.locked === "yes" || t.access === "no" || t.access === "private";

/** One batch of it all: one draw call. Ways: road and path segments, which open what they cross. */
export function barriers(lines: Barrier[], spots: Spot[], ways: Way[], ground: Terrain, project: (p: number[]) => Point): Batch {
  const b = new Batch({ mpp: 1, origin: [0, 0] });
  const along = lines.flatMap(({ line }) => line.slice(1).map((q, i): Way => [line[i], q, 0]));
  const gaps: Gap[] = [];
  for (const { at, tags } of spots) {
    const way = on(at, ways), line = on(at, along), kind = tags.barrier;
    const u = line?.u ?? (way && ([-way.u[1], way.u[0]] as Point)); // a gate closes its fence, else it stands square across its way
    const o: Opening | null = u && { at, u, w: way ? 2 * way.half + 0.6 : 1.1 };
    if (!o) continue;
    if (line && (GATES.has(kind) || kind === "entrance")) gaps.push({ at, r: kind === "entrance" ? Math.max(o.w, 3) / 2 : o.w / 2 });
    if (GATES.has(kind)) gate(b, o, 1.2, closed(tags), ground);
    else if (!way) continue;
    else if (kind === "lift_gate") liftGate(b, o, ground);
    else if (kind === "height_restrictor") heightBar(b, o, metres(tags["maxheight:physical"]) ?? metres(tags.maxheight) ?? 2.1, ground);
    else if (kind === "cycle_barrier") cycleBarrier(b, o, ground);
    else if (tags.traffic_calming === "bump") {
      const [x, z] = at, h = way.half - 0.2, n = [-way.u[1] * h, way.u[0] * h];
      wall(b, [[x - n[0], z - n[1]], [x + n[0], z + n[1]]], BUMP_H, BUMP, RUBBER, ground, []);
    }
  }
  for (const { barrier, type, line, tags } of lines) {
    const h = metres(tags.height);
    if (barrier === "hedge") hedge(b, line, h ?? 1.1, 1.2, ground, ways, gaps);
    else if (barrier === "retaining_wall") wall(b, line, h, 0.35, CONCRETE, ground, ways, gaps);
    else if (barrier === "wall") wall(b, line, h ?? 1, 0.3, CONCRETE, ground, ways, gaps);
    else if (barrier === "jersey_barrier") wall(b, line, h ?? 0.81, 0.4, CONCRETE, ground, ways, gaps);
    else if (barrier === "fence" || barrier === "gate") {
      const look = FENCE_TYPES[type ?? ""] ?? FENCE;
      fence(b, line, h ?? look.h, look.color, ground, barrier === "gate" ? [] : ways, gaps);
    }
  }
  for (const f of FENCES) fence(b, f.line.map(project), f.h, f.color, ground, ways);
  return b;
}
