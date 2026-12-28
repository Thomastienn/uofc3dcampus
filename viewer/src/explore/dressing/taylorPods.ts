// Taylor Institute atrium: the spine frame, the four hanging pods, wood undersides of pods and bridges, columns and loose seating.
// Heights are metres above floor 01. Real heights are scaled by 4 / 5.4 (our floor 02 is at 4 m, the real one at about 5.4 m).
// Marks: PLAN = data/TI.json, PHOTO = local/refs/ti pictures, GUESS = made up to look like the photos.
import type { Parts } from "../hall/parts.ts";
import { block, round, balustrade } from "./shapes.ts";
import type { P } from "./dressing.ts";

type V = [number, number, number];
const C = Math.cos(0.542), S = Math.sin(0.542);
/** World point of the spine frame: u along the atrium (ENE, 31 deg north of east), n across it (NNW). PLAN: fitted on data/TI.json. */
export const w = (u: number, n: number): P => [-89 + u * C - n * S, -113.5 - u * S - n * C];
export const un = ([x, z]: P): P => [(x + 89) * C - (z + 113.5) * S, -(x + 89) * S - (z + 113.5) * C];
const v = (u: number, n: number, y: number): V => { const [x, z] = w(u, n); return [x, y, z]; };

export const WOOD = 0xbd8a62, GAP = 0x4a3220, MAPLE = 0xe3c58f, WHITE = 0xf0efea, BRONZE = 0x4c4640, ROD = 0x9aa0a5, LIGHT = 0xfff3cf;
export const TOP = 8.9, SOFFIT = 3.17; // white ceiling 12 m real; pod and bridge undersides just under the plan's 3.2 m ceiling

/** A convex polygon given in (u, n), flat at height y, facing up or down. */
export function plate(s: Parts, color: number, pts: P[], y: number, up: boolean) {
  const q = pts.map(([u, n]) => w(u, n));
  const [a, b, c] = q;
  if (((b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) > 0) !== up) q.reverse();
  s.face(color, ...q.map(([x, z]): V => [x, y, z]));
}

/** A box between two (u, n) corners; no underside unless `bottom`. */
export function ubox(s: Parts, color: number, u0: number, n0: number, u1: number, n1: number, y0: number, y1: number, bottom = false) {
  plate(s, color, [[u0, n0], [u1, n0], [u1, n1], [u0, n1]], y1, true);
  if (bottom) plate(s, color, [[u0, n0], [u1, n0], [u1, n1], [u0, n1]], y0, false);
  s.face(color, v(u0, n0, y0), v(u1, n0, y0), v(u1, n0, y1), v(u0, n0, y1));
  s.face(color, v(u0, n1, y0), v(u1, n1, y0), v(u1, n1, y1), v(u0, n1, y1));
  s.face(color, v(u0, n0, y0), v(u0, n1, y0), v(u0, n1, y1), v(u0, n0, y1));
  s.face(color, v(u1, n0, y0), v(u1, n1, y0), v(u1, n1, y1), v(u1, n0, y1));
}

/** A bar along u whose underside climbs from ya at u0 to yb at u1, `t` thick (stair stringers). */
export function bar(s: Parts, color: number, u0: number, u1: number, n0: number, n1: number, ya: number, yb: number, t: number) {
  s.face(color, v(u0, n0, ya + t), v(u0, n1, ya + t), v(u1, n1, yb + t), v(u1, n0, yb + t));
  s.face(color, v(u0, n0, ya), v(u0, n1, ya), v(u1, n1, yb), v(u1, n0, yb));
  for (const n of [n0, n1]) s.face(color, v(u0, n, ya), v(u1, n, yb), v(u1, n, yb + t), v(u0, n, ya + t));
}

/** A thin round hanger rod. */
export const rod = (s: Parts, u: number, n: number, y0: number, y1: number, r = 0.025) => {
  const [x, z] = w(u, n);
  s.column(ROD, x, z, y0, y1, r, 5);
};

/** A vertical wall of horizontal wood slats between two (u, n) points, with dark gaps. */
export function slatWall(s: Parts, a: P, b: P, y0: number, y1: number) {
  for (let y = y0; y < y1 - 0.01; y += 0.18) {
    const top = Math.min(y + 0.155, y1);
    s.face(WOOD, v(...a, y), v(...b, y), v(...b, top), v(...a, top));
    if (top < y1) s.face(GAP, v(...a, top), v(...b, top), v(...b, y + 0.18), v(...a, top + 0.025));
  }
}

/** A downlight: a small round disc facing down. */
export function disc(s: Parts, u: number, n: number, y: number, r = 0.08) {
  plate(s, LIGHT, Array.from({ length: 6 }, (_, i): P => [u + r * Math.cos(i * Math.PI / 3), n + r * Math.sin(i * Math.PI / 3)]), y, false);
}

/** A wood slat underside over a quad a, b, c, d in (u, n); slats run from the a-b side toward d-c, dark gaps between. */
export function soffit(s: Parts, y: number, a: P, b: P, c: P, d: P) {
  plate(s, GAP, [a, b, c, d], y, false);
  const k = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.14);
  const at = (p: P, q: P, t: number): P => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  for (let i = 0; i < k; i++) plate(s, WOOD, [at(a, b, i / k), at(a, b, (i + 0.8) / k), at(d, c, (i + 0.8) / k), at(d, c, i / k)], y - 0.004, false);
}
const rect = (u0: number, u1: number, n0: number, n1: number): [P, P, P, P] => [[u0, n0], [u1, n0], [u1, n1], [u0, n1]];

/** A pod: its body and the 1.2 m neck joining the slab, both PLAN (floor 02 outline, void edge). `root` is the body side at the neck. */
interface Pod { body: [number, number, number, number]; neck: [number, number, number, number]; root: "n0" | "n1" }
export const PODS: Pod[] = [
  { body: [-0.5, 2.45, 14.6, 16.75], neck: [0.49, 1.72, 16.75, 17.2], root: "n1" }, // 232A
  { body: [-1.6, 1.2, 8.5, 11.85], neck: [-1.05, 0.18, 8.0, 8.5], root: "n0" }, // 232B
  { body: [3.3, 5.85, 8.5, 10.65], neck: [3.56, 4.82, 8.0, 8.5], root: "n0" }, // 232C
  { body: [10.3, 13.5, 8.5, 12.65], neck: [11.3, 12.54, 8.0, 8.5], root: "n0" }, // 232D
];
/** Bridges across the atrium (PLAN 238Z and 230Z): corners a, b, c, d for `soffit`. */
const BRIDGES: [P, P, P, P][] = [rect(-4.5, -2.6, 8.0, 17.2), [[15.45, 8.03], [17.4, 8.03], [15.99, 17.2], [14.04, 17.2]]];
/** Everything with a slat underside: the plan's fluorescent bars give way to downlights there. */
export const UNDERSIDES: P[][] = [...PODS.map((p) => rect(p.body[0], p.body[1], p.body[2], p.body[3])), ...BRIDGES];

const rim = (p: Pod) => {
  const [u0, u1, n0, n1] = p.body, [m0, m1] = p.neck, root = p.root === "n0" ? n0 : n1;
  const sides: [P, P, boolean][] = [
    [[u0, n0], [u0, n1], n1 - n0 >= 2.5], [[u1, n0], [u1, n1], n1 - n0 >= 2.5],
    [[u0, p.root === "n0" ? n1 : n0], [u1, p.root === "n0" ? n1 : n0], u1 - u0 >= 2.5],
    [[u0, root], [m0, root], false], [[m1, root], [u1, root], false],
  ];
  return sides;
};

/** A seat with a back, local to (u, n): dark wood-and-fabric task chair facing (fu, fn). GUESS from the photos. */
function chair(s: Parts, u: number, n: number, y: number, fu: number, fn: number, color = 0x3b3d40) {
  ubox(s, color, u - 0.22, n - 0.22, u + 0.22, n + 0.22, y + 0.2, y + 0.46);
  const bu = -fu * 0.2, bn = -fn * 0.2, hu = fu ? 0.03 : 0.22, hn = fn ? 0.03 : 0.22;
  ubox(s, color, u + bu - hu, n + bn - hn, u + bu + hu, n + bn + hn, y + 0.46, y + 0.9);
  ubox(s, 0x777b7e, u - 0.03, n - 0.03, u + 0.03, n + 0.03, y, y + 0.2);
}
function table(s: Parts, u: number, n: number, y: number, h = 0.7, r = 0.3) {
  const [x, z] = w(u, n);
  s.column(0x777b7e, x, z, y, y + h, 0.03, 5);
  plate(s, WHITE, Array.from({ length: 8 }, (_, i): P => [u + r * Math.cos(i * Math.PI / 4), n + r * Math.sin(i * Math.PI / 4)]), y + h, true);
}
export { chair, table };

/** The four pods (PLAN outline; slat fascia, parapets, rods, chairs PHOTO, guessed details). */
function pods(s: Parts, g: Parts) {
  for (const p of PODS) {
    const [u0, u1, n0, n1] = p.body, [m0, m1, k0, k1] = p.neck;
    soffit(s, SOFFIT, ...rect(u0, u1, n0, n1));
    soffit(s, SOFFIT, ...rect(m0, m1, k0, k1));
    for (const [a, b, glass] of rim(p)) {
      slatWall(s, a, b, SOFFIT, 4);
      if (glass) balustrade(s, g, [w(...a), w(...b)], 4);
      else slatWall(s, a, b, 4, 4.95);
    }
    const cu = (u0 + u1) / 2, cn = (n0 + n1) / 2, long = u1 - u0 >= n1 - n0;
    table(s, cu, cn, 4.02);
    chair(s, long ? cu - 0.65 : cu, long ? cn : cn - 0.65, 4.02, long ? 1 : 0, long ? 0 : 1);
    chair(s, long ? cu + 0.65 : cu, long ? cn : cn + 0.65, 4.02, long ? -1 : 0, long ? 0 : -1);
    for (const [u, n] of [[u0 + 0.1, n0 + 0.1], [u1 - 0.1, n0 + 0.1], [u1 - 0.1, n1 - 0.1], [u0 + 0.1, n1 - 0.1]]) rod(s, u, n, 4.9, TOP);
    for (const [u, n] of [[cu - 0.7, cn - 0.7], [cu + 0.7, cn + 0.7], [cu - 0.7, cn + 0.7], [cu + 0.7, cn - 0.7]]) disc(s, u, n, SOFFIT - 0.01);
  }
  // white ceiling over the pods too (the plan's own lid over them is cut on floor 02)
  for (const p of PODS) plate(s, 0xe9e8e3, rect(...p.body), TOP, false);
}

/** Bridge undersides with linear downlights and hanger rods (PHOTO: wood slat underside, linear lights). */
function bridges(s: Parts) {
  for (const [a, b, c, d] of BRIDGES) {
    soffit(s, SOFFIT, a, b, c, d);
    for (let k = 0; k < 5; k++) {
      const t = (k + 0.5) / 5;
      disc(s, (a[0] + b[0]) / 2 + ((d[0] + c[0]) / 2 - (a[0] + b[0]) / 2) * t, a[1] + (d[1] - a[1]) * t, SOFFIT - 0.01, 0.1);
    }
    for (const [u, n] of [[a[0] + 0.1, a[1] + 0.1], [b[0] - 0.1, b[1] + 0.1], [c[0] - 0.1, c[1] - 0.1], [d[0] + 0.1, d[1] - 0.1]]) rod(s, u, n, 5.1, TOP);
  }
}

/** Free columns, from the architects' plan drawing (about +-0.5 m): dark steel, 0.34 m. */
export const COLUMNS: P[] = [[-1.2, 16.6], [6.4, 16.6]];
/** Pouf benches on the floor: navy, grey and one bright blue (PHOTO am_ed8b); the places are guesses. [u, n, w, d, color]. */
export const POUFS: [number, number, number, number, number][] = [
  [4.6, 7.55, 1.2, 0.75, 0x24324f], [5.95, 7.55, 1.2, 0.75, 0x6e7378], [7.3, 7.55, 1.2, 0.75, 0x24324f],
  [-15.4, 9.2, 1.0, 0.7, 0x1c8fe0], [-14.2, 9.2, 1.0, 0.7, 0x6e7378],
];

function floorThings(s: Parts, furnished: boolean) {
  for (const [u, n] of COLUMNS) ubox(s, BRONZE, u - 0.17, n - 0.17, u + 0.17, n + 0.17, 0, TOP);
  if (furnished) for (const [u, n, a, b, c] of POUFS) {
    ubox(s, c, u - a / 2, n - b / 2, u + a / 2, n + b / 2, 0.06, 0.4);
    ubox(s, 0x555a5e, u - a / 2 + 0.1, n - b / 2 + 0.1, u + a / 2 - 0.1, n + b / 2 - 0.1, 0, 0.06);
  }
}

export function podsAndFurniture(s: Parts, g: Parts, furnished: boolean) {
  pods(s, g);
  bridges(s);
  floorThings(s, furnished);
}

/** Outlines the walker on floor 01 cannot enter. */
export const floorOutlines = (furnished: boolean): P[][] => [
  ...COLUMNS.map(([u, n]) => round(...w(u, n), 0.2)),
  ...(furnished ? POUFS : []).map(([u, n, a, b]) => block(...w(u, n), a, b, 0.542)),
];
