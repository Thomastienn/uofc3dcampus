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
export const FENCES: { line: number[][]; h: number; color: number }[] = [
  // 32 Ave NW median, post and rail: midway between the two OSM carriageways, short of the signals at both ends
  { h: 1.1, color: 0x7d838a, line: [[51.081498, -114.13], [51.081503, -114.12976], [51.081533, -114.12942], [51.081603, -114.12883], [51.081731, -114.12826], [51.081892, -114.12775], [51.081956, -114.12757]] },
  // Lot 54, galvanised chain-link round the compound: the OSM parking ring way/25619406
  { h: 2, color: 0x9aa0a6, line: [[51.07622, -114.1422], [51.07578, -114.1422], [51.07578, -114.14232], [51.07572, -114.14232], [51.07572, -114.14306], [51.07622, -114.14306], [51.07622, -114.1422]] },
  // mesh round four air shafts in the lawns (City aerial, Sep 2026)
  { h: 1.8, color: 0x5d6468, line: [[51.0812097, -114.1331835], [51.0812313, -114.1331635], [51.0812313, -114.1331220], [51.0812034, -114.1331148], [51.0811827, -114.1331334], [51.0811827, -114.1331778], [51.0812097, -114.1331835]] },
  { h: 1.8, color: 0x5d6468, line: [[51.0812025, -114.1312654], [51.0812394, -114.1312654], [51.0812394, -114.1312024], [51.0812025, -114.1312024], [51.0812025, -114.1312654]] },
  { h: 1.8, color: 0x5d6468, line: [[51.0795504, -114.1303722], [51.0796098, -114.1303722], [51.0796098, -114.1303106], [51.0795504, -114.1303106], [51.0795504, -114.1303722]] },
  { h: 1.8, color: 0x5d6468, line: [[51.0811935, -114.1321470], [51.0812196, -114.1321500], [51.0812196, -114.1320850], [51.0811935, -114.1320850], [51.0811935, -114.1321470]] },
  // rail over the way down under MacEwan Student Centre: its south side and the end wall
  { h: 1.1, color: 0x6e737a, line: [[51.0788453, -114.1329], [51.0788453, -114.1323317], [51.0789146, -114.1323317]] },
  // Field 1, grey chain-link: only the road (north) side of the OSM pitch ring way/189431061 was seen
  { h: 1.35, color: 0x8f959b, line: [[51.07859, -114.13759], [51.07825, -114.13887]] },
  // Child Care Centre yard, galvanised chain-link behind the shrubs (Street View): west side of the OSM grounds way/119065140
  { h: 1.5, color: 0x9aa0a6, line: [[51.07858, -114.12479], [51.07856, -114.12484], [51.07848, -114.12496], [51.07843, -114.12499], [51.07835, -114.12498], [51.07829, -114.12494], [51.07823, -114.12488]] },
  // the compound in the north of Lot 10, and the heating plant's yard (City aerial, Sep 2026)
  { h: 2, color: 0x6e737a, line: [[51.0810856, -114.1400487], [51.0810856, -114.1395234], [51.0807591, -114.1395234], [51.0807591, -114.1400487], [51.0810856, -114.1400487]] },
  { h: 1.8, color: 0x6e737a, line: [[51.0752481, -114.13927], [51.0754118, -114.1392643], [51.0754118, -114.139124], [51.0753065, -114.139124]] },
  // west playground, green chain-link: OSM way/1552357218
  { h: 1.2, color: 0x3f6b4a, line: [[51.0782, -114.12433], [51.07814, -114.12427], [51.07807, -114.12446], [51.07813, -114.12451], [51.0782, -114.12433]] },
];

const CONCRETE = 0xc4c1ba;
/** Low walls the City aerial of Sep 2026 shows and OSM lacks: [lat, lon] lines, m high and wide. */
const WALLS: { line: number[][]; h: number; w: number; color: number }[] = [
  // round the shaft in the engineering service yard
  { h: 1.1, w: 0.4, color: CONCRETE, line: [[51.0808625, -114.1323490], [51.0808373, -114.1323862], [51.0808086, -114.1323432], [51.0808355, -114.1323060], [51.0808625, -114.1323490]] },
  // orange timbers at the foot of the mesh round two air shafts north of it
  { h: 0.3, w: 0.35, color: 0xb0743f, line: [[51.0812097, -114.1331835], [51.0812313, -114.1331635], [51.0812313, -114.1331220], [51.0812034, -114.1331148], [51.0811827, -114.1331334], [51.0811827, -114.1331778], [51.0812097, -114.1331835]] },
  { h: 0.3, w: 0.35, color: 0xb0743f, line: [[51.0811935, -114.1321470], [51.0812196, -114.1321500], [51.0812196, -114.1320850], [51.0811935, -114.1320850]] },
  // beside the loading ramp of that yard; round the pipes of the heating plant
  { h: 1, w: 0.3, color: CONCRETE, line: [[51.0811314, -114.1323404], [51.0810739, -114.1322474]] },
  { h: 1, w: 0.3, color: CONCRETE, line: [[51.0811674, -114.1322903], [51.081126, -114.1322216]] },
  { h: 0.9, w: 0.3, color: CONCRETE, line: [[51.0751222, -114.1392142], [51.0750035, -114.1392142], [51.0750035, -114.1391068]] },
  // the yellow bump across the way into the Art Parkade, both lanes; OpenStreetMap's two are in DROPPED
  { h: 0.07, w: 0.8, color: TONES.yellow, line: [[51.0751959, -114.1311036], [51.0751285, -114.1310478]] },
];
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
  for (const w of WALLS) wall(b, w.line.map(project), w.h, w.w, w.color, ground, ways);
  return b;
}
