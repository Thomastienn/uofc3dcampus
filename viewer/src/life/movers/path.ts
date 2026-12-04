// Polyline arc length and sampling, and a train's run with its station stops, for the movers (train.ts, traffic.ts).
// Pure (no three.js), so bake.ts and the tests use it too.

/** A flat x, z polyline (m) with its cumulative arc lengths. */
export interface Path { pts: number[]; cum: number[]; len: number }

export function path(pts: number[]): Path {
  const cum = [0];
  for (let i = 2; i < pts.length; i += 2) cum.push(cum[cum.length - 1] + Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]));
  return { pts, cum, len: cum[cum.length - 1] };
}

/** Point and unit direction at arc distance s (clamped to the line) into out as [x, z, dx, dz]; allocates nothing, for per-frame use. */
export function sample(p: Path, s: number, out: number[]) {
  const { pts, cum } = p;
  s = Math.max(0, Math.min(p.len, s));
  let lo = 0, hi = cum.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (cum[m] <= s) lo = m;
    else hi = m;
  }
  const l = cum[hi] - cum[lo] || 1, f = (s - cum[lo]) / l, dx = pts[2 * hi] - pts[2 * lo], dz = pts[2 * hi + 1] - pts[2 * lo + 1];
  out[0] = pts[2 * lo] + dx * f, out[1] = pts[2 * lo + 1] + dz * f, out[2] = dx / l, out[3] = dz / l;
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

/** A bus's lap of len m: there with its stops, then back with its own (arc distances from the far end), as schedule runs each.
 *  at(t): where on lane()'s 2·len loop it is t s into its laps (wraps); time: one lap. */
export function roundTrip(len: number, there: number[], back: number[], v: number, a: number, dwell: number) {
  const go = schedule(len, there, v, a, dwell), ret = schedule(len, back, v, a, dwell), time = go.time + ret.time;
  function at(t: number) {
    t = ((t % time) + time) % time;
    // at() gives -1 a rounding hair past a run's end: that end
    const s = t < go.time ? go.at(t) : ret.at(t - go.time);
    return (t < go.time ? 0 : len) + (s < 0 ? len : s);
  }
  return { at, time };
}

/** n split by weight, none past its cap: about n in all (caps take some off). Rounding is dithered by a golden-ratio sequence,
 *  so many small shares (short streets) still add up to their total. */
export const share = (weights: number[], caps: number[], n: number) => {
  const sum = weights.reduce((a, w) => a + w, 0) || 1;
  return weights.map((w, i) => Math.min(caps[i], Math.floor((n * w) / sum + ((i * 0.618034) % 1))));
};
