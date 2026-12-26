// data/bin/ground.bin and ground_far.bin: the map's fills and what stands upright on it, by map square (shapes.ts), as bake/ground.ts
// writes them and draw.ts reads them. No heights but over the ground: the reader has the ground (terrain.ts). Pure (no three.js).
// Body, one stream after the other as gzip likes it: x and z of each new corner (steps from the corner before it in its piece; a piece's first: from the last new one), low bytes
// then high bytes; each corner's look; its height over the ground where the look has none (upright); each piece's corner count; the
// corners: 0 for a new one, else one more than the steps from the corner before in the piece, a piece's
// first from the next new one (zigzag), low bytes then high bytes.
import { binWriter } from "../../../bin.ts";

/** m: a step of the heights. */
export const RISE = 0.005;
/** Corners as x, z in m and y over the ground, colours 0..255 (linear), convex pieces by corner, the top first. */
export interface Square { x: number; z: number; xz: number[]; over: number[]; col: number[]; pieces: number[][] }
interface Head { grid: number; squares: [x: number, z: number, corners: number, pieces: number, refs: number][]; looks: [r: number, g: number, b: number, over?: number][] }
/** A square ready to draw: position = the square's middle + pos * (grid, RISE, grid); y is over 0, not the ground's middle. */
export interface Drawn { x: number; y: number; z: number; pos: Int16Array; col: Uint8Array; index: Uint16Array }

const zig = (v: number) => (v << 1) ^ (v >> 31), zag = (v: number) => (v >>> 1) ^ -(v & 1);
const planes = (v: number[]) => {
  if (v.some((x) => !(x >= 0 && x < 65536))) throw new Error("ground: a number past two bytes");
  return Uint8Array.from([...v.map((x) => x & 255), ...v.map((x) => x >> 8)]);
};

/** Pieces in an order that puts neighbours after each other, each starting at the side they share, so that a path is a strip of near
 *  corners and small numbers. Only within a run of one look: runs keep their order. */
function strips({ pieces, col, over }: Square): number[][] {
  const look = (p: number[]) => [col[3 * p[0]], col[3 * p[0] + 1], col[3 * p[0] + 2], over[p[0]]].join(), N = over.length, out: number[][] = [];
  const side = (a: number, b: number) => Math.min(a, b) * N + Math.max(a, b);
  for (let i = 0; i < pieces.length; ) {
    const from = i, key = look(pieces[i]), by = new Map<number, number[]>();
    for (; i < pieces.length && look(pieces[i]) === key; i++) pieces[i].forEach((v, k, p) => { const s = side(v, p[(k + 1) % p.length]); by.get(s)?.push(i) ?? by.set(s, [i]); });
    const done = new Set<number>();
    for (let k = from; k < i; k++) {
      const next: [number, number][] = [[k, 0]]; // a piece and the corner it starts at
      for (let e; (e = next.pop()); ) {
        const [q, at] = e, p = pieces[q];
        if (done.has(q)) continue;
        done.add(q);
        const ring = [...p.slice(at), ...p.slice(0, at)];
        out.push(ring);
        ring.forEach((v, j) => {
          const w = ring[(j + 1) % ring.length], s = side(v, w), o = by.get(s)!.find((o) => !done.has(o));
          if (o !== undefined) next.push([o, pieces[o].findIndex((a, m, r) => side(a, r[(m + 1) % r.length]) === s)]);
        });
      }
    }
  }
  return out;
}

/** The unzipped file. `upright`: heights vary by corner, so they go with each. */
export function encode(squares: Square[], grid: number, upright: boolean, rest: object = {}): Uint8Array {
  const looks = new Map<string, number>(), xs: number[] = [], zs: number[] = [], look: number[] = [], over: number[] = [], counts: number[] = [], refs: number[] = [], head: Head["squares"] = [];
  for (const s of squares) {
    const id = new Map<number, number>(), at: number[][] = [], from = refs.length, count = counts.length;
    for (const p of strips(s)) {
      counts.push(p.length);
      let last = -1;
      for (const v of p) {
        const was = id.get(v);
        refs.push(was === undefined ? 0 : 1 + zig(was - (last < 0 ? at.length : last)));
        if (was === undefined) {
          const [x, z] = at[last < 0 ? at.length - 1 : last] ?? [0, 0], u = Math.round((s.xz[2 * v] - s.x) / grid), w = Math.round((s.xz[2 * v + 1] - s.z) / grid), h = Math.round(s.over[v] / RISE);
          const key = [...s.col.slice(3 * v, 3 * v + 3), ...(upright ? [] : [h])].join();
          if (!looks.has(key)) looks.set(key, looks.size);
          xs.push(zig(u - x)), zs.push(zig(w - z)), look.push(looks.get(key)!), id.set(v, at.length), at.push([u, w]);
          if (upright) over.push(zig(h));
        }
        last = id.get(v)!;
      }
    }
    if (at.length > 65535) throw new Error(`ground: ${at.length} corners in one square`);
    head.push([s.x, s.z, at.length, counts.length - count, refs.length - from]);
  }
  if (looks.size > 256) throw new Error("ground: more than 256 looks");
  const body = [planes(xs), planes(zs), Uint8Array.from(look), planes(over), Uint8Array.from(counts), planes(refs)];
  const h: Head = { grid, squares: head, looks: [...looks.keys()].map((k) => k.split(",").map(Number) as Head["looks"][number]) };
  return Buffer.concat([binWriter().pack({ ...h, ...rest }), ...body]);
}

/** The squares of a file (bin.ts readBin) on the ground `y`. */
export function decode({ buf, head, body }: { buf: ArrayBuffer; head: Head; body: number }, y: (x: number, z: number) => number): Drawn[] {
  const { grid, squares, looks } = head, b = new Uint8Array(buf, body), upright = looks[0]?.length === 3;
  const sum = (k: number) => squares.reduce((n, s) => n + s[k], 0), V = sum(2), P = sum(3), R = sum(4);
  const X = 0, Z = 2 * V, L = 4 * V, O = 5 * V, C = O + (upright ? 2 * V : 0), I = C + P;
  let v = 0, p = 0, r = 0;
  return squares.map(([x, z, corners, pieces, refs]) => {
    const pos = new Int16Array(3 * corners), col = new Uint8Array(3 * corners), index = new Uint16Array(3 * (refs - 2 * pieces)), mid = y(x, z);
    let next = 0, k = 0;
    for (const end = p + pieces; p < end; p++) {
      let first = 0, last = -1;
      for (let c = 0, n = b[C + p]; c < n; c++, r++) {
        const step = b[I + r] | (b[I + R + r] << 8);
        let at = next;
        if (step) at = (last < 0 ? next : last) + zag(step - 1);
        else {
          const by = 3 * (last < 0 ? next - 1 : last), i = 3 * next++, l = looks[b[L + v]], over = upright ? zag(b[O + v] | (b[O + V + v] << 8)) : l[3]!;
          const u = (by < 0 ? 0 : pos[by]) + zag(b[X + v] | (b[X + V + v] << 8)), w = (by < 0 ? 0 : pos[by + 2]) + zag(b[Z + v] | (b[Z + V + v] << 8));
          (pos[i] = u), (pos[i + 1] = Math.round((y(x + u * grid, z + w * grid) - mid) / RISE) + over), (pos[i + 2] = w);
          (col[i] = l[0]), (col[i + 1] = l[1]), (col[i + 2] = l[2]), v++;
        }
        if (!c) first = at;
        else if (c > 1) (index[k++] = first), (index[k++] = last), (index[k++] = at);
        last = at;
      }
    }
    return { x, y: mid, z, pos, col, index };
  });
}
