// Route line smoothing: pull the node path straight where the floor's walls leave room, then round the corners left.
// The graph's corridor centrelines wiggle and its door links can double back; the route drawn and walked should not.
import type { NavNode } from "../../../../schema/floorplan";

const CLEAR = 0.3; // m, body clearance from a wall
const GAP = 0.6; // m around a door, exit or link: its jambs (or the wall a guessed door is on) are in reach
const ROUND = 1; // m, most a corner is cut back along each side
const LOOK = 60; // nodes ahead tried per pull
/** Nodes the path keeps: the walk view opens doors at their nodes, and stairs, exits and links change floor or building. */
const ANCHOR = new Set<NavNode["kind"]>(["door", "stair", "elevator", "exit", "connector"]);
const OPENING = new Set<NavNode["kind"]>(["door", "exit", "connector"]);

type P = [number, number];

/** Distance from p to the segment a-b. */
export function toSeg(p: P, a: P, b: P) {
  const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz);
}

const side = (a: P, b: P, c: P) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));

/** Distance between segments p-q and a-b: 0 where they cross. */
function segDist(p: P, q: P, a: P, b: P) {
  if (side(p, q, a) * side(p, q, b) < 0 && side(a, b, p) * side(a, b, q) < 0) return 0;
  return Math.min(toSeg(p, a, b), toSeg(q, a, b), toSeg(a, p, q), toSeg(b, p, q));
}

/** Whether walking straight from p to q keeps CLEAR off every wall (world [ax, az, bx, bz, ...]); the GAP next to an
 *  opening at either end may touch or cross one. */
export function clear(p: P, q: P, walls: Float32Array, openP = false, openQ = false): boolean {
  const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const t0 = openP ? GAP / len : 0, t1 = openQ ? 1 - GAP / len : 1;
  if (t0 >= t1) return true;
  const at = (t: number): P => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const [a, b] = [at(t0), at(t1)];
  const x0 = Math.min(a[0], b[0]) - CLEAR, x1 = Math.max(a[0], b[0]) + CLEAR, z0 = Math.min(a[1], b[1]) - CLEAR, z1 = Math.max(a[1], b[1]) + CLEAR;
  for (let i = 0; i < walls.length; i += 4) {
    const [ax, az, bx, bz] = [walls[i], walls[i + 1], walls[i + 2], walls[i + 3]];
    if (Math.max(ax, bx) < x0 || Math.min(ax, bx) > x1 || Math.max(az, bz) < z0 || Math.min(az, bz) > z1) continue;
    if (segDist(a, b, [ax, az], [bx, bz]) < CLEAR) return false;
  }
  return true;
}

const go = (a: NavNode, b: NavNode, walls: Float32Array) => clear(a.point, b.point, walls, OPENING.has(a.kind), OPENING.has(b.kind));

/** From each kept node, the farthest one ahead in reach in a straight line, never past an anchor. */
function pull(run: NavNode[], walls: Float32Array): NavNode[] {
  const out = [run[0]];
  for (let a = 0; a < run.length - 1; ) {
    let lim = a + 1;
    while (lim < run.length - 1 && lim < a + LOOK && !ANCHOR.has(run[lim].kind)) lim++;
    let b = lim;
    while (b > a + 1 && !go(run[a], run[b], walls)) b--; // a + 1 is the graph's own edge: kept as it is
    out.push(run[b]);
    a = b;
  }
  return out;
}

/** Each corner but an anchor rounded by a quadratic curve, where the curve stays off the walls. */
function round(run: NavNode[], walls: Float32Array): NavNode[] {
  const out = [run[0]];
  for (let k = 1; k < run.length - 1; k++) {
    const [a, b, c] = [run[k - 1].point, run[k].point, run[k + 1].point];
    const ab = Math.hypot(a[0] - b[0], a[1] - b[1]), bc = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const r = Math.min(ROUND, 0.4 * ab, 0.4 * bc);
    const turn = ab && bc ? ((a[0] - b[0]) * (c[0] - b[0]) + (a[1] - b[1]) * (c[1] - b[1])) / (ab * bc) : -1; // cos of the inner angle
    if (ANCHOR.has(run[k].kind) || turn < -0.97 || r < 0.05) {
      out.push(run[k]);
      continue;
    }
    const s: P = [b[0] + ((a[0] - b[0]) / ab) * r, b[1] + ((a[1] - b[1]) / ab) * r];
    const e: P = [b[0] + ((c[0] - b[0]) / bc) * r, b[1] + ((c[1] - b[1]) / bc) * r];
    const curve = [0, 0.25, 0.5, 0.75, 1].map((t): P => [0, 1].map((i) => (1 - t) ** 2 * s[i] + 2 * (1 - t) * t * b[i] + t * t * e[i]) as P);
    if (curve.every((p, i) => !i || clear(curve[i - 1], p, walls))) out.push(...curve.map((point, i) => ({ ...run[k], id: `${run[k].id}~${i}`, point })));
    else out.push(run[k]);
  }
  if (run.length > 1) out.push(run[run.length - 1]);
  return out;
}

/** The route's nodes as drawn and walked: each floor's run pulled straight and rounded where `walls(floorId)` (world
 *  [ax, az, bx, bz, ...]) allows. A floor without walls (not loaded, outdoors) keeps the graph's path. Added curve
 *  points copy their corner's node, under a new id. */
export function smooth(nodes: NavNode[], walls: (floorId: string) => Float32Array | undefined): NavNode[] {
  const out: NavNode[] = [];
  for (let i = 0; i < nodes.length; ) {
    let j = i + 1;
    while (j < nodes.length && nodes[j].floorId === nodes[i].floorId) j++;
    const run = nodes.slice(i, j), w = walls(nodes[i].floorId);
    out.push(...(w && run.length > 2 ? round(pull(run, w), w) : run));
    i = j;
  }
  return out;
}
