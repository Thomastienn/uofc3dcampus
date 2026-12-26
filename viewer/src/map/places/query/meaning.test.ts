import assert from "node:assert/strict";
import { test } from "node:test";
import { meaningFinder, readVectors } from "./meaning.ts";

/** The hash the file names a word by. */
const fnv = (w: string) => [...w].reduce((x, c) => Math.imul(x ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
/** A file as scripts/fetch_word_vectors.py writes it, but not gzipped: 4 numbers a word, the most common word first. */
function made(all: Record<string, number[]>): ArrayBuffer {
  const words = Object.keys(all), head = new Uint32Array([words.length, 4, ...words.map(fnv)]);
  const body = Object.values(all).flatMap(([a, b, c, d]) => [(a & 15) | ((b & 15) << 4), (c & 15) | ((d & 15) << 4)]);
  return new Uint8Array([...new Uint8Array(head.buffer), ...body]).buffer;
}
const v = readVectors(made({ heat: [7, 0, 0, 0], food: [0, 7, 0, 0], warm: [6, 1, 0, 0], lunch: [1, 6, 0, 0], bike: [0, 0, 7, 0], repair: [0, 0, 3, -7], fix: [0, 0, 2, -7], stuff: [0, 0, 0, 7] }));
const f = meaningFinder([["microwave", "heat up my food"], ["bike shop", "bike repair"], ["bike rack", "bike"]], v);
const best = (q: string) => [...f(q)].map(([key, { fit }]) => [key, fit] as const).sort((a, b) => b[1] - a[1])[0];

test("a word's place in the file and its numbers, below zero too", () => {
  assert.deepEqual([v.find("heat"), v.find("fix"), v.find("nope")], [0, 6, undefined]);
  assert.deepEqual([...v.of(["heat"])!], [1, 0, 0, 0]);
  const [, , c, d] = v.of(["repair"])!;
  assert.ok(c > 0 && d < 0 && Math.abs(d / c + 7 / 3) < 1e-6);
  assert.equal(v.of(["nope"]), null);
});

test("a text finds what means the same in other words", () => {
  const [key, fit] = best("warm my lunch");
  assert.equal(key, "microwave");
  assert.ok(fit > 0.9);
  assert.equal(best("fix my bike")[0], "bike shop");
  assert.ok(Math.abs(best("heat food")[1] - 1) < 1e-6, "the same words are the same");
});

test("the text that fits best is said with its key", () => {
  const two = meaningFinder([["bike shop", "bike"], ["bike shop", "bike repair"], ["bike shop", "warm lunch"]], v);
  assert.deepEqual(["fix my bike", "food"].map((q) => two(q).get("bike shop")!.by), ["bike repair", "warm lunch"]);
});

test("an f may be a ph", () => {
  const by = meaningFinder([["Drug store", "pharmacy"]], readVectors(made({ pharmacy: [7, 0, 0, 0] })));
  assert.ok(by("farmacy").get("Drug store")!.fit > 0.9);
});

test("a mistyped word is read as the word it is near, for a little less", () => {
  for (const q of ["reapir bike", "repiar bike", "repairr bike", "repar bike"]) {
    const [key, fit] = best(q);
    assert.equal(key, "bike shop", q);
    assert.ok(fit < best("repair bike")[1], q);
  }
});

test("a word nobody knows may be two typed as one", () => {
  assert.equal(best("bikerepair")[0], "bike shop");
  assert.ok(best("bikerepair")[1] > 0.9 && best("bikerepair")[1] < 1);
});

test("a word nobody knows costs, and one that says nothing does not count", () => {
  assert.ok(best("bike zzzzzzzz")[1] < best("bike")[1]);
  assert.equal(best("where can i get my bike")[1], best("bike")[1]);
  assert.equal(best("bike stuff")[1], best("bike")[1]);
  assert.equal(f("zzzzzzzz").size, 0);
});
