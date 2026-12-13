// Run: node --test city/web/
import assert from "node:assert/strict";
import test from "node:test";
import { gunzipSync, gzipSync } from "node:zlib";
import { bytes, Cursor, from } from "./src/load.js";

const all = Uint8Array.from({ length: 1000 }, (_, i) => (i * 7) % 251), part = (i) => all.slice(i * 400, (i + 1) * 400);
const site = {};
for (const i of [0, 1, 2]) (site[`http://x/u/a.bin.${i}.bin`] = part(i)), (site[`http://x/u/z.bin.${i}.bin`] = gzipSync(part(i)));
globalThis.location = { href: "http://x/" };
/** In place of unzip.js; the first part takes longest. */
globalThis.Worker = class {
  postMessage(url) {
    const data = site[url] ? { b: new Uint8Array(gunzipSync(site[url])).buffer } : { error: `${url}: 404` };
    setTimeout(() => this.onmessage({ data }), url.includes(".0.") ? 20 : 0);
  }
  terminate() {}
};

test("packed files read back whole, zipped or not, and a missing part is an error", async (t) => {
  t.mock.method(globalThis, "fetch", async (url) => (site[url] ? new Response(site[url]) : new Response("", { status: 404 })));
  Object.assign(from, { base: "http://x/u/", files: { "a.bin": [3, false], "z.bin": [3, true], "gone.bin": [1, false], "gonez.bin": [1, true] } });
  for (const name of ["a.bin", "z.bin"]) {
    assert.deepEqual(new Uint8Array(await bytes(name)), all);
    const c = await Cursor.open(name, 390); // across the seam of two parts
    assert.deepEqual(await c.read(new Uint8Array(30)), all.slice(390, 420));
    assert.equal(c.pos, 420);
  }
  for (const name of ["gone.bin", "gonez.bin"]) {
    await assert.rejects(bytes(name));
    await assert.rejects((await Cursor.open(name)).read(new Uint8Array(1)), /404/);
  }
});
