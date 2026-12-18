import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { gunzipSync, gzipSync } from "node:zlib";
import { encodeTerrain } from "../../../bake/terrain.ts";
import { parseBin } from "../../bin.ts";
import { decodeTerrain, type TerrainBin, type TerrainFile } from "./terrain.ts";

const FILE = new URL("../../../../data/terrain.json", import.meta.url).pathname;

test("terrain.bin decodes to the same mesh, and gzips under 150 KB", { skip: !existsSync(FILE) && "no data/terrain.json" }, () => {
  const src: TerrainFile = JSON.parse(readFileSync(FILE, "utf8")), raw = encodeTerrain(src), gz = gzipSync(raw, { level: 9 });
  console.log("terrain.bin", raw.length, "bytes,", gz.length, "gzipped");
  assert.ok(gz.length < 150 * 1024);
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
  const { v: _v, t: _t, ...ta } = a, { v: _w, t: _u, ...tb } = b;
  assert.deepEqual(ta, tb);
});
