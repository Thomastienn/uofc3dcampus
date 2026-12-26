import assert from "node:assert/strict";
import { test } from "node:test";
import "../dev/nodeImports.ts";

const kept = new Map<string, string>();
Object.assign(globalThis, { localStorage: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) } });
let up = true;
const sent: [method: string, body: Record<string, string>][] = [];
globalThis.fetch = (async (_url: string, o: RequestInit) => {
  if (!o.method) return Response.json([{ place: "TFDL", what: "nap", n: 5, day: "2026-12-01" }]);
  sent.push([o.method, JSON.parse(o.body as string)]);
  return new Response(null, { status: up ? 200 : 502 });
}) as typeof fetch;
const { moments } = await import("./live.ts"), { keyOf } = await import("./find.ts");
const nap = () => moments.get().rows!.find((r) => r.place === "TFDL" && r.what === "nap")?.n;

test("a moment is added and taken back with the same id, and another gets its own", async () => {
  await moments.load();
  assert.equal(await moments.toggle("TFDL", "nap"), true);
  assert.deepEqual([nap(), moments.isMine("TFDL", "nap")], [6, true]);
  assert.match(kept.get("campusfinder.moments")!, /nap\|TFDL/);
  await moments.toggle("TFDL", "lost");
  await moments.toggle("TFDL", "nap");
  assert.deepEqual([nap(), moments.isMine("TFDL", "nap")], [5, false]);
  assert.deepEqual(sent.map(([m]) => m), ["POST", "POST", "DELETE"]);
  assert.equal(sent[0][1].id, sent[2][1].id);
  assert.notEqual(sent[0][1].id, sent[1][1].id);
});

test("one that did not arrive is undone", async () => {
  up = false;
  assert.equal(await moments.toggle("TFDL", "nap"), false);
  assert.deepEqual([nap(), moments.isMine("TFDL", "nap")], [5, false]);
  up = true;
});

test("the user's own position and private rooms take no moment", () => {
  const poi = { name: "Your location", sub: "GPS", x: 12.4, z: 3 };
  assert.equal(keyOf({ ...poi, kind: "here" }), null);
  assert.equal(keyOf({ ...poi, kind: "cafe", name: "Tim Hortons" }), "Tim Hortons @12,3");
  assert.equal(keyOf({ id: "TFDL", name: "Taylor Family Digital Library" }), "TFDL");
  assert.equal(keyOf({ b: "MS", bName: "Math Sciences", f: "MS/F04", level: "04", room: "462" }), null); // no source says it is a shared room
});
