// Every mapped barrier on the main campus as upright shapes in one batch: data/osm_ground.json barriers (lines) and points
// (gates, bumps), and the fences the survey saw that OSM lacks. Pure: osmGround.ts bakes it.
// Heights are the OSM height tag, else the usual one of the kind (a guess, docs/research/outdoor-ground.md).
import type { Point } from "../../../../../schema/floorplan";
import { metres } from "../../../campus/facts/osmFacts.ts";
import { Batch } from "../../../geometry.ts";
import { TONES } from "../paint/paint.ts"; // the campus bumps are painted all yellow [seen Esri 2026]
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
const WHITE = 0xd6d2c8;
/** Low walls and solid boxes of the east on the same aerial, world metres: w m thick. */
const WALLS: { line: Point[]; h: number; w: number; color: number }[] = [
  // the white seat walls round the lawn between Education and Mathison Hall, and those between Mathison's plaza and the road
  { h: 0.5, w: 0.45, color: WHITE, line: [[313.5, 148.5], [307.6, 138.2], [306.5, 137.6], [298, 135.7], [296.5, 136], [294.7, 137.4], [287.8, 147.5], [287.5, 149]] },
  { h: 0.5, w: 0.4, color: WHITE, line: [[293.1, 155.5], [290, 150], [290.3, 148.6], [296.5, 139.4], [298, 138.6], [304.6, 140], [305.2, 140.8], [305.6, 144.3], [306.4, 145.7], [309.4, 146.8]] },
  { h: 0.5, w: 0.4, color: WHITE, line: [[349.6, 179.3], [352.9, 180], [356.7, 182.9], [361.7, 187.9], [363.5, 189]] },
  { h: 0.5, w: 0.4, color: WHITE, line: [[351.9, 182.9], [355.8, 183.8], [360, 187.5], [363.3, 190]] },
  { h: 0.5, w: 0.3, color: WHITE, line: [[356.7, 190.8], [361.7, 192.5], [365, 192.9], [367.7, 191.4]] },
  // the Child Care Centre's play yard: the teal cover over the sand pit, and the store by the gate
  { h: 0.45, w: 3, color: 0x3f7a70, line: [[409.6, -33.4], [413.2, -34.2]] },
  { h: 2.5, w: 1.8, color: 0xa9a7a0, line: [[406.9, -24.5], [410.4, -23.9]] },
];
/** Booms at the gates of the lot south of Collegiate Boulevard, on their island. */
const BOOMS: Opening[] = [{ at: [329.65, 239.25], u: [-0.87, 0.5], w: 3 }, { at: [327.2, 244.5], u: [0.89, -0.46], w: 3 }];
/** Rails there: the black one round the lot south of 24 Avenue, two frames at the head of stalls in lot 22. */
const RAILS: { line: Point[]; h: number; color: number }[] = [
  { h: 0.8, color: 0x2f3236, line: [[244, 382.5], [263.2, 372.3]] },
  { h: 0.8, color: 0x2f3236, line: [[290.2, 380.5], [304, 374.6], [330, 359.4], [348, 350.8], [358.8, 345.8], [371.3, 340], [376.3, 338.3], [381.3, 337.5], [394.7, 337.1]] },
  { h: 0.8, color: 0x9c6b3c, line: [[211.6, -352.9], [213.4, -353.3]] }, { h: 0.8, color: 0x9c6b3c, line: [[215.2, -353.8], [217.1, -353.6]] },
];
export const FENCES: { line: number[][]; h: number; color: number }[] = [
  // 32 Ave NW median, post and rail: midway between the two OSM carriageways, short of the signals at both ends
  { h: 1.1, color: 0x7d838a, line: [[51.081498, -114.13], [51.081503, -114.12976], [51.081533, -114.12942], [51.081603, -114.12883], [51.081731, -114.12826], [51.081892, -114.12775], [51.081956, -114.12757]] },
  // Lot 54, galvanised chain-link round the compound: the OSM parking ring way/25619406
  { h: 2, color: 0x9aa0a6, line: [[51.07622, -114.1422], [51.07578, -114.1422], [51.07578, -114.14232], [51.07572, -114.14232], [51.07572, -114.14306], [51.07622, -114.14306], [51.07622, -114.1422]] },
  // mesh round three air shafts in the lawns (City aerial, Sep 2026)
  { h: 1.8, color: 0x5d6468, line: [[51.0812097, -114.1331835], [51.0812313, -114.1331635], [51.0812313, -114.1331220], [51.0812034, -114.1331148], [51.0811827, -114.1331334], [51.0811827, -114.1331778], [51.0812097, -114.1331835]] },
  { h: 1.8, color: 0x5d6468, line: [[51.0812025, -114.1312654], [51.0812394, -114.1312654], [51.0812394, -114.1312024], [51.0812025, -114.1312024], [51.0812025, -114.1312654]] },
  { h: 1.8, color: 0x5d6468, line: [[51.0795504, -114.1303722], [51.0796098, -114.1303722], [51.0796098, -114.1303106], [51.0795504, -114.1303106], [51.0795504, -114.1303722]] },
  // Field 1, grey chain-link: only the road (north) side of the OSM pitch ring way/189431061 was seen
  { h: 1.35, color: 0x8f959b, line: [[51.07859, -114.13759], [51.07825, -114.13887]] },
  // Child Care Centre yard, galvanised chain-link behind the shrubs (Street View): west side of the OSM grounds way/119065140
  { h: 1.5, color: 0x9aa0a6, line: [[51.07858, -114.12479], [51.07856, -114.12484], [51.07848, -114.12496], [51.07843, -114.12499], [51.07835, -114.12498], [51.07829, -114.12494], [51.07823, -114.12488]] },
  // west playground, green chain-link: OSM way/1552357218
  { h: 1.2, color: 0x3f6b4a, line: [[51.0782, -114.12433], [51.07814, -114.12427], [51.07807, -114.12446], [51.07813, -114.12451], [51.0782, -114.12433]] },
];

const CONCRETE = 0xc4c1ba;
const BUMP = 0.9, BUMP_H = 0.07; // m: how far a speed bump runs along the road, and its height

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
      wall(b, [[x - n[0], z - n[1]], [x + n[0], z + n[1]]], BUMP_H, BUMP, TONES.yellow, ground, []);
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
  for (const r of RAILS) fence(b, r.line, r.h, r.color, ground, []);
  for (const w of WALLS) wall(b, w.line, w.h, w.w, w.color, ground, []);
  for (const o of BOOMS) liftGate(b, o, ground);
  return b;
}
