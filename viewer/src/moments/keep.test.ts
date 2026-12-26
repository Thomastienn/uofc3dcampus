import assert from "node:assert/strict";
import { test } from "node:test";
import { dbHere } from "./dbHere.ts";
import { moments } from "./keep.ts";

const NOW = Date.UTC(2026, 11, 26, 20), id = (c: string) => c.repeat(22);
const ask = (method: string, body?: unknown, origin = "https://map.test") =>
  new Request("https://map.test/api/moments", { method, headers: { Origin: origin }, body: body === undefined ? undefined : JSON.stringify(body) });

test("moments are counted by place and phrase, the latest first, and hold no id", async () => {
  const db = dbHere();
  for (const [c, place, what] of [["a", "TFDL", "nap"], ["b", "TFDL", "nap"], ["c", "MS 211", "lost"]]) assert.equal((await moments(ask("POST", { id: id(c), place, what }), db, undefined, NOW)).status, 200);
  assert.deepEqual(await (await moments(ask("GET"), db, undefined, NOW)).json(), [
    { place: "MS 211", what: "lost", n: 1, day: "2026-12-26" }, { place: "TFDL", what: "nap", n: 2, day: "2026-12-26" },
  ]);
});

test("the same moment sent twice counts once, and its id takes it back", async () => {
  const db = dbHere(), m = { id: id("a"), place: "TFDL", what: "nap" }, count = async () => ((await (await moments(ask("GET"), db, undefined, NOW)).json()) as { n: number }[]).map((r) => r.n);
  await moments(ask("POST", m), db, undefined, NOW);
  await moments(ask("POST", m), db, undefined, NOW);
  assert.deepEqual(await count(), [1]);
  await moments(ask("DELETE", { ...m, id: id("z") }), db, undefined, NOW);
  assert.deepEqual(await count(), [1]);
  await moments(ask("DELETE", m), db, undefined, NOW);
  assert.deepEqual(await count(), []);
});

test("refused: another site's page, words of one's own, no id, too many, no database", async () => {
  const db = dbHere(), m = { id: id("a"), place: "TFDL", what: "nap" };
  assert.equal((await moments(ask("POST", m, "https://else.test"), db)).status, 403);
  for (const bad of [{ ...m, what: "Sam was here" }, { ...m, id: "1" }, { ...m, place: "" }, { ...m, place: "x".repeat(200) }, null, "nap"]) assert.equal((await moments(ask("POST", bad), db)).status, 400);
  assert.equal((await moments(ask("POST", m), db, { limit: async () => ({ success: false }) })).status, 429);
  assert.equal((await moments(ask("GET"))).status, 503);
  assert.deepEqual(await (await moments(ask("GET"), db)).json(), []);
});
