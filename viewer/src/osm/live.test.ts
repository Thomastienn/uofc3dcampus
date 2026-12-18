import assert from "node:assert/strict";
import { test } from "node:test";
import type { OsmElement } from "./elements.ts";
import { osm } from "./live.ts";

const element = (id: string) => ({ osm: id }) as OsmElement;
const [a, b, c] = ["n1", "n2", "w3"].map(element);
const shown = () => osm.get().pick?.open.map((e) => e.osm);

test("a spot with several things opens its list, and back goes one step at a time", () => {
  osm.spot(1, 2, [a, b]);
  assert.deepEqual(shown(), []);
  osm.open(a);
  osm.open(c);
  assert.deepEqual(shown(), ["n1", "w3"]);
  osm.back();
  assert.deepEqual(shown(), ["n1"]);
  osm.back();
  assert.deepEqual(shown(), []);
  osm.close();
  assert.equal(osm.get().pick, null);
  osm.open(a);
  assert.equal(osm.get().pick, null, "nothing opens without a spot");
});

test("a spot with one thing opens it at once", () => {
  osm.spot(1, 2, [a]);
  assert.deepEqual(shown(), ["n1"]);
  osm.close();
});

test("a failed load says so and the next call tries again", async (t) => {
  const answers = [() => Promise.reject(new Error("offline")), () => Promise.resolve(Response.json({ formatVersion: 1, fetched: "2026-12-17", elements: [] }))];
  const fetched = t.mock.method(globalThis, "fetch", () => answers.shift()!());
  await osm.load();
  assert.equal(osm.get().failed, true);
  await osm.load();
  assert.equal(osm.get().failed, false);
  assert.ok(osm.get().data);
  await osm.load();
  assert.equal(fetched.mock.callCount(), 2, "fetched once only");
});
