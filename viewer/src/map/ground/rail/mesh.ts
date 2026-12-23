// The railway's shapes from its data (line.ts): the bed with its shoulders, the rails, the poles, the barriers and the walls of the
// cut, as flat arrays for one mesh each (draw.ts). Pure (no three.js).
import { BALLAST, CONTACT, GAUGE, MESSENGER, PAVING, POLE_TOP, RAIL_H, SLAB, STEP, TIE, type Railway } from "./line.ts";
import { CABINETS, SIGNALS, TRENCH } from "./survey.ts";

type V = [number, number, number];
type Ground = (x: number, z: number) => number;
/** sRGB 0..1, read off the Street View of July 2026 and the 2025 orthophoto. */
const hex = (h: number): V => [(h >> 16) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
const STONES = hex(0xa79d90), CONCRETE = hex(0xbdb7ab), PAVED = hex(0x9c9a96), STEEL = hex(0xc3c2bf), RUST = hex(0x6b5243),
  GALV = hex(0xa4a8a9), DARK = hex(0x2b2d2e), CABINET = hex(0xb9bcb8);
/** Half widths (m) of the bed's top, and the farthest its foot reaches; the ground is drawn up to 0.3 m under the terrain (terrain.ts LAND). */
const TOP = { [BALLAST]: 1.6, [SLAB]: 1.55, [PAVING]: 1.9 }, FOOT = 3.1, SINK = 0.36;
/** m, the ties' tops over the ballast between them. */
export const PROUD = 0.03;

/** Triangles with a colour per corner; `extra`: more numbers per corner. */
export class Shape {
  pos: number[] = [];
  col: number[] = [];
  extra: number[] = [];
  quad(a: V, b: V, c: V, d: V, color: V, extra?: number[][]) {
    for (const [p, i] of [[a, 0], [b, 1], [c, 2], [a, 0], [c, 2], [d, 3]] as [V, number][]) this.pos.push(...p), this.col.push(...color), extra && this.extra.push(...extra[i]);
  }
  /** A tube of n sides from a to b, radius ra to rb. */
  tube(a: V, b: V, ra: number, rb: number, n: number, color: V, cap = false) {
    const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d), u = d.map((v) => v / l);
    const s: V = Math.abs(u[1]) > 0.9 ? [1, 0, 0] : [-u[2] / Math.hypot(u[0], u[2]), 0, u[0] / Math.hypot(u[0], u[2])];
    const t: V = [u[1] * s[2] - u[2] * s[1], u[2] * s[0] - u[0] * s[2], u[0] * s[1] - u[1] * s[0]];
    const at = (o: V, r: number, k: number): V => { const w = (2 * Math.PI * k) / n; return o.map((v, i) => v + r * (Math.cos(w) * s[i] + Math.sin(w) * t[i])) as V; };
    for (let k = 0; k < n; k++) {
      this.quad(at(a, ra, k + 1), at(a, ra, k), at(b, rb, k), at(b, rb, k + 1), color);
      if (cap) this.quad(b, b, at(b, rb, k + 1), at(b, rb, k), color);
    }
  }
  /** A box w (along dx, dz) by d by h, its foot at y. */
  box(x: number, y: number, z: number, dx: number, dz: number, w: number, d: number, h: number, color: V) {
    const at = (i: number, j: number, k: number): V => [x + (i * w * dx) / 2 - (j * d * dz) / 2, y + k * h, z + (i * w * dz) / 2 + (j * d * dx) / 2];
    const c: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    c.forEach(([i, j], n) => { const [p, q] = c[(n + 1) % 4]; this.quad(at(p, q, 0), at(i, j, 0), at(i, j, 1), at(p, q, 1), color); });
    this.quad(at(-1, 1, 1), at(1, 1, 1), at(1, -1, 1), at(-1, -1, 1), color);
  }
}

/** Across a track at its point i: the unit vector to its right. */
export function across(p: number[], i: number): [number, number] {
  const n = p.length / 3, a = 3 * Math.max(0, i - 1), b = 3 * Math.min(n - 1, i + 1), dx = p[b] - p[a], dz = p[b + 1] - p[a + 1], l = Math.hypot(dx, dz) || 1;
  return [-dz / l, dx / l];
}

/** The beds. extra per corner: s along the track (ties lie at its multiples of TIE), v across it, and what it lies on. */
export function beds({ tracks }: Railway, y: Ground): Shape {
  const out = new Shape();
  for (const { p, bed } of tracks) {
    const section = (i: number, kind: number) => {
      const [nx, nz] = across(p, i), x = p[3 * i], h = p[3 * i + 2], z = p[3 * i + 1], half = TOP[kind as 0];
      const top = Math.max(kind === PAVING ? h - 0.012 : h - RAIL_H - PROUD, y(x, z) - 0.27); // stones over the ties where the ground stands higher
      const side = (s: number) => {
        const foot = y(x + nx * s * 2.4, z + nz * s * 2.4) - SINK, w = kind === BALLAST ? Math.min(FOOT, half + 1.5 * Math.max(0.1, top - foot)) : half + (kind === PAVING ? 1 : 0.05);
        return [[x + nx * s * w, Math.min(foot, top - 0.05), z + nz * s * w], [x + nx * s * half, top, z + nz * s * half]] as V[];
      };
      const [lf, lt] = side(-1), [rf, rt] = side(1), s = i * STEP;
      return { at: [lf, lt, rt, rf], extra: [[s, -FOOT, kind], [s, -half, kind], [s, half, kind], [s, FOOT, kind]] };
    };
    for (let i = 1; i < bed.length; i++) {
      const kind = bed[i], a = section(i - 1, kind), b = section(i, kind), color = kind === BALLAST ? STONES : kind === SLAB ? CONCRETE : PAVED;
      for (let k = 0; k < 3; k++) out.quad(a.at[k], a.at[k + 1], b.at[k + 1], b.at[k], color, [a.extra[k], a.extra[k + 1], b.extra[k + 1], b.extra[k]]);
    }
  }
  return out;
}

/** The two rails of each track: a bright head over rusty sides. extra: 1, so draw.ts can drop them far away, where the bed's shader paints them. */
export function rails({ tracks }: Railway, out = new Shape()): Shape {
  for (const { p } of tracks) for (const side of [-1, 1]) {
    const at = (i: number, v: number, down: number): V => { const [nx, nz] = across(p, i); return [p[3 * i] + nx * v, p[3 * i + 2] - down, p[3 * i + 1] + nz * v]; };
    const m = side * (GAUGE / 2 + 0.035), one = [[1], [1], [1], [1]]; // the gauge is between the heads' inner faces
    for (let i = 1; i < p.length / 3; i++) {
      out.quad(at(i - 1, m - 0.035, 0), at(i - 1, m + 0.035, 0), at(i, m + 0.035, 0), at(i, m - 0.035, 0), STEEL, one);
      out.quad(at(i - 1, m - 0.06, RAIL_H), at(i - 1, m - 0.035, 0), at(i, m - 0.035, 0), at(i, m - 0.06, RAIL_H), RUST, one);
      out.quad(at(i - 1, m + 0.035, 0), at(i - 1, m + 0.06, RAIL_H), at(i, m + 0.06, RAIL_H), at(i, m + 0.035, 0), RUST, one);
    }
  }
  return out;
}

/** What stands beside the tracks: poles with their arms, barriers, the walls of the cut, signals and cabinets. */
export function stands({ tracks, poles, barriers }: Railway, y: Ground, near: (x: number, z: number) => { x: number; z: number; y: number } | undefined): Shape {
  const out = new Shape();
  for (const q of poles) {
    const rail = tracks[q.arms[0].track].p[3 * q.arms[0].i + 2], top = rail + POLE_TOP;
    out.tube([q.x, q.y, q.z], [q.x, rail + 0.15, q.z], 0.36, 0.36, 8, CONCRETE, true);
    out.tube([q.x, rail + 0.1, q.z], [q.x, top, q.z], 0.16, 0.115, 8, GALV, true);
    for (const { track, i } of q.arms) {
      const { p } = tracks[track], to = (f: number, h: number): V => [q.x + f * (p[3 * i] - q.x), p[3 * i + 2] + h, q.z + f * (p[3 * i + 1] - q.z)];
      const over = Math.abs(p[3 * i] - q.x) + Math.abs(p[3 * i + 1] - q.z) > 0.5 ? 1.05 : 1;
      // top tie, the raking tube under it, and the light arm that steadies the contact wire
      out.tube(to(0, 7), to(over, MESSENGER + 0.08), 0.03, 0.03, 4, GALV);
      out.tube(to(0, 5.35), to(over, MESSENGER + 0.05), 0.04, 0.04, 4, GALV);
      out.tube(to(0.45, 5.7), to(1.12, CONTACT + 0.12), 0.025, 0.025, 4, GALV);
      for (const h of [7, 5.35]) out.box(q.x, p[3 * i + 2] + h - 0.09, q.z, 1, 0, 0.42, 0.42, 0.18, GALV);
    }
  }
  for (const b of barriers) for (let i = 2; i < b.length; i += 2) {
    const [ax, az, bx, bz] = b.slice(i - 2), l = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / l, nz = (bx - ax) / l;
    const at = (e: number, v: number, h: number): V => { const [x, z] = e ? [bx, bz] : [ax, az]; return [x + nx * v, y(x, z) + h, z + nz * v]; };
    for (const [v0, h0, v1, h1] of [[-0.3, -0.35, -0.28, 0.2], [-0.28, 0.2, -0.1, 0.85], [-0.1, 0.85, 0.1, 0.85], [0.1, 0.85, 0.28, 0.2], [0.28, 0.2, 0.3, -0.35]])
      out.quad(at(0, v0, h0), at(0, v1, h1), at(1, v1, h1), at(1, v0, h0), CONCRETE);
  }
  trench(y, near, (a, b, foot, top, nx, nz) => {
    const at = (p: number[], e: number, v: number, t: boolean): V => [p[0] + nx * v, t ? top[e] : foot[e], p[1] + nz * v];
    out.quad(at(b, 1, 0, false), at(a, 0, 0, false), at(a, 0, 0, true), at(b, 1, 0, true), CONCRETE);
    out.quad(at(b, 1, 0, true), at(a, 0, 0, true), at(a, 0, 0.35, true), at(b, 1, 0.35, true), CONCRETE);
    out.quad(at(a, 0, 0.35, false), at(b, 1, 0.35, false), at(b, 1, 0.35, true), at(a, 0, 0.35, true), CONCRETE);
  });
  for (const [x, z] of SIGNALS) {
    const t = near(x, z), h = y(x, z) - 0.3, [dx, dz] = t ? [(t.x - x) / Math.hypot(t.x - x, t.z - z), (t.z - z) / Math.hypot(t.x - x, t.z - z)] : [1, 0];
    out.tube([x, h, z], [x, h + 3, z], 0.06, 0.06, 6, GALV);
    out.box(x, h + 2.7, z, dx, dz, 0.4, 0.3, 0.9, DARK);
  }
  for (const [x, z] of CABINETS) {
    const t = near(x, z), l = t && Math.hypot(t.x - x, t.z - z);
    out.box(x, y(x, z) - 0.35, z, t ? (t.x - x) / l! : 1, t ? (t.z - z) / l! : 0, 0.8, 1.3, 1.9, CABINET);
  }
  while (out.extra.length < out.pos.length / 3) out.extra.push(0);
  return out;
}

/** Each stretch of the cut's walls: its ends, their foot and top y, and the way out of the cut. */
function trench(y: Ground, near: (x: number, z: number) => { x: number; z: number; y: number } | undefined, f: (a: number[], b: number[], foot: number[], top: number[], nx: number, nz: number) => void) {
  for (const w of TRENCH) for (let i = 1; i < w.length; i++) {
    const a = w[i - 1], b = w[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = near(...a);
    let nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
    if (t && nx * (a[0] - t.x) + nz * (a[1] - t.z) < 0) (nx = -nx), (nz = -nz);
    const ends = [a, b], foot = ends.map(([x, z]) => (near(x, z)?.y ?? y(x, z)) - 0.8);
    f(a, b, foot, ends.map(([x, z], k) => Math.max(foot[k] + 0.9, y(x + nx * 3.5, z + nz * 3.5) + 0.2)), nx, nz);
  }
}

/** The chain-link fence on the cut's walls as line pieces: posts, top and bottom wire, and the mesh as a loose lattice. */
export function fences(y: Ground, near: (x: number, z: number) => { x: number; z: number; y: number } | undefined): number[] {
  const out: number[] = [];
  trench(y, near, (a, b, _, top, nx, nz) => {
    const at = (f: number, h: number): V => [a[0] + f * (b[0] - a[0]) + nx * 0.17, top[0] + f * (top[1] - top[0]) + h, a[1] + f * (b[1] - a[1]) + nz * 0.17];
    for (const h of [0.05, 1.5]) out.push(...at(0, h), ...at(1, h));
    for (let k = 0; k < 4; k++) out.push(...at(k / 4, 0), ...at(k / 4, 1.55));
    for (let k = 0; k < 40; k++) for (const [p, q] of [[k, k + 6], [k + 6, k]]) if (Math.max(p, q) <= 40) out.push(...at(p / 40, 0.05), ...at(q / 40, 1.5));
  });
  return out;
}

/** Every tie: x, top y, z and rotation.y, flat. None on a slab or in paving. */
export function ties({ tracks }: Railway): number[] {
  const out: number[] = [];
  for (const { p, bed } of tracks) for (let s = TIE; s < (bed.length - 1) * STEP; s += TIE) {
    const i = Math.floor(s / STEP), f = s / STEP - i, k = 3 * i;
    if (bed[i + 1] !== BALLAST) continue;
    const at = (c: number) => p[k + c] + f * (p[k + 3 + c] - p[k + c]);
    out.push(at(0), at(2) - RAIL_H, at(1), Math.atan2(-(p[k + 4] - p[k + 1]), p[k + 3] - p[k]));
  }
  return out;
}
