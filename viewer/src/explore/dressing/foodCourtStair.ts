// MSC stair 249Y as the key photo (ucalgary_machall_011A9454) shows it: two parallel flights and a half-round landing at the
// east-north-east end, maroon stringers and fascia, pale treads with a tan edge, glass between cream handrails.
// Plan (props.json stair, FACTS "Stair 249Y"): the outline, 5.1 m wide and 7.3 long on the hall's axis, flights 1.63 m wide
// with a 1.84 m well, 12 treads of 0.31 m, landing radius 2.5 m centred at (-117.6, -26.5).
// Photo: from floor 02 the south flight climbs east to the landing, the north flight climbs back west to floor 03.
// Guess: 13 risers per flight (rise 2 m on the scaled 4 m storey), the solid base under the flights, the colours.
import type { Parts } from "../hall/parts.ts";
import type { P } from "./dressing.ts";
import { at } from "./shapes.ts";

const C: P = [-117.6, -26.5], ROT = Math.atan2(0.482, 0.876);
const MAROON = 0x7d3f38, PALE = 0xe6dfcd, TAN = 0xb89a68, CREAM = 0xefe6cf, WALL = 0xe4dfd3, GLASS = 0xbfdbe8;
const FLOOR = 4, RISERS = 13, TREAD = 0.31, RISE = 2 / RISERS;
const WEST = -4.1, EAST = WEST + 12 * TREAD; // the flights run from the west end to the landing at u = EAST
const WELL = 0.87, OUT = 2.6, R = 2.6, HEAD = 0.95;
const LANDING = FLOOR + 2;

export const stairAt = (u: number, v: number): P => [C[0] + u * 0.876 + v * 0.482, C[1] - u * 0.482 + v * 0.876];
/** Where the plan's stair prop stands: the well between the flights is left free. */
export const STAIR: P = [-118.37, -26.11];

/** Closed outlines a walker cannot enter: the two flights and the landing, not the well and the foot. */
export function stairObstacles(): P[][] {
  const rect = (v0: number, v1: number): P[] => [stairAt(WEST, v0), stairAt(EAST - 0.02, v0), stairAt(EAST - 0.02, v1), stairAt(WEST, v1)];
  const arc: P[] = Array.from({ length: 9 }, (_, i) => { const a = (i / 8 - 0.5) * Math.PI; return stairAt(EAST + R * Math.cos(a), R * Math.sin(a)); });
  return [rect(0.75, 2.66), rect(-2.66, -0.75), arc];
}

export function drawStair(s: Parts, g: Parts) {
  const o = at(s, ...C, ROT), gl = at(g, ...C, ROT);
  /** A flat panel standing in the plane v, from points (u, y). */
  const panel = (c: number, v: number, ...pts: [number, number][]) => o.face(c, ...pts.map(([u, y]): [number, number, number] => [u, y, v]));
  /** A thin handrail along the plane v, as two crossed strips. */
  const rail = (v: number, u0: number, y0: number, u1: number, y1: number) => {
    panel(CREAM, v, [u0, y0], [u1, y1], [u1, y1 + 0.05], [u0, y0 + 0.05]);
    o.face(CREAM, [u0, y0 + 0.025, v - 0.025], [u1, y1 + 0.025, v - 0.025], [u1, y1 + 0.025, v + 0.025], [u0, y0 + 0.025, v + 0.025]);
  };
  const glass = (v: number, u0: number, y0: number, u1: number, y1: number) => {
    gl.face(GLASS, [u0, y0, v], [u1, y1, v], [u1, y1 + HEAD, v], [u0, y0 + HEAD, v]);
    rail(v, u0, y0 + HEAD, u1, y1 + HEAD);
  };

  /** One flight between v0 and v1 whose low end is at u = low and which climbs towards `dir` (+1 east, -1 west), from height y. */
  function flight(v0: number, v1: number, low: number, dir: number, y: number) {
    const high = low + dir * 12 * TREAD, nose = (x: number) => y + RISE + x * RISE / TREAD;
    for (let k = 0; k < 12; k++) {
      const a = low + dir * k * TREAD, b = a + dir * TREAD, top = y + RISE * (k + 1);
      o.box(PALE, Math.min(a, b), top - RISE, v0, Math.max(a, b), top, v1);
      o.box(TAN, Math.min(a, a + dir * 0.05), top, v0, Math.max(a, a + dir * 0.05), top + 0.012, v1);
    }
    // maroon stringers on both edges (down to the floor near the foot) and a maroon soffit between them
    const L = 12 * TREAD, bottom = (x: number) => Math.max(FLOOR, nose(x) - 0.45);
    const cut = (FLOOR + 0.45 - y - RISE) * TREAD / RISE, xs = cut > 0 && cut < L ? [0, cut, L] : [0, L], pos = (x: number) => low + dir * x;
    for (const v of [v0 - 0.05, v1 + 0.05]) {
      panel(MAROON, v, ...xs.map((x): [number, number] => [pos(x), bottom(x)]), [pos(L), nose(L) + 0.12], [pos(0), nose(0) + 0.12]);
      glass(v, low, nose(0) + 0.12, high, nose(L) + 0.12);
      for (const x of [0, L]) o.box(CREAM, pos(x) - 0.03, nose(x) + 0.12, v - 0.03, pos(x) + 0.03, nose(x) + 0.12 + HEAD, v + 0.03);
    }
    xs.slice(1).forEach((x, i) => o.face(MAROON, [pos(xs[i]), bottom(xs[i]), v0], [pos(x), bottom(x), v0], [pos(x), bottom(x), v1], [pos(xs[i]), bottom(xs[i]), v1]));
    o.face(MAROON, [high, bottom(L), v0], [high, bottom(L), v1], [high, nose(L) + 0.12, v1], [high, nose(L) + 0.12, v0]);
  }
  flight(WELL - 0.05, OUT - 0.05, WEST, 1, FLOOR); // south flight, up from the west end
  flight(-OUT + 0.05, -WELL + 0.05, EAST, -1, LANDING); // north flight, back west to floor 03

  // the landing: a pale floor, a maroon fascia round the half circle and a drum under it, glass and a rail on the fascia
  const arc = (r: number) => Array.from({ length: 13 }, (_, i): [number, number] => { const a = (i / 12 - 0.5) * Math.PI; return [EAST + r * Math.cos(a), r * Math.sin(a)]; });
  const edge = arc(R), inner = arc(R - 0.15), top = LANDING + 0.12;
  /** Glass and a handrail along a level line from (u0, v0) to (u1, v1), standing on y. */
  const fence = (u0: number, v0: number, u1: number, v1: number, y: number) => {
    const l = Math.hypot(u1 - u0, v1 - v0), du = 0.025 * (v1 - v0) / l, dv = -0.025 * (u1 - u0) / l;
    gl.face(GLASS, [u0, y, v0], [u1, y, v1], [u1, y + HEAD, v1], [u0, y + HEAD, v0]);
    o.face(CREAM, [u0 - du, y + HEAD, v0 - dv], [u1 - du, y + HEAD, v1 - dv], [u1 + du, y + HEAD + 0.05, v1 + dv], [u0 + du, y + HEAD + 0.05, v0 + dv]);
  };
  o.face(PALE, ...([[EAST, -R], ...edge, [EAST, R]] as [number, number][]).map(([u, v]): [number, number, number] => [u, LANDING, v]));
  edge.slice(1).forEach(([u1, v1], i) => {
    const [u0, v0] = edge[i], [p0, q0] = inner[i], [p1, q1] = inner[i + 1];
    o.face(MAROON, [u0, LANDING - 0.55, v0], [u1, LANDING - 0.55, v1], [u1, top, v1], [u0, top, v0]);
    o.face(WALL, [p0, FLOOR, q0], [p1, FLOOR, q1], [p1, LANDING - 0.55, q1], [p0, LANDING - 0.55, q0]);
    fence(u0, v0, u1, v1, top);
  });
  // the landing's edge over the well, between the flights
  o.face(MAROON, [EAST, LANDING - 0.55, -WELL], [EAST, LANDING - 0.55, WELL], [EAST, top, WELL], [EAST, top, -WELL]);
  fence(EAST, -WELL, EAST, WELL, top);
}
