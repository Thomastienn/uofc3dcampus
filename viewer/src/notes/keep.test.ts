import assert from "node:assert/strict";
import { test } from "node:test";
import { dbHere } from "./dbHere.ts";
import { isFine } from "./judge.ts";
import { isKnown, notes } from "./keep.ts";
import type { Latest, Note, Page } from "./text.ts";

const NOW = Date.UTC(2026, 11, 26, 20), id = (c: string) => c.repeat(22);
const ask = (method: string, body?: unknown, origin = "https://map.test") =>
  new Request("https://map.test/api/notes", { method, headers: { Origin: origin }, body: body === undefined ? undefined : JSON.stringify(body) });
const uses = () => ({ db: dbHere(), known: async (p: string) => ["TFDL", "MS", "MS 211"].includes(p), fine: async (t: string) => !t.includes("mean") });
type Uses = ReturnType<typeof uses>;
const post = async (u: Uses, c: string, text: string, place = "TFDL") => (await notes(ask("POST", { id: id(c), place, text }), u, NOW)).json() as Promise<Note & { state: string }>;
const texts = async (u: Uses) => ((await (await notes(ask("GET"), u, NOW)).json()) as Note[]).map((x) => x.text);

test("a fine note is up at once, the latest first, and gives out no id", async () => {
  const u = uses();
  await post(u, "a", "napped  here\nin 2014");
  await post(u, "b", "you will pass", "MS 211");
  assert.deepEqual(await (await notes(ask("GET"), u, NOW)).json(), [{ n: 2, place: "MS 211", text: "you will pass", day: "2026-12-26", count: 1 }, { n: 1, place: "TFDL", text: "napped here in 2014", day: "2026-12-26", count: 1 }]);
});

test("the map gets each place's latest and how many; a card gets its own ten at a time, a building's with its rooms'", async () => {
  const u = uses(), page = async (q: string) => { const p = await (await notes(new Request(`https://map.test/api/notes?${q}`), u, NOW)).json() as Page; return [p.notes.map((x) => x.n), p.more]; };
  for (let i = 0; i < 24; i++) await post(u, "abcdefghijklmnopqrstuvwxyz"[i], i === 23 ? "mean" : `note ${i}`, i % 2 ? "MS 211" : "MS");
  await post(u, "z", "elsewhere");
  assert.deepEqual(((await (await notes(ask("GET"), u, NOW)).json()) as Latest[]).map((x) => [x.place, x.n, x.count]), [["TFDL", 25, 1], ["MS", 23, 12], ["MS 211", 22, 11]]);
  assert.deepEqual(await page("of=MS"), [[23, 22, 21, 20, 19, 18, 17, 16, 15, 14], true]);
  assert.deepEqual(await page("of=MS&before=14"), [[13, 12, 11, 10, 9, 8, 7, 6, 5, 4], true]);
  assert.deepEqual(await page("of=MS&before=4"), [[3, 2, 1], false]);
  assert.deepEqual(await page("of=MS+211&before=4"), [[2], false]);
  assert.deepEqual(await page("of=Sam"), [[], false]);
});

test("a held note is seen by nobody until the owner keeps it, and then no report takes it down", async () => {
  const u = uses(), { n, state } = await post(u, "a", "a mean one");
  assert.equal(state, "held");
  assert.deepEqual(await texts(u), []);
  await u.db.batch([u.db.prepare("UPDATE notes SET state = 'kept' WHERE n = ?").bind(String(n))]);
  await notes(ask("PATCH", { n }), u, NOW);
  assert.deepEqual(await texts(u), ["a mean one"]);
});

test("a report takes a note down; only its own id takes it back; sent twice it is there once", async () => {
  const u = uses(), a = await post(u, "a", "one");
  await post(u, "a", "one");
  await post(u, "b", "two", "MS 211");
  await notes(ask("PATCH", { n: a.n }), u, NOW);
  assert.deepEqual(await texts(u), ["two"]);
  await notes(ask("DELETE", { id: id("z") }), u, NOW);
  assert.deepEqual(await texts(u), ["two"]);
  await notes(ask("DELETE", { id: id("b") }), u, NOW);
  assert.deepEqual(await texts(u), []);
});

test("refused: another site, an unknown place, links, ways to reach someone, too long, too many, no database", async () => {
  const u = uses(), m = { id: id("a"), place: "TFDL", text: "hi" };
  assert.equal((await notes(ask("POST", m, "https://else.test"), u)).status, 403);
  for (const bad of [{ ...m, place: "Sam" }, { ...m, text: "see spam.com" }, { ...m, text: "see spam\u200b.com" }, { ...m, text: "see spam\u200d.com" }, { ...m, text: "\u202e" }, { ...m, text: "me@mail.ca" }, { ...m, text: "insta @sam" }, { ...m, text: "call 403 555 0182" }, { ...m, text: " " }, { ...m, text: "x".repeat(141) }, { ...m, id: "1" }, null])
    assert.equal((await notes(ask("POST", bad), u)).status, 400);
  assert.equal((await notes(ask("POST", { ...m, text: "class of 2014, back in 2026" }), u)).status, 200);
  assert.equal((await notes(ask("POST", m), { ...u, limit: { limit: async () => ({ success: false }) } })).status, 429);
  assert.equal((await notes(ask("GET"), { ...u, db: undefined })).status, 503);
});

test("only a plain OK from the model lets a note up", async () => {
  const says = (response: unknown) => ({ run: async () => ({ response }) });
  assert.equal(await isFine(says(" OK."), "x"), true);
  for (const r of ["HOLD", "Not OK", "", undefined]) assert.equal(await isFine(says(r), "x"), false);
  assert.equal(await isFine({ run: async () => { throw new Error("out of neurons"); } }, "x"), false);
  assert.equal(await isFine(undefined, "x"), false);
});

test("isKnown: only what the build lists, so no words can hide in a place and no office takes one", () => {
  const index = { buildings: { MS: { name: "Mathematical Sciences", say: "", floors: [] } }, notes: ["MS 211", "Good Earth @MS/F02"] };
  for (const ok of ["MS", "MS 211", "Good Earth @MS/F02"]) assert.ok(isKnown(ok, index), ok);
  for (const bad of ["MS 462", "MS 211 Sam", "Sam", "Good Earth", "Good Earth @", "Good Earth @1,2", "Good Earth @MS/F03", "constructor"]) assert.ok(!isKnown(bad, index), bad);
});

test("a script that reports every note takes down 20; the rest stay up, flagged for the owner", async () => {
  const u = uses();
  for (let i = 0; i < 24; i++) await post(u, "abcdefghijklmnopqrstuvwxyz"[i], `note ${i}`);
  for (let n = 1; n <= 24; n++) await notes(ask("PATCH", { n }), u, NOW);
  const [run] = await u.db.batch([u.db.prepare("SELECT state, COUNT(*) AS c FROM notes GROUP BY state ORDER BY c").bind()]) as { results: { state: string; c: number }[] }[];
  assert.deepEqual(run.results.map((x) => [x.state, x.c]), [["flagged", 4], ["reported", 20]]);
  assert.deepEqual(((await (await notes(ask("GET"), u, NOW)).json()) as Latest[]).map((x) => x.count), [4]);
});
