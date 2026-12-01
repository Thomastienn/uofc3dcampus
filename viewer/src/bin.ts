// The baked .bin format: bake.ts writes it, mesh.ts reads it. No three.js or DOM here, so node runs it.
// Layout: u32 LE header length, header JSON (space-padded to 4 bytes), then the buffers: all int16 positions, then all uint8 colours.
// Files are gzipped by bake.ts, not by the server: hosts do not compress application/octet-stream.
import type { BakedFloor } from "./campus/building.ts";

/** One mesh in a .bin file. */
export interface Part {
  name: string;
  mat: "fill" | "line" | "wall" | "shell" | "block";
  /** float count of `pos`; `col` has the same number of bytes */
  len: number;
  /** byte offsets after the header: int16 positions (xyz, or wall segments for wall/shell/block), uint8 rgb colours (linear) */
  pos: number;
  col?: number;
  /** world xyz = o + s * int16 / 32767 (mesh position and scale) */
  o: number[];
  s: number[];
}

/** A floor in a building .bin header: the baked floor with its plan and shell as parts. */
export type BinFloor = Omit<BakedFloor, "plan" | "shell"> & { parts: Part[] };

/** Collects one file's buffers: `add` makes a part, `pack` writes the header and every added part's buffers (unzipped). */
export function binWriter() {
  const i16: Int16Array[] = [], u8: number[][] = [], all: Part[] = [];
  /** `q`: quantized positions; `col`: linear rgb in 0..1, one per position float. */
  const add = (name: string, mat: Part["mat"], q: Int16Array, o: number[], s: number[], col?: number[]): Part => {
    const p: Part = { name, mat, len: q.length, pos: i16.length, col: col && u8.length, o, s }; // array index, fixed to bytes in pack
    i16.push(q);
    if (col) u8.push(col);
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
    u8.forEach((a, i) => out.set(a.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255)), body + u8Off[i]));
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
