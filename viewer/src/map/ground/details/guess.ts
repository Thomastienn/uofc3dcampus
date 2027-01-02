// Small things where no photo says what is there, by rules of where people would expect them. Only what changes nobody's way: never doors, buttons,
// ramps, racks, signs, nor safety and security equipment (PRODUCT.md, sourcing rules). What photos show is in seen/. The same place gives the same things each time (instancing/variants.ts). Pure.
import type { Point } from "../../../../../schema/floorplan";
import { hash } from "../instancing/variants.ts";
import { MAP_KINDS } from "../osmGround.ts";
import type { Stall } from "../paint/lots.ts";
import { bearing, onRoofs, onWalls, type Fits } from "./buildings.ts";
import type { DetailKind, Spot } from "./kinds.ts";
import { BOX, onCampus, type Space } from "./space.ts";
import type { Wall } from "./walls.ts";

/** Things on the map the guesses stand by. Turns are three.js rotation.y, as props have them. */
export interface Anchors {
  /** Kinds of models/_props, flat x, z, turn. */
  props: Record<string, number[]>;
  /** x, z, height. */
  trees: [number, number, number][];
  /** The walks, a line each. */
  walks: { pts: Point[]; half: number }[];
  /** The stalls of the painted lots. */
  stalls: Stall[];
  walls: Wall[];
  fits: Fits;
  /** How high a prop's top is at a place on it (its own right and front, m). */
  top: (kind: string, u: number, w: number) => number;
}
/** m between the two trees of a hammock (models/_details/details_life.py). */
const HAMMOCK = [4, 4.5];
const { wood, plaza, path } = MAP_KINDS;

/** World place of a prop's own (u right, w front). */
const on = (x: number, z: number, turn: number, u: number, w: number): Point => [x + u * Math.cos(turn) + w * Math.sin(turn), z - u * Math.sin(turn) + w * Math.cos(turn)];
const bearingOf = (turn: number) => 180 - (turn * 180) / Math.PI;
const threes = (a: number[] = []) => Array.from({ length: a.length / 3 }, (_, i) => a.slice(3 * i, 3 * i + 3) as [number, number, number]);
/** Medium's share of the trees (quality.ts): a thing that needs its tree takes one that stands there from Medium on, by dressing.ts `thin`. */
const MEDIUM_TREES = 0.6;

export function guess(g: Space, a: Anchors): Spot[] {
  const out: Spot[] = [], lawn = (x: number, z: number) => g.surface(x, z) <= wood.y;
  const put = (kind: DetailKind, [x, z]: Point, dir: number, up?: number) => void out.push({ kind, at: [x, z], dir, ...(up && { up }) });
  /** Puts a thing r m round down where it has room, off the walks. */
  const lay = (kind: DetailKind, p: Point, r: number, dir: number, ok: (x: number, z: number) => boolean = () => true) => {
    if (!g.free(...p, r) || g.path(...p) < r || !ok(...p)) return false;
    g.put(...p, r);
    put(kind, p, dir);
    return true;
  };
  const paved = (x: number, z: number) => g.surface(x, z) === plaza.y || g.surface(x, z) === path.y;

  // a grille before a door, planters beside a main one, a blank board by a few
  for (const { at, n, main } of g.doors) {
    if (!n) continue;
    const u = (k: number) => hash(at[0], at[1], k), to = (s: number, far: number): Point => [at[0] - s * n[1] + far * n[0], at[1] + s * n[0] + far * n[1]];
    if (u(5) < 0.6 && paved(...to(0, 0.9)) && !g.taken(...to(0, 0.9), 0.5)) put("mat_grille", to(0, 0.9), bearing(n));
    if (main) for (const s of [-3.1, 3.1]) lay("planter_box", to(s, 1.2), 0.65, bearing(n));
    if (main && u(6) < 0.4) for (const s of [3.8, -3.8, 4.5]) if (lay("aframe_blank", to(s, 2.2), 0.4, bearing(n))) break;
  }

  // bikes in the racks: five hoops 0.8 m apart, a bike on either side of each (models/_props/props_small.py); some racks full, some empty
  for (const [x, z, turn] of threes(a.props.bike_rack)) {
    if (!onCampus(x, z)) continue;
    const full = hash(x, z, 1) ** 1.3;
    for (let k = 0; k < 10; k++) {
      const u = (s: number) => hash(x + k, z, s), p = on(x, z, turn, ((k >> 1) - 2) * 0.8 + (k % 2 ? 0.2 : -0.2), (u(3) - 0.5) * 0.3);
      if (u(2) < 0.72 * full && g.road(...p) > 0.5) put(u(4) < 0.6 ? "bike_upright" : "bike_drop", p, bearingOf(turn) + (u(5) < 0.5 ? 180 : 0) + (u(6) - 0.5) * 9);
    }
    if (hash(x, z, 7) < 0.12) lay("longboard", on(x, z, turn, 2.4, 0), 0.3, bearingOf(turn));
  }

  // left on tables and benches
  const clutter = (kind: string, n: number, u: (i: number) => number, w: (i: number) => number) => threes(a.props[kind]).forEach(([x, z, turn]) => {
    for (let i = 0; i < n; i++) {
      const h = (s: number) => hash(x + i, z, s), [cu, cw] = [u(i) * (0.6 + 0.4 * h(3)), w(i)];
      if (h(1) < 0.5 && onCampus(x, z)) put(h(2) < 0.68 ? "coffee_cup" : "books", on(x, z, turn, cu, cw), 360 * h(4), a.top(kind, cu, cw));
    }
  });
  for (const k of ["picnic_table", "picnic_grey", "table_red"]) clutter(k, 3, (i) => (i - 1) * 0.5, (i) => (i % 2 ? 0.15 : -0.15));
  clutter("patio_table", 4, (i) => (i - 1.5) * 1.2, (i) => (i % 2 ? 0.15 : -0.15));
  for (const k of ["bench", "bench_backless", "bench_grey", "bench_grey_long", "bench_slab"]) clutter(k, 1, () => 0.5, () => 0);

  // at the waste bins: what a yard has, in the open round them
  for (const [x, z] of ["dumpster", "dumpster_grey", "rolloff"].flatMap((k) => threes(a.props[k]))) {
    if (!onCampus(x, z) || Math.hypot(x - 28, z - 119) < 12) continue; // the walk south of the Digital Library is clear on the aerial of Sep 2026
    const yard: [DetailKind, number, number][] = [["pallet_stack", 0.75, 0.8], ["cart_blue", 0.6, 0.6], ["cart_blue", 0.45, 0.6], ["traffic_cone", 0.25, 0.7], ["traffic_cone", 0.25, 0.5], ["gas_cage", 0.9, 0.25]];
    yard.forEach(([kind, r, share], i) => {
      if (hash(x + i, z, 1) > share || out.filter((o) => o.kind === kind && Math.hypot(o.at[0] - x, o.at[1] - z) < 9).length > (kind === "gas_cage" ? 0 : 1)) return;
      for (let k = 0; k < 24; k++) {
        const turn = 6.283 * hash(x + i, z + k, 2), d = 1.9 + 0.13 * k;
        if (lay(kind, [x + d * Math.cos(turn), z + d * Math.sin(turn)], r, 360 * hash(x, z, 3) + 90 * Math.floor(4 * hash(x, z + i, 4)), (px, pz) => lawn(x, z) || !lawn(px, pz))) break; // not on the grass beside a paved yard
      }
    });
  }

  // lids, valve caps and sprinkler boxes along the walks, in groups some way apart
  const quiet: Point[] = [];
  for (const { pts, half } of a.walks) {
    let next = 8 + 40 * hash(...pts[0], 1);
    for (let i = 1, done = 0; i < pts.length; i++) {
      const [p, q] = [pts[i - 1], pts[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      for (; next < done + l; next += 18 + 45 * hash(next, l, 2)) {
        const s = next - done, d: Point = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], m: Point = [p[0] + s * d[0], p[1] + s * d[1]];
        if (!onCampus(...m) || quiet.some(([x, z]) => Math.hypot(x - m[0], z - m[1]) < 14)) continue;
        const u = (k: number) => hash(m[0], m[1], k), side = u(1) < 0.5 ? 1 : -1, dir = bearing([-d[1], d[0]]);
        const to = (f: number, r: number): Point => [m[0] + f * d[0] - r * side * d[1], m[1] + f * d[1] + r * side * d[0]], before = out.length;
        if (u(2) < 0.38) {
          // flat in a wide walk near its edge, else in the grass beside it
          const r = half > 1.4 && u(3) < 0.6 ? half - 0.5 : half + 0.55, flat = (kind: DetailKind, at: Point, r: number) => {
            if (g.road(...at) < 0.6 || g.taken(...at, r) || g.built(...at) || g.door(...at) < 2.3 || g.shut.length && !g.free(...at, r) || !(lawn(...at) || paved(...at))) return false;
            g.put(...at, r);
            put(kind, at, dir);
            return true;
          };
          if (flat("lid_square", to(0, r), 0.35)) { flat("valve_cap", to(0.95, r + 0.1), 0.12); if (u(4) < 0.45) flat("valve_cap", to(1.4, r - 0.15), 0.12); }
        } else if (u(2) < 0.58) for (let k = 0; k < 1 + 2.6 * u(5); k++) lay("irrigation_box", to(0.65 * k, half + 0.45 + 0.3 * u(6 + k)), 0.25, dir, lawn);
        if (out.length > before) quiet.push(m);
      }
      done += l;
    }
  }

  // a grate round each tree that stands in paving
  for (const [x, z] of a.trees) if (onCampus(x, z) && g.surface(x, z) === plaza.y && g.road(x, z) > 0.7 && !g.built(x, z) && g.door(x, z) > 2.9) put("tree_grate", [x, z], 0);

  // nest boxes on posts by a few tall trees beside a walk, and a wheelbarrow here and there
  const tall = a.trees.filter(([x, z, h]) => h > 6 && onCampus(x, z) && hash(x, z, 3) < MEDIUM_TREES && lawn(x, z));
  for (const [x, z] of tall) {
    const d = g.path(x, z, 9);
    if (d < 1 || d > 8) continue;
    if (hash(x, z, 9) < 0.03) lay("birdhouse", [x + 1.6, z + 0.8], 0.3, 360 * hash(x, z, 8), lawn);
    else if (hash(x, z, 9) > 0.994) lay("wheelbarrow", [x + 1.2, z + 1], 0.8, 360 * hash(x, z, 8), lawn);
  }

  // hammocks between two trees as far apart as one is long, at most one in 35 m
  const hung: Point[] = [];
  for (const [i, [x, z]] of tall.entries()) for (const [p, q] of tall.slice(i + 1)) {
    const d = Math.hypot(p - x, q - z), m: Point = [(x + p) / 2, (z + q) / 2];
    if (d < HAMMOCK[0] || d > HAMMOCK[1] || hash(...m, 1) > 0.4 || !lawn(...m) || g.door(...m, 130) >= 130 || hung.some(([a, b]) => Math.hypot(a - m[0], b - m[1]) < 35)) continue;
    if (!g.free(...m, 1) || g.path(...m) < 1.5) continue;
    g.put(...m, 1.5);
    hung.push(m);
    put("hammock", m, bearing([-(q - z) / d, (p - x) / d]));
  }

  // on the big lawns: blankets with what comes along, and the gophers' mounds farther from people
  for (let i = BOX[0]; i < BOX[1]; i += 15) for (let j = BOX[2]; j < BOX[3]; j += 15) {
    const u = (k: number) => hash(i, j, k), p: Point = [i + 15 * u(1), j + 15 * u(2)];
    if (!lawn(...p) || !g.free(...p, 2.5) || g.path(...p) < 3) continue;
    const near = g.door(...p, 90), round = (k: number, far: number): Point => { const t = 6.283 * hash(i + k, j, 6), d = far * (0.4 + 0.6 * hash(i, j + k, 6)); return [p[0] + d * Math.cos(t), p[1] + d * Math.sin(t)]; };
    if (near < 90 && near > 10 && g.road(...p) > 11 && u(3) < (near < 50 ? 0.3 : 0.08)) {
      if (!lay("picnic_blanket", p, 1, 360 * u(4), lawn)) continue;
      const [cx, cz] = p, h = (k: number) => (hash(cx, cz, k) - 0.5) * 0.9;
      put(u(5) < 0.5 ? "books" : "coffee_cup", [cx + h(1), cz + h(2)], 360 * u(6), 0.02);
      if (u(7) < 0.35) lay("picnic_blanket", round(1, 5), 1, 360 * u(8), lawn);
      if (u(9) < 0.6) lay(u(10) < 0.5 ? "ball_soccer" : "disc", round(2, 7), 0.15, 360 * u(4), lawn);
    } else if (near > 40 && u(3) > 0.965 && g.road(...p) > 5) for (let k = 0; k < 2 + 4 * u(5); k++) lay("gopher_mound", round(k, 6), 0.3, 360 * hash(i, j + k, 7), lawn);
  }

  // wheel stops only where a stall's head looks at a walk, in lots whose stalls are painted
  for (const { p, u, row } of a.stalls) {
    const v: Point = row % 2 ? [u[1], -u[0]] : [-u[1], u[0]], to = (d: number): Point => [p[0] + d * v[0], p[1] + d * v[1]];
    if (g.road(...to(2)) > 0.9 && g.path(...to(4)) < 0.6 && g.path(...to(2)) > 0.3 && !a.stalls.some((o) => Math.hypot(o.p[0] - to(5.5)[0], o.p[1] - to(5.5)[1]) < 2)) put("wheel_stop", to(2), bearing(v));
  }
  return [...out, ...onWalls(g, a.walls, a.fits), ...onRoofs(g, a.walls)];
}
