import assert from "node:assert/strict";
import { test } from "node:test";
import { gzipSync } from "node:zlib";
import { readFootings } from "./footings.ts";

test("each building gets its own strips, from the wall's foot down, in metres", async (t) => {
  const json = Buffer.from(JSON.stringify({ codes: [["AA", 1], ["BB", 2]] })), pad = Buffer.alloc((4 - (json.length % 4)) % 4, " ");
  const len = Buffer.alloc(4);
  len.writeUInt32LE(json.length + pad.length);
  const cm = Int16Array.from([0, 0, 0, 200, 0, 0, -30, 0, 10, 0, 0, 10, 300, -40, 500, 0, 0, 600, 0, 0, -50]);
  t.mock.method(globalThis, "fetch", async () => new Response(gzipSync(Buffer.concat([len, json, pad, Buffer.from(cm.buffer)]))));
  const footing = await readFootings(), a = footing("AA")!.geometry, b = footing("BB")!.geometry;
  a.computeBoundingBox(), b.computeBoundingBox();
  assert.deepEqual([a.index!.count, b.index!.count], [6, 12]);
  assert.deepEqual([a.boundingBox!.max.x, a.boundingBox!.max.y], [2, 0]);
  assert.ok(Math.abs(a.boundingBox!.min.y + 0.3) < 1e-6 && Math.abs(b.boundingBox!.min.y + 0.5) < 1e-6);
  assert.deepEqual([b.boundingBox!.max.x, b.boundingBox!.max.z], [6, 3]);
  assert.equal(footing("CC"), undefined);
});
