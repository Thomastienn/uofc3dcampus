// The kerbs as triangles: the stone with the concrete pan at its foot, and the bank of lawn or paving that comes up to its back. Few
// cross-sections: one where the line, the ground or the height bends. Pure.
import { linear } from "../barriers/lines.ts";
import type { Terrain } from "../terrain.ts";
import { BANK, STONE, type Spot } from "./line.ts";

/** Colours of a stone's corners are facts for draw.ts: red paint (0 yellow, 0.5 none, 1 red), metres along (a wave over WAVE m), and which part (0 the pan's edge, FOOT, 1 the top). */
export const WAVE = 12, FOOT = 0.5;
export interface Mesh { pos: number[]; col: number[] }
type P3 = [number, number, number];

const RISE = 0.12, FLUSH = 0.012; // m over the road: a whole kerb, one let down
const PAN = 0.27, LIP = 0.015; // m: the pan's width (paint ends 0.3 off the kerb), its height over the asphalt: paint at 0.01 goes under
const EVEN = 0.008, LOOSE = 0.05; // m a dropped cross-section may move the stone and the bank's edge on it, the rest of the bank

const wave = (s: number) => 1 - Math.abs(((s / WAVE) % 2) - 1);

/** Indices of the sections to keep so that all others lie within `off` (`first` for their first point) of the straight line between their neighbours. */
export function keep(rows: number[][], off: number, first = off, must: (i: number) => boolean = () => false): number[] {
  const out = [0];
  for (let a = 0, b = 1; b < rows.length; b++) {
    const c = b + 1;
    let ok = c < rows.length && !must(b) && c - a < 60;
    for (let m = a + 1; ok && m < c; m++) {
      let k = 0, l = 0;
      for (let i = 0; i < 3; i += 2) (k += (rows[m][i] - rows[a][i]) * (rows[c][i] - rows[a][i])), (l += (rows[c][i] - rows[a][i]) ** 2);
      k = l ? k / l : 0;
      ok = rows[m].every((v, i) => Math.abs(rows[a][i] + (rows[c][i] - rows[a][i]) * k - v) < (i < 3 ? first : off));
    }
    if (!ok) out.push(b), (a = b);
  }
  return out;
}

/** Joins cross-sections (flat x, y, z) by quads, facing up. */
function skin(rows: number[][], cols: number[][], at: number[], tile: (p: P3) => Mesh) {
  for (let k = 1; k < at.length; k++) {
    const [a, b, ca, cb] = [rows[at[k - 1]], rows[at[k]], cols[at[k - 1]], cols[at[k]]], { pos, col } = tile([a[0], a[1], a[2]]);
    for (let i = 0; i + 3 < a.length; i += 3)
      for (const [r, c, j] of [[a, ca, i], [b, cb, i], [b, cb, i + 3], [a, ca, i], [b, cb, i + 3], [a, ca, i + 3]] as const) pos.push(r[j], r[j + 1], r[j + 2]), col.push(c[j], c[j + 1], c[j + 2]);
  }
}

/** paint: 0 yellow, 0.5 none, 1 red at a spot. */
export function kerbMesh(runs: Spot[][], ground: Terrain["y"], paint: (s: Spot) => number, stone: (p: P3) => Mesh, bank: (p: P3) => Mesh) {
  for (const run of runs) {
    const tone = run.map(paint);
    const top = run.map(({ full, base, behind }) => Math.max(base + FLUSH, Math.min(behind.y, base + 0.045)) * (1 - full) + (base + RISE) * full);
    const at = ({ p, n }: Spot, d: number, y: number): P3 => { const x = p[0] + n[0] * d, z = p[1] + n[1] * d; return [x, ground(x, z) + y, z]; };
    const rows = run.map((s, i) => {
      const h = top[i] - s.base, c = Math.min(0.025, h * 0.4); // the rounded edge; the back slopes under the bank, so no gap shows and snow lies on what does
      return [at(s, -PAN, s.base + LIP * 0.6), at(s, 0, s.base + LIP * 0.6), at(s, 0.015, top[i] - c), at(s, 0.015 + c, top[i]), at(s, STONE, top[i]), at(s, STONE + 0.05, top[i] - 0.05)].flat();
    });
    const cols = run.map((s, i) => { const r = tone[i], g = wave(s.s); return [0, FOOT, 0.85, 1, 1, 0.9].flatMap((b) => [r, g, b]); });
    const turn = (i: number) => Math.floor(run[i].s / WAVE) !== Math.floor(run[Math.max(0, i - 1)].s / WAVE) || (i + 1 < run.length && tone[i + 1] !== tone[i]);
    skin(rows, cols, keep(rows, EVEN, EVEN, turn), stone);
    // the bank: from the stone's top edge down to its fill
    const lows = run.map((s, i) => {
      const { w, y, off, end } = s.behind, t = top[i];
      const down = off.map((o, k) => { const h = t + (Math.min(t, y - 0.005) - t) * o * o * (3 - 2 * o); return at(s, STONE + (w - STONE) * BANK[k], k < 2 ? h : Math.max(h, Math.min(t, end))); });
      return [at(s, STONE, t), ...down].flat();
    });
    const tint = run.map((s) => linear(s.behind.color));
    let from = 0;
    for (let i = 1; i <= run.length; i++) { // one piece per colour
      if (i < run.length && run[i].behind.color === run[from].behind.color) continue;
      const c = tint[from], under = (k: number) => run[k] && run[k].behind.y >= run[from].behind.y; // it goes on a step beneath a higher fill beside it, a path, and never over it
      const beneath = (k: number) => lows[k].map((v, j) => (j % 3 === 1 ? Math.min(v, ground(lows[k][j - 1], lows[k][j + 1]) + run[k].behind.y - 0.01) : v));
      const part = [...(under(from - 1) ? [beneath(from - 1)] : []), ...lows.slice(from, i), ...(under(i) ? [beneath(i)] : [])];
      const cs = part.map(() => [c, c, c, c].flat());
      if (part.length > 1) skin(part, cs, keep(part, LOOSE, EVEN, (k) => k < 2 || k > part.length - 3), bank);
      from = i;
    }
  }
}
