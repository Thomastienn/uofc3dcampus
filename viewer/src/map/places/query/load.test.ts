import assert from "node:assert/strict";
import { test } from "node:test";
import { gzipSync } from "node:zlib";
import { searchUsed, whenSearched } from "../../../ui/search/used.ts";
import { ui } from "../../../ui/store.ts";
import { loadWording } from "./load.ts";
import type { needFinder } from "./needs.ts";

/** One word that nothing says: hash 1, two numbers. */
const VECTORS = gzipSync(new Uint8Array(new Uint32Array([1, 2, 1, 0]).buffer).slice(0, 13)), PHRASES = JSON.stringify({ needs: { coffee: ["latte"] }, alike: {}, subjects: {} });

test("search gets its phrases without the vectors too, none without the phrases, and is told either way", async (t) => {
  t.mock.method(console, "warn", () => {});
  const files: Record<string, string | Uint8Array> = {};
  t.mock.method(globalThis, "fetch", async (url: string) => (url in files ? new Response(files[url] as BodyInit) : new Response("<html>", { status: 404 })));
  const load = async (have: typeof files) => {
    for (const k of Object.keys(files)) delete files[k];
    Object.assign(files, have);
    ui.set({ wording: null });
    let got: ReturnType<typeof needFinder> | undefined;
    await loadWording((n) => (got = n));
    const w = ui.get().wording!;
    return [got?.exact("latte").map((n) => n.key), !!w.phrases, !!w.vectors];
  };
  assert.deepEqual(await load({ "/needs_manual.json": PHRASES, "/word_vectors.bin": VECTORS }), [["coffee"], true, true]);
  assert.deepEqual(await load({ "/needs_manual.json": PHRASES }), [["coffee"], true, false]);
  assert.deepEqual(await load({ "/word_vectors.bin": VECTORS }), [undefined, false, true]);
});

test("what only a search needs waits for the first one, loads once, and at once after it", () => {
  const got: string[] = [];
  whenSearched(() => got.push("a"));
  assert.equal(got.length, 0);
  searchUsed(), searchUsed();
  whenSearched(() => got.push("b"));
  assert.deepEqual(got, ["a", "b"]);
});
