// Where a ground animal is at scene time t: it stands a while at one spot near its home on a lawn (grazing, pecking,
// sitting up), then goes to the next. Closed form in t, so a frozen scene or a jump in time needs no state. No three.js.
import { hash } from "../map/ground/instancing/variants.ts";

/** A species' gait: m/s on the move, m from its home it roams, the hop's height (m, 0: walks) and hops per second. */
export interface Gait { speed: number; reach: number; rest: number; hop: number; hops: number }
/** A lawn: centre x, z and the radius (m) every spot stays inside. */
export type Lawn = readonly [x: number, z: number, r: number];

/** Spot k of animal `seed` on lawn l: a home inside the lawn and spots within `reach` of it, so the lawn is never left. */
function spot(l: Lawn, g: Gait, seed: number, k: number): [number, number] {
  const reach = Math.min(g.reach, l[2]), home = l[2] - reach;
  const disc = (r: number, a: number, b: number): [number, number] => {
    const d = r * Math.sqrt(hash(seed, a, b)), t = 6.283 * hash(seed, a, b + 1);
    return [d * Math.cos(t), d * Math.sin(t)];
  };
  const [hx, hz] = disc(home, 0, 0), [sx, sz] = disc(reach, k, 2);
  return [l[0] + hx + sx, l[1] + hz + sz];
}

/** x, z, heading (rotation.y, front +z), lift (m off the ground mid-hop) and still: s into its stop, or -1 on the move. */
export function wander(l: Lawn, g: Gait, seed: number, t: number) {
  const period = g.rest + (2 * Math.min(g.reach, l[2])) / g.speed; // a stop and the longest move
  const u = t + period * hash(seed, 9, 9) * 7; // each animal its own place in the cycle
  const k = Math.floor(u / period), into = u - k * period;
  const [ax, az] = spot(l, g, seed, k), [bx, bz] = spot(l, g, seed, k + 1);
  const dx = bx - ax, dz = bz - az, travel = Math.hypot(dx, dz) / g.speed, stop = period - travel;
  if (into < stop) {
    const [px, pz] = spot(l, g, seed, k - 1);
    return { x: ax, z: az, heading: Math.atan2(ax - px, az - pz), lift: 0, still: into };
  }
  const m = into - stop, f = m / travel;
  return { x: ax + dx * f, z: az + dz * f, heading: Math.atan2(dx, dz), lift: g.hop * Math.abs(Math.sin(Math.PI * g.hops * m)), still: -1 };
}
