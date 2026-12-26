// What stands on any area closed for construction, worked out from its outline and the buildings in it alone, so a site listed
// tomorrow is drawn with no hand work: a fence with a gate, a yard by the gate, and where there is room for one a frame going up under a
// crane. Pure. A typical site, not this one: no source says what stands there today. Sizes: models/_props/props_works.py.
import { inside } from "../../geometry.ts";

type P = [number, number];
/** A copy of models/_props/<kind>.glb: rotation.y, height over the ground. */
export interface Piece { kind: string; x: number; z: number; turn: number; y: number }
export interface Kit { pieces: Piece[]; gate: { at: P; r: number } }
/** known: the baked ground has its bare earth already (data/worksites_manual.json). */
export interface Site extends Kit { ring: P[]; known: boolean }

const STEP = 2; // m: the squares the ground is looked at in
const ROOM = 1; // m kept free round each piece
const GATE = 4; // m, half of it
const BAY = 7.5, STOREY = 4;
/** Bays of a frame along and across: the largest that fits is built, none where the least does not. */
const FRAMES = [[6, 4], [5, 4], [5, 3], [4, 3], [3, 3]];
const CRANE = 5, YARD = 12; // m: the crane from the frame's side; free ground kept round a frame

/** Length and width, m. */
const SIZE: Record<string, P> = {
  site_trailer: [12.2, 4.2], portable_toilet: [1.2, 1.2], rolloff: [6.7, 2.5], lumber_stack: [4.9, 1.2], pipe_stack: [6, 1.5],
  boom_lift: [7, 2.3], excavator: [9.5, 3], dirt_mound: [8, 6], tower_crane: [5, 5],
};

/** Metres from p to the segment a-b. */
function off(p: P, a: P, b: P) {
  const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz);
}

/** ring: the closed area's outline, its last point the first. bare: the ground known to be bare in it, when any is, else all of it is taken to be.
 *  built: whether a building stands at a spot. */
export function kit(ring: P[], built: (x: number, z: number) => boolean, bare: P[][] = []): Kit {
  const sides = ring.slice(1).map((b, i): [P, P] => [ring[i], b]);
  // the ground still free, in squares of STEP
  const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]), x0 = Math.min(...xs), z0 = Math.min(...zs), w = Math.ceil((Math.max(...xs) - x0) / STEP), h = Math.ceil((Math.max(...zs) - z0) / STEP);
  const square = (x: number, z: number) => { const i = Math.floor((x - x0) / STEP), j = Math.floor((z - z0) / STEP); return i >= 0 && i < w && j >= 0 && j < h ? j * w + i : -1; };
  const open = new Uint8Array(w * h), spots: P[] = [];
  let house = false; // a building stands in it
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const p: P = [x0 + (i + 0.5) * STEP, z0 + (j + 0.5) * STEP];
    if (!inside(p, ring)) continue;
    if (built(...p)) { house = true; continue; }
    if (bare.length && !bare.some((r) => inside(p, r))) continue;
    open[j * w + i] = 1;
    spots.push(p);
  }
  const free = (x: number, z: number) => open[square(x, z)] === 1;
  // the gate: the middle of the side with the most free ground just behind it, a longer side before a shorter
  const behind = ([a, b]: [P, P]) => spots.reduce((n, p) => n + +(off(p, a, b) < 15), 0);
  const long = sides.map((s) => ({ s, l: Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]), n: behind(s) })).sort((a, b) => b.n - a.n || b.l - a.l)[0];
  const [a, b] = long.s, at: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], along = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
  const pieces: Piece[] = [];
  /** A spot of a piece's own ground, u along and v across it, on the map (three's rotation.y). */
  const on = (x: number, z: number, turn: number, u: number, v: number): P => [x + u * Math.cos(turn) + v * Math.sin(turn), z - u * Math.sin(turn) + v * Math.cos(turn)];
  const fits = (x: number, z: number, turn: number, l: number, d: number) => {
    const n = Math.ceil(l / STEP), m = Math.ceil(d / STEP);
    if (!free(x, z)) return false;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) if (!free(...on(x, z, turn, (i / n - 0.5) * l, (j / m - 0.5) * d))) return false;
    return true;
  };
  /** Closes the ground of a piece l by d, and ROOM round it: half-metre steps, so that no square between them stays open. */
  const take = (x: number, z: number, turn: number, l: number, d: number) => {
    for (let u = -l / 2 - ROOM; u <= l / 2 + ROOM; u += 0.5) for (let v = -d / 2 - ROOM; v <= d / 2 + ROOM; v += 0.5) {
      const p = on(x, z, turn, u, v);
      if (free(...p)) open[square(...p)] = 0;
    }
  };
  // the way in, a barrier or two down each side of it; nothing stands in it
  const inward = inside(on(...at, along, 0, STEP), ring) ? 1 : -1;
  for (const u of [-GATE, GATE]) for (const v of [3, 6.2]) {
    const [x, z] = on(...at, along, u, v * inward);
    if (free(x, z)) pieces.push({ kind: "jersey_barrier", x, z, turn: along + Math.PI / 2, y: 0 });
  }
  take(...at, along, 2 * GATE, 4 * GATE);

  /** Spots by a measure, the least first. */
  const by = (f: (p: P) => number) => spots.map((p) => ({ p, d: f(p) })).sort((a, b) => a.d - b.d).map(({ p }) => p);
  // the frame, on the free ground farthest from the fence, its crane beside it
  const middle = by((p) => -Math.min(...sides.map((s) => off(p, ...s))));
  frame: for (const [n, m] of FRAMES) for (const [x, z] of middle.filter((_, i) => i % 9 === 0)) {
    const l = n * BAY, d = m * BAY;
    if (!fits(x, z, along, l + 2 * YARD, d + 2 * YARD)) continue;
    take(x, z, along, l, d);
    // two whole floors, those over them each a step less along
    for (let k = 0; k < 4; k++) for (let i = 0; i < Math.ceil(n * [1, 1, 0.7, 0.35][k]); i++) for (let j = 0; j < m; j++) {
      const p = on(x, z, along, (i - (n - 1) / 2) * BAY, (j - (m - 1) / 2) * BAY);
      pieces.push({ kind: "frame_bay", x: p[0], z: p[1], turn: along, y: k * STOREY });
    }
    const c = on(x, z, along, 0, d / 2 + CRANE);
    take(...c, along, ...SIZE.tower_crane);
    pieces.push({ kind: "tower_crane", x: c[0], z: c[1], turn: along + 0.7, y: 0 });
    break frame;
  }

  const near = (to: P) => by((p) => Math.hypot(p[0] - to[0], p[1] - to[1]));
  /** The kind as near `to` as it stands free, along the gate's side or across it. */
  const put = (kind: string, order: P[]) => {
    const [l, d] = SIZE[kind];
    for (const [x, z] of order) for (const turn of [along, along + Math.PI / 2]) if (fits(x, z, turn, l + 2 * ROOM, d + 2 * ROOM)) {
      take(x, z, turn, l, d);
      return void pieces.push({ kind, x, z, turn, y: 0 });
    }
  };
  const yard = near(at), work = pieces.find((p) => p.kind === "tower_crane"), m2 = spots.length * STEP * STEP;
  for (const kind of ["site_trailer", "portable_toilet", "rolloff", "lumber_stack", "pipe_stack", "lumber_stack"]) put(kind, yard);
  if (m2 > 15000) put("site_trailer", yard), put("site_trailer", yard), put("portable_toilet", yard), put("rolloff", yard);
  // a building to finish takes a lift, open ground a digger
  if (house) put("boom_lift", yard);
  if (work) for (const kind of ["dirt_mound", "excavator", "pipe_stack", "dirt_mound", "excavator"]) put(kind, near([work.x, work.z]));
  else if (m2 > 3000 && !house) for (const kind of ["excavator", "dirt_mound"]) put(kind, middle);
  return { pieces, gate: { at, r: GATE } };
}

/** Every closed area's site. bare: the baked ground's rings of bare earth, of all sites. */
export const sitesOf = (areas: { ring: P[] }[], built: (x: number, z: number) => boolean, bare: P[][]): Site[] => areas.map(({ ring }) => {
  const mine = bare.filter((r) => r.some((p) => inside(p, ring)));
  return { ring, known: !!mine.length, ...kit(ring, built, mine) };
});
