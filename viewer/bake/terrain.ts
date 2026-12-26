// Offline: data/terrain.json -> data/bin/terrain.bin (gzipped; the decoder is decodeTerrain in src/map/ground/terrain.ts).
// The json stays the source of truth: its 88k triangles are 3/4 of its size, but the mesh is a right-triangle bintree, so a
// depth-first shape (2 bits per node) rebuilds them, and the points go planar and delta-coded. Layout: see TerrainBin.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { binWriter } from "../src/bin.ts";
import { ABSENT, LEAF, SPLIT, type TerrainFile } from "../src/map/ground/terrain.ts";

type V = [number, number];

/** The unzipped terrain.bin for a terrain file. */
export function encodeTerrain(file: TerrainFile): Uint8Array {
  const { v, t, ...tin } = file.tin, { n } = tin, N = n + 1, nv = v.length / 3;
  const key = (p: V) => p[1] * N + p[0], mid = (a: V, b: V): V => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const pt = (i: number): V => [v[3 * i], v[3 * i + 1]];
  // a node is told apart by its right-angle corner and hypotenuse middle, as in terrain()
  const id = (c: V, md: V) => key(c) * N * N + key(md);
  const leaves = new Set<number>(), splits = new Set<number>();
  for (let k = 0; k < t.length; k += 3) {
    const [a, b, c] = [pt(t[k]), pt(t[k + 1]), pt(t[k + 2])];
    leaves.add(id(c, mid(a, b)));
    // the ancestors: descend to the leaf's centre, every node passed is split
    const u = (a[0] + b[0] + c[0]) / 3, q = (a[1] + b[1] + c[1]) / 3;
    let [ra, rb, rc]: [V, V, V] = u >= q ? [[0, 0], [n, n], [n, 0]] : [[n, n], [0, 0], [0, n]];
    for (let md = mid(ra, rb); id(rc, md) !== id(c, mid(a, b)); md = mid(ra, rb)) {
      splits.add(id(rc, md));
      const s = (p: V) => (md[0] - rc[0]) * (p[1] - rc[1]) - (md[1] - rc[1]) * (p[0] - rc[0]);
      [ra, rb, rc] = s([u, q]) * s(ra) >= 0 ? [rc, ra, md] : [rb, rc, md];
    }
  }
  const codes: number[] = [];
  const node = (a: V, b: V, c: V) => {
    const md = mid(a, b), code = leaves.has(id(c, md)) ? LEAF : splits.has(id(c, md)) ? SPLIT : ABSENT;
    codes.push(code);
    if (code === SPLIT) node(c, a, md), node(b, c, md);
  };
  node([0, 0], [n, n], [n, 0]), node([n, n], [0, 0], [0, n]);
  const shape = new Uint8Array(Math.ceil(codes.length / 4));
  codes.forEach((c, k) => (shape[k >> 2] |= c << ((k & 3) * 2)));
  if (!Array.from(v).every((x) => Number.isInteger(x) && Math.abs(x) < 16384)) throw new Error("terrain: a point is not a small integer"); // a delta past int16 would wrap silently
  const planar = new Int16Array(3 * nv); // int16 deltas of each column in turn: i, j, height
  for (let f = 0; f < 3; f++) for (let k = 0; k < nv; k++) planar[f * nv + k] = v[3 * k + f] - (k ? v[3 * k - 3 + f] : 0);
  const { tin: _, ...rest } = file;
  const head = binWriter().pack({ ...rest, nv, tin });
  return Buffer.concat([head, new Uint8Array(planar.buffer), shape]);
}

if (import.meta.main) {
  const DATA = new URL("../../data/", import.meta.url).pathname;
  if (!existsSync(DATA + "terrain.json")) console.log("no data/terrain.json: terrain.bin not written (the app is flat without it)");
  else {
    const raw = encodeTerrain(JSON.parse(readFileSync(DATA + "terrain.json", "utf8"))), gz = gzipSync(raw, { level: 9 });
    mkdirSync(DATA + "bin", { recursive: true });
    writeFileSync(DATA + "bin/terrain.bin", gz);
    console.log("terrain.bin", (raw.length / 1024).toFixed(0), "KB,", (gz.length / 1024).toFixed(0), "KB gzipped");
  }
}
