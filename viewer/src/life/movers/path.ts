// Polyline arc length and sampling, and a train's run with its station stops, for the movers (train.ts, traffic.ts).
// Pure (no three.js), so bake.ts and the tests use it too.

/** A flat x, z polyline (m) with its cumulative arc lengths. */
export interface Path { pts: number[]; cum: number[]; len: number }

export function path(pts: number[]): Path {
  const cum = [0];
  for (let i = 2; i < pts.length; i += 2) cum.push(cum[cum.length - 1] + Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]));
  return { pts, cum, len: cum[cum.length - 1] };
}

/** The segment (its first vertex) holding arc distance s, already clamped to the line. */
function seg(cum: number[], s: number) {
  let lo = 0, hi = cum.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (cum[m] <= s) lo = m;
    else hi = m;
  }
  return lo;
}

/** Point and unit direction at arc distance s (clamped to the line) into out as [x, z, dx, dz]; allocates nothing, for per-frame use. */
export function sample(p: Path, s: number, out: number[]) {
  const { pts, cum } = p;
  s = Math.max(0, Math.min(p.len, s));
  const lo = seg(cum, s), hi = lo + 1;
  const l = cum[hi] - cum[lo] || 1, f = (s - cum[lo]) / l, dx = pts[2 * hi] - pts[2 * lo], dz = pts[2 * hi + 1] - pts[2 * lo + 1];
  out[0] = pts[2 * lo] + dx * f, out[1] = pts[2 * lo + 1] + dz * f, out[2] = dx / l, out[3] = dz / l;
  return out;
}

/** Like sample, with the corners rounded: within r m of a vertex (R, or under half the segment either side) the point runs a quadratic
 *  Bézier from r before it to r after, so the heading turns smoothly. a, b: [dx, dz, m] the line coming into its start and going on
 *  from its end (unit direction, that segment's length), so a turn between two lines rounds the same from either; null: none.
 *  A near about-turn (a dead end's turn round) keeps its sharp corner: the curve would fold back on itself. */
export function smooth(p: Path, s: number, R: number, a: number[] | null, b: number[] | null, out: number[]) {
  sample(p, s, out);
  const { pts, cum } = p, n = cum.length - 1;
  s = Math.max(0, Math.min(p.len, s));
  const lo = seg(cum, s), i = s - cum[lo] < cum[lo + 1] - s ? lo : lo + 1, d = s - cum[i];
  const dir = (j: number) => { const l = cum[j + 1] - cum[j] || 1; return [(pts[2 * j + 2] - pts[2 * j]) / l, (pts[2 * j + 3] - pts[2 * j + 1]) / l, l]; };
  const u = i > 0 ? dir(i - 1) : a, v = i < n ? dir(i) : b;
  if (!u || !v) return out;
  const r = Math.min(R, u[2] / 2, v[2] / 2), dot = u[0] * v[0] + u[1] * v[1];
  if (Math.abs(d) >= r || dot > 0.9999 || dot < -0.7) return out;
  // P0 = V - u r, P1 = V, P2 = V + v r: B(t) = V + r((1-t)² (-u) + t² v), B'(t) ∝ (1-t) u + t v
  const t = (d + r) / (2 * r), vx = pts[2 * i], vz = pts[2 * i + 1], f = (1 - t) * (1 - t), g = t * t;
  const tx = (1 - t) * u[0] + t * v[0], tz = (1 - t) * u[1] + t * v[1], tl = Math.hypot(tx, tz);
  out[0] = vx + r * (g * v[0] - f * u[0]), out[1] = vz + r * (g * v[1] - f * u[1]), out[2] = tx / tl, out[3] = tz / tl;
  return out;
}

/** A car at s on a there-and-back loop of p (2 len long), off m right of its travel (Canada drives on the right), into out like sample. */
export function lane(p: Path, s: number, off: number, out: number[]) {
  const loop = 2 * p.len;
  s = ((s % loop) + loop) % loop;
  const back = s > p.len;
  sample(p, back ? loop - s : s, out);
  if (back) (out[2] = -out[2]), (out[3] = -out[3]);
  // right of travel (dx, dz) with x east and z south is (-dz, dx)
  out[0] -= out[3] * off, out[1] += out[2] * off;
  return out;
}

/** Arc distance along p of the point nearest (x, z), and how far that is. */
export function nearestArc(p: Path, x: number, z: number) {
  let best = { s: 0, d: Infinity };
  for (let i = 1; i < p.cum.length; i++) {
    const ax = p.pts[2 * i - 2], az = p.pts[2 * i - 1], dx = p.pts[2 * i] - ax, dz = p.pts[2 * i + 1] - az, l2 = dx * dx + dz * dz;
    const f = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    const d = Math.hypot(ax + f * dx - x, az + f * dz - z);
    if (d < best.d) best = { s: p.cum[i - 1] + f * Math.sqrt(l2), d };
  }
  return best;
}

/** A train's run over len m: it comes in at cruise speed v (m/s), brakes and pulls away at a (m/s²) for each stop (arc distances,
 *  ascending), waits dwell s at each and leaves at the end. `at(t)`: where it is t s after coming in, -1 before or once gone; `time`: the run's length.
 *  shortcut: a stop nearer an end than v²/2a makes the train jump to the slower speed there; fine while the stops sit mid-track */
export function schedule(len: number, stops: number[], v: number, a: number, dwell: number) {
  const ends = [0, ...stops, len];
  const legs = ends.slice(1).map((e, i) => {
    const D = e - ends[i], from = i > 0, to = i < stops.length, ramps = +from + +to;
    const vp = ramps ? Math.min(v, Math.sqrt((2 * a * D) / ramps)) : v, ramp = (vp * vp) / (2 * a);
    const ta = from ? vp / a : 0, da = from ? ramp : 0, tc = (D - da - (to ? ramp : 0)) / vp;
    return { s0: ends[i], D, vp, ta, da, tc, T: ta + tc + (to ? vp / a : 0), rest: to ? dwell : 0 };
  });
  const time = legs.reduce((n, l) => n + l.T + l.rest, 0);
  function at(t: number) {
    if (t < 0) return -1;
    for (const { s0, D, vp, ta, da, tc, T, rest } of legs) {
      if (t < T) {
        if (t < ta) return s0 + (a * t * t) / 2;
        if (t < ta + tc) return s0 + da + vp * (t - ta);
        const u = t - ta - tc;
        return s0 + da + vp * tc + vp * u - (a * u * u) / 2;
      }
      if ((t -= T) < rest) return s0 + D;
      t -= rest;
    }
    return -1;
  }
  return { at, time };
}

/** n split by weight, none past its cap: about n in all (caps take some off). Rounding is dithered by a golden-ratio sequence,
 *  so many small shares (short streets) still add up to their total. */
export const share = (weights: number[], caps: number[], n: number) => {
  const sum = weights.reduce((a, w) => a + w, 0) || 1;
  return weights.map((w, i) => Math.min(caps[i], Math.floor((n * w) / sum + ((i * 0.618034) % 1))));
};
