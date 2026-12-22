// How a car follows its road for drive.ts: its front axle runs on the lane, rounded off over the corners, and its rear axle is pulled
// along behind, so it turns in, cuts the corner a little and straightens up as a real one does. Pure (no three.js).
import type { Car } from "./drive.ts";
import type { Edge, Graph } from "./graph.ts";

// 1/s: how briskly a driver takes up a new place across the road (a lane change takes some 4 s); the most it moves across per m on
const SWAY = 1.3, SLANT = 0.3;
const WANDER = 0.12, WAVE = 45; // m a car drifts either side of its lane's middle, over about 2 pi WAVE m of road
const AIM = 0.6; // s ahead: the lane it steers for is the one it is in by then

/** m either side of a point a line is averaged over, by the turn it takes there (route.ts side): a right turn is tight, a left wide,
 *  round the end of a dead end tightest. */
export const REACH = { left: 10, on: 9, right: 7.5, loop: 3.5 };

/** The offset (m right of the line) of lane i of edge e, the last one if it has fewer. 0: the kerb lane. */
export const laneAt = (E: Edge, i: number) => E.lanes[Math.min(i, E.lanes.length - 1)];

const q0 = [0, 0, 0, 0, 0, 0], q1 = [0, 0, 0, 0, 0, 0], run = [0, 0, 0, 0, 0];
/** Point and direction s m along an edge into q, and the sum of the points up to there (m²): the mean over a stretch is a difference. */
function upto({ p: { pts, cum }, sum }: Edge, s: number, q: number[]) {
  let lo = 0, hi = cum.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (cum[m] <= s) lo = m;
    else hi = m;
  }
  const l = cum[hi] - cum[lo] || 1, d = s - cum[lo], x = pts[2 * lo], z = pts[2 * lo + 1], dx = (pts[2 * hi] - x) / l, dz = (pts[2 * hi + 1] - z) / l;
  (q[0] = x + dx * d), (q[1] = z + dz * d), (q[2] = dx), (q[3] = dz);
  (q[4] = sum[2 * lo] + d * (x + (dx * d) / 2)), (q[5] = sum[2 * lo + 1] + d * (z + (dz * d) / 2));
}

/** The line car c drives, s m along its edge (on into the ones after it, back into those before, straight on past what it knows),
 *  averaged over its reach: into out as x, z, unit direction and how much shorter it is there than the road's own line (1: straight). */
export function line(g: Graph, c: Car, s: number, out: number[]) {
  const E = g.edges, a = s - c.reach, b = s + c.reach;
  (run[0] = c.pp), (run[1] = c.p), (run[2] = c.e), (run[3] = c.n), (run[4] = c.on[0] ?? -1);
  let lo = 2, hi = 2, at = 0, end = E[c.e].p.len, x = 0, z = 0, ax = 0, az = 0;
  while (a < at && lo > 0 && run[lo - 1] >= 0) at -= E[run[--lo]].p.len;
  while (b > end && hi < 4 && run[hi + 1] >= 0) end += E[run[++hi]].p.len;
  for (let k = lo; k <= hi; k++) {
    const e = E[run[k]], len = e.p.len;
    upto(e, Math.max(0, Math.min(len, a - at)), q0), upto(e, Math.max(0, Math.min(len, b - at)), q1);
    (x += q1[4] - q0[4]), (z += q1[5] - q0[5]);
    if (k === lo) {
      const over = Math.max(0, at - a);
      (ax = q0[0] - q0[2] * over), (az = q0[1] - q0[3] * over), (x += (over * (ax + q0[0])) / 2), (z += (over * (az + q0[1])) / 2);
    }
    at += len;
  }
  const over = Math.max(0, b - end), bx = q1[0] + q1[2] * over, bz = q1[1] + q1[3] * over, w = 2 * c.reach;
  (x += (over * (bx + q1[0])) / 2), (z += (over * (bz + q1[1])) / 2);
  const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1;
  (out[0] = x / w), (out[1] = z / w), (out[2] = dx / l), (out[3] = dz / l), (out[4] = l / w);
  return out;
}

const o = [0, 0, 0, 0, 0];
/** Places car c, dt s after it last was: across the road toward its lane (kerb: m further right, pulling over), then its axles. */
export function steer(g: Graph, c: Car, dt: number, want: number, kerb = 0) {
  const e = c.n >= 0 && c.s + AIM * c.v > g.edges[c.e].p.len ? c.n : c.e, fresh = !c.x && !c.z;
  const y = laneAt(g.edges[e], c.lane) + c.side + kerb + WANDER * Math.sin((c.s + c.rank * 1e3) / WAVE);
  if (fresh) (c.y = y), (c.reach = want);
  else {
    // a critically damped spring, held to what the car's own motion allows: one standing does not slide sideways
    const most = SLANT * c.v;
    c.vy = Math.max(-most, Math.min(most, c.vy + (SWAY * SWAY * (y - c.y) - 2 * SWAY * c.vy) * dt));
    c.y += c.vy * dt;
    // its reach changes on the way to the turn, gently: on a straight road that moves nothing
    c.reach += Math.max(-0.4 * c.v * dt, Math.min(0.4 * c.v * dt, want - c.reach));
  }
  line(g, c, c.s + c.nose, o);
  c.k = Math.max(0.6, o[4]);
  // right of travel (dx, dz) with x east and z south is (-dz, dx)
  const fx = o[0] - o[3] * c.y, fz = o[1] + o[2] * c.y;
  if (fresh) (c.dx = o[2]), (c.dz = o[3]);
  else {
    // the rear axle was here; the front one pulls it straight toward itself
    const rx = fx - (c.x + c.dx * (c.nose - c.base)), rz = fz - (c.z + c.dz * (c.nose - c.base)), l = Math.hypot(rx, rz) || 1;
    (c.dx = rx / l), (c.dz = rz / l);
  }
  (c.x = fx - c.dx * c.nose), (c.z = fz - c.dz * c.nose);
}
