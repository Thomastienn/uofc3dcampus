// The baked .bin format: bake.ts writes it, mesh.ts reads it. No three.js or DOM here, so node runs it.
// Layout: u32 LE header length, header JSON (space-padded to 4 bytes), then the buffers: all int16 positions and indices, then all uint8 colours.
// fill and line parts are indexed, their unique positions delta-coded: the plans' triangle soup gzips ~25% smaller and takes less GPU memory.
// Files are gzipped by bake.ts, not by the server: hosts do not compress application/octet-stream.
import type { BakedArea, BakedFloor } from "./campus/building.ts";

/** One mesh in a .bin file. */
export interface Part {
  name: string;
  mat: "fill" | "line" | "wall" | "shell" | "block" | "upright" | "room" | "hall" | "wet" | "top";
  /** float count of `pos`; `col` has the same number of bytes */
  len: number;
  /** fill, upright and line: byte offset and count of the index, coded as the distance back from the next new vertex (0 = new);
   * uint16, uint32 over 65535 vertices (len / 3) */
  idx?: number;
  n?: number;
  /** byte offsets after the header: int16 positions (xyz, or wall segments for wall/shell/block), uint8 rgb colours (linear) */
  pos: number;
  col?: number;
  /** world xyz = o + s * int16 / 32767 (mesh position and scale) */
  o: number[];
  s: number[];
}

/** A floor in a building .bin header: the baked floor without its geometry. */
export type BinFloor = Omit<BakedFloor, "plan" | "shell" | "cut" | "areas">;
/** Header of <ID>.floors.bin: each floor's plan and shell as parts and its areas, in the order of the building's floors. */
export interface FloorParts { floors: { parts: Part[]; areas: BakedArea[] }[] }

const wide = (len: number) => len / 3 > 65535; // uint16 index 65535 is WebGL2's primitive restart

/** Dedupes a part's vertices (position and colour): the unique positions, delta-coded per axis, their colours and the coded index. */
function indexed(q: Int16Array, col: Uint8Array) {
  const seen = new Map<string, number>(), pos: number[] = [], c: number[] = [], code: number[] = [];
  for (let i = 0; i < q.length; i += 3) {
    const v = [q[i], q[i + 1], q[i + 2], col[i], col[i + 1], col[i + 2]], key = v.join();
    let j = seen.get(key);
    code.push(j === undefined ? 0 : seen.size - j);
    if (j === undefined) seen.set(key, (j = seen.size)), pos.push(v[0], v[1], v[2]), c.push(v[3], v[4], v[5]);
  }
  const d = Int16Array.from(pos, (v, i) => v - (i < 3 ? 0 : pos[i - 3])); // wraps in int16, as does the sum that undoes it
  const index = wide(d.length) ? new Int16Array(Uint32Array.from(code).buffer) : Int16Array.from(code);
  return { pos: d, col: Uint8Array.from(c), index, n: code.length };
}

/** A part's arrays: int16 positions, uint8 colours and, for an indexed part, its index. */
export function buffers(buf: ArrayBuffer, body: number, p: Part) {
  const pos = new Int16Array(buf, body + p.pos, p.len), col = p.col === undefined ? undefined : new Uint8Array(buf, body + p.col, p.len);
  if (p.idx === undefined) return { pos, col };
  const sum = pos.slice();
  for (let i = 3; i < sum.length; i++) sum[i] += sum[i - 3];
  const at = body + p.idx, n = p.n!;
  const index = wide(p.len) ? new Uint32Array(buf.slice(at, at + 4 * n)) : new Uint16Array(buf.slice(at, at + 2 * n));
  for (let i = 0, next = 0; i < n; i++) {
    const back = index[i];
    index[i] = next - back;
    if (!back) next++;
  }
  return { pos: sum, col, index };
}

const SQUARE = 200; // m
/** Cuts a ground part into map squares, so the camera skips those off screen: sorts its index by the square each triangle's first
 *  corner is in, the order kept inside a square. Gives each square's run of the index and its bounding sphere in the part's own
 *  units (o and s are the mesh's position and scale). */
export function squares({ o, s }: Pick<Part, "o" | "s">, pos: Int16Array, index: Uint16Array | Uint32Array) {
  const n = pos.length / 3, w = Float32Array.from(pos, (v, i) => o[i % 3] + (s[i % 3] * v) / 32767);
  const x0 = Math.floor((o[0] - s[0]) / SQUARE), z0 = Math.floor((o[2] - s[2]) / SQUARE), nx = Math.floor((o[0] + s[0]) / SQUARE) - x0 + 1;
  const of = Uint16Array.from({ length: n }, (_, v) => (Math.floor(w[3 * v + 2] / SQUARE) - z0) * nx + Math.floor(w[3 * v] / SQUARE) - x0);
  const runs: { start: number; count: number; lo: number[]; hi: number[] }[] = []; // by square, holes where it has none
  for (let i = 0; i < index.length; i += 3) {
    const { lo, hi } = (runs[of[index[i]]] ??= { start: 0, count: 0, lo: [Infinity, Infinity, Infinity], hi: [-Infinity, -Infinity, -Infinity] });
    runs[of[index[i]]].count += 3;
    for (let k = i; k < i + 3; k++) for (let a = 0; a < 3; a++) {
      const v = w[3 * index[k] + a];
      if (v < lo[a]) lo[a] = v;
      if (v > hi[a]) hi[a] = v;
    }
  }
  let start = 0;
  runs.forEach((r) => ((r.start = start), (start += r.count), (r.count = 0)));
  const was = index.slice();
  for (let i = 0; i < was.length; i += 3) {
    const r = runs[of[was[i]]];
    for (let k = 0; k < 3; k++) index[r.start + r.count++] = was[i + k];
  }
  return runs.flatMap(({ start, count, lo, hi }) => ({
    start, count, center: lo.map((v, a) => ((v + hi[a]) / 2 - o[a]) / s[a]), radius: Math.hypot(...lo.map((v, a) => hi[a] - v)) / 2 / Math.max(...s),
  }));
}

/** Collects one file's buffers: `add` makes a part, `pack` writes the header and every added part's buffers (unzipped). */
export function binWriter() {
  const i16: Int16Array[] = [], u8: Uint8Array[] = [], all: Part[] = [];
  /** `q`: quantized positions; `col`: linear rgb in 0..1, one per position float. */
  const add = (name: string, mat: Part["mat"], q: Int16Array, o: number[], s: number[], col?: number[]): Part => {
    const rgb = col && Uint8Array.from(col, (v) => Math.round(Math.min(1, Math.max(0, v)) * 255));
    const x = rgb && mat !== "block" ? indexed(q, rgb) : null;
    const p: Part = { name, mat, len: (x?.pos ?? q).length, pos: i16.length, col: rgb && u8.length, o, s }; // array index, fixed to bytes in pack
    i16.push(x?.pos ?? q);
    if (x) (p.idx = i16.length), (p.n = x.n), i16.push(x.index);
    if (rgb) u8.push(x?.col ?? rgb);
    all.push(p);
    return p;
  };
  const pack = (header: object) => {
    // array indices -> byte offsets: all int16 buffers first (stays 2-byte aligned), then uint8
    const i16Off: number[] = [], u8Off: number[] = [];
    let o = 0;
    for (const a of i16) i16Off.push(o), (o += a.length * 2);
    for (const a of u8) u8Off.push(o), (o += a.length);
    for (const p of all) {
      p.pos = i16Off[p.pos];
      if (p.idx !== undefined) p.idx = i16Off[p.idx];
      if (p.col !== undefined) p.col = u8Off[p.col];
    }
    let json = JSON.stringify(header);
    json += " ".repeat((4 - ((4 + new TextEncoder().encode(json).length) % 4)) % 4);
    const head = new TextEncoder().encode(json);
    const out = new Uint8Array(4 + head.length + o);
    new DataView(out.buffer).setUint32(0, head.length, true);
    out.set(head, 4);
    const body = 4 + head.length;
    i16.forEach((a, i) => new Int16Array(out.buffer, body + i16Off[i], a.length).set(a));
    u8.forEach((a, i) => out.set(a, body + u8Off[i]));
    return out;
  };
  return { add, pack };
}

/** An unzipped .bin: its parsed header and the byte offset where the buffers start (Part offsets count from there). */
export function parseBin<H>(buf: ArrayBuffer) {
  const n = new DataView(buf).getUint32(0, true);
  const head: H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  return { head, body: 4 + n };
}

/** Fetch and unzip a baked .bin: the buffer, its parsed header and where the geometry starts. */
export async function readBin<H>(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status} (run npm run bake)`);
  const buf = await new Response(res.body!.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  return { buf, ...parseBin<H>(buf) };
}

/** A baked JSON file for all who ask, fetched and parsed once; a failed fetch is forgotten, so the next ask tries again. */
export function once<T>(url: string) {
  let file: Promise<T> | undefined;
  return () => (file ??= fetch(url).then((r): Promise<T> => (r.ok ? r.json() : Promise.reject(new Error(`${url}: ${r.status}`))))
    .catch((e) => {
      file = undefined;
      throw e;
    }));
}
