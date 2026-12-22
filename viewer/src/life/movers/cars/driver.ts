// A driver's temperament and the intelligent driver model (Treiber's IDM) its car drives by (drive.ts): how hard it pulls away
// and brakes, the gap it keeps, how fast it takes a bend, whether it goes on through an amber and the gap it takes into traffic. Pure (no three.js).

/** One driver: T s time gap, s0 m gap (bumper to bumper) standing, a m/s² pulling away, b m/s² braking as planned, v0 share of a
 *  road's top speed, react s before it acts on a change ahead, amber m/s²: past the braking an amber needs to stop for it goes
 *  on, lat m/s² sideways it takes a bend at, drift rad/s its cruise speed wanders at, gap s: the least time off a car with the right
 *  of way it pulls out ahead of (junction.ts), pause s it stands at a stop sign before it goes, jerk m/s³ it takes up and lets off the pedals at,
 *  short m more than it needs it stops back from a line, kind 0..1 how far it puts others' way before its own changing lanes and
 *  letting them in (lanes.ts), doze: the share of reds it looks away at, late off the green. */
export interface Driver { T: number; s0: number; a: number; b: number; v0: number; react: number; amber: number; lat: number; drift: number; gap: number; pause: number; jerk: number; short: number; kind: number; doze: number }

export const MAX_DEC = 8, HARD = 7; // m/s²: the most a car can brake; the most a calm driver brakes to stop for an amber
const SPREAD = 0.5; // each trait's own scatter about the driver's temperament, so drivers do not all sit on one line
const DELTA = 4; // IDM's acceleration exponent

/** Stable 0..1 from a seed (a car's rank) and a salt. */
export const h01 = (seed: number, k: number) => (((Math.sin(seed * 7919.3 + k * 157.31) * 24634.6345) % 1) + 1) % 1;
const mix = (calm: number, bold: number, u: number) => calm + (bold - calm) * u;

/** The driver of the car ranked seed: one temperament (0 calm .. 1 bold) sets every trait, each scattered by SPREAD. */
export function driver(seed: number): Driver {
  const g = h01(seed, 0), u = (k: number) => Math.max(0, Math.min(1, g + SPREAD * (h01(seed, k) - 0.5)));
  const b = mix(1.5, 3.5, u(4));
  return {
    T: mix(2, 0.9, u(1)), s0: mix(3, 1.5, u(2)), a: mix(1.2, 2.8, u(3)), b, v0: mix(0.9, 1.12, u(5)), react: mix(1.2, 0.4, u(6)),
    amber: mix(HARD, 1.3 * b, u(7)), lat: mix(2.2, 3.6, u(8)), drift: 0.15 + 0.1 * h01(seed, 9), gap: mix(5, 3, u(10)), pause: mix(2, 1, u(11)),
    jerk: mix(1.8, 4, u(12)), short: 1.2 * h01(seed, 13) ** 2, kind: mix(0.9, 0.1, u(14)), doze: 0.25 * h01(seed, 15) ** 2,
  };
}

/** The free-road acceleration toward v0; above it (a slower road) easing down at no more than b. */
export const free = (d: Driver, v: number, v0: number) => (v <= v0 ? d.a * (1 - (v / v0) ** DELTA) : -d.b * (1 - (v0 / v) ** DELTA));
/** IDM's braking (m/s²) for an obstacle gap m ahead (bumper to bumper) going vl m/s: a (s* / gap)². */
export function behind(d: Driver, v: number, gap: number, vl: number) {
  const s = d.s0 + Math.max(0, v * d.T + (v * (v - vl)) / (2 * Math.sqrt(d.a * d.b)));
  return d.a * (s / Math.max(gap, 0.1)) ** 2;
}
/** The braking (m/s²) to be down to vc in dist m, eased as IDM's is: mild while far off, b once it needs b. */
export function ease(d: Driver, v: number, vc: number, dist: number) {
  const need = (v * v - vc * vc) / (2 * Math.max(dist, 0.5));
  return need > 0 ? (need * need) / d.b : 0;
}
/** The speed (m/s) a driver takes a bend of radius r m at. */
export const bendSpeed = (d: Driver, r: number) => Math.sqrt(d.lat * r);
