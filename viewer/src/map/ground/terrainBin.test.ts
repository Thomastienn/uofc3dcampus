import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { gunzipSync, gzipSync } from "node:zlib";
import { encodeTerrain } from "../../../bake/terrain.ts";
import { parseBin } from "../../bin.ts";
import { decodeTerrain, terrain, type TerrainBin, type TerrainFile } from "./terrain.ts";

const FILE = new URL("../../../../data/terrain.json", import.meta.url).pathname;

/** Encode, gzip, decode: the same points, triangles and fields come back. Returns the gzipped size. */
function roundTrip(src: TerrainFile) {
  const raw = encodeTerrain(src), gz = gzipSync(raw, { level: 9 });
  const bytes = gunzipSync(gz), buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length) as ArrayBuffer;
  const out = decodeTerrain({ buf, ...parseBin<TerrainBin["head"]>(buf) }), N = src.tin.n + 1;
  const hgt = (m: TerrainFile["tin"]) => new Map(Array.from({ length: m.v.length / 3 }, (_, k) => [m.v[3 * k + 1] * N + m.v[3 * k], m.v[3 * k + 2]]));
  assert.deepEqual(hgt(out.tin), hgt(src.tin));
  assert.equal(out.tin.v.length, src.tin.v.length);
  const leaves = (m: TerrainFile["tin"]) => {
    const s = new Set<number>(), key = (i: number, j: number) => j * N + i;
    for (let k = 0; k < m.t.length; k += 3) {
      const [a, b, c] = [m.t[k], m.t[k + 1], m.t[k + 2]].map((i) => 3 * i);
      s.add(key(m.v[c], m.v[c + 1]) * N * N + key((m.v[a] + m.v[b]) / 2, (m.v[a + 1] + m.v[b + 1]) / 2));
    }
    return s;
  };
  assert.equal(out.tin.t.length, src.tin.t.length);
  assert.deepEqual(leaves(out.tin), leaves(src.tin));
  const { tin: a, ...rest } = out, { tin: b, ...srcRest } = src;
  assert.deepEqual(rest, srcRest);
  const { v: _v, t: _t, kids: _k, ...ta } = a, { v: _w, t: _u, ...tb } = b;
  assert.deepEqual(ta, tb);
  console.log("terrain.bin", raw.length, "bytes,", gz.length, "gzipped");
  return gz.length;
}

test("terrain.bin decodes to the same mesh, and gzips under 150 KB", { skip: !existsSync(FILE) && "no data/terrain.json" }, () => {
  assert.ok(roundTrip(JSON.parse(readFileSync(FILE, "utf8"))) < 150 * 1024);
});

test("terrain.bin keeps a cut-away half, a split half, a negative height and an empty mesh", () => {
  const file = (v: number[], t: number[]): TerrainFile => ({ datumM: 1100, x0: -4, z0: -4, step: 4, nx: 2, nz: 2, buildings: { MS: 3.5 }, tin: { x0: -4, z0: -4, step: 4, n: 2, w: 2, h: 2, v, t } });
  // the half over the diagonal is split in two at the middle (1, 1); the half under it is not there
  roundTrip(file([2, 2, 30, 0, 0, -12, 0, 2, 7, 1, 1, 0], [2, 0, 3, 1, 2, 3]));
  roundTrip(file([], []));
  assert.throws(() => encodeTerrain(file([0, 0, 40000, 2, 2, 0, 2, 0, 0], [0, 1, 2])), /small integer/);
});

test("the ground read from terrain.bin is the ground of terrain.json: same heights, and a mesh facing up", { skip: !existsSync(FILE) && "no data/terrain.json" }, () => {
  const src: TerrainFile = JSON.parse(readFileSync(FILE, "utf8")), raw = encodeTerrain(src), buf = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length) as ArrayBuffer;
  const a = terrain(src), b = terrain(decodeTerrain({ buf, ...parseBin<TerrainBin["head"]>(buf) }));
  for (let x = -1600; x < 1200; x += 13.7) for (let z = -1400; z < 2000; z += 17.3) assert.equal(b.y(x, z), a.y(x, z));
  const { pos, index, normal } = b.mesh();
  for (let k = 0; k < pos.length; k += 300) assert.ok(Math.abs(pos[k + 1] - a.y(pos[k], pos[k + 2])) < 1e-3 || pos[k] > 1022.9 || pos[k + 2] > 1867.9);
  for (const i of index) assert.ok(normal[4 * i + 1] > 0);
});
