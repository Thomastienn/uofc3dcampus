import assert from "node:assert/strict";
import { test } from "node:test";
import { gzipSync } from "node:zlib";
import { packShapes, readPlain, STEP, unpackShapes, type Shape } from "./plain.ts";

/** Each triangle's corners in STEPs, in file order. */
const corners = (g: ReturnType<typeof unpackShapes>[number]) => Array.from(g.index!.array, (i) => [0, 1, 2].map((d) => Math.round(g.attributes.position.array[3 * i + d] / STEP)));
const asked = ({ pos, tris }: Shape) => tris.map((i) => pos.slice(3 * i, 3 * i + 3));

/** A slab that reaches both ends of the int16 range, corners shared and out of order; a shape with nothing in it; a triangle. */
const SHAPES: Shape[] = [
  { pos: [32767, 0, -32767, -32767, 5, 32767, 32767, 5, 32767, -32767, 0, -32767, 1, 2, 3], tris: [2, 0, 1, 1, 0, 3] },
  { pos: [], tris: [] },
  { pos: [100, 200, 300, -100, -200, -300, 0, 0, 0], tris: [0, 1, 2] },
];

test("the shapes come back corner for corner, a step across the whole range too", () => {
  const { counts, bytes } = packShapes(SHAPES), geos = unpackShapes(counts, bytes);
  assert.deepEqual(counts, [[4, 2], [0, 0], [3, 1]]); // the corner no triangle uses is left out
  geos.forEach((g, i) => assert.deepEqual(corners(g), asked(SHAPES[i])));
});

test("a building gets its walls and the concrete under them in metres, one without any only its walls", async (t) => {
  const { counts, bytes } = packShapes([SHAPES[2], SHAPES[2], SHAPES[0], SHAPES[1]]);
  const json = Buffer.from(JSON.stringify({ codes: [["AA", ...counts[0], ...counts[1]], ["BB", ...counts[2], ...counts[3]]] })), len = Buffer.alloc(4);
  len.writeUInt32LE(json.length);
  t.mock.method(globalThis, "fetch", async () => new Response(gzipSync(Buffer.concat([len, json, bytes]))));
  const city = await readPlain(), names = (code: string) => city(code).children.map((o) => ((o as unknown as { material: { name: string } }).material.name));
  assert.deepEqual([names("AA"), names("BB")], [["plain", "footing"], ["plain"]]);
  assert.throws(() => city("CC"), /plain\.bin/);
});
