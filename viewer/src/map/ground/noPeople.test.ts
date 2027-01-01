// The campus has no decorative human figures (public-art sculptures are building models, not props).
// Run `npm run bake` first.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { gunzipSync } from "node:zlib";

const ROOT = new URL("../../../../", import.meta.url).pathname;

test("no person prop is modelled or baked onto the map", () => {
  const buf = gunzipSync(readFileSync(ROOT + "data/bin/scenery.bin"));
  const { props, details }: Record<"props" | "details", Record<string, number[]>> = JSON.parse(buf.subarray(4, 4 + buf.readUInt32LE(0)).toString());
  const names = [...readdirSync(ROOT + "models/_props"), ...readdirSync(ROOT + "models/_details"), ...Object.keys(props), ...Object.keys(details)];
  assert.ok(Object.keys(props).length > 0);
  assert.deepEqual(names.filter((n) => /person|people/i.test(n)), []);
});
