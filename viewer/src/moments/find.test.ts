import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import "../dev/nodeImports.ts";

const read = (f: string) => JSON.parse(readFileSync(new URL(`../../../data/${f}`, import.meta.url), "utf8"));
globalThis.fetch = (async () => Response.json({ credits: [], rooms: { "MS 211": { type: "CLAS" }, "MS 462": { type: "DEPT" } } })) as typeof fetch;
const { find, keyOf } = await import("./find.ts"), { bind, ui } = await import("../ui/store.ts");
const { placeRef } = await import("../map/places/places.ts"), { pictured, shareIndex } = await import("../pages/share.ts"), { isKnown } = await import("./keep.ts");
type Room = import("../ui/store.ts").RoomRef;
type Poi = import("../ui/store.ts").PoiRef;

const room = (n: string): Room => ({ b: "MS", bName: "Mathematical Sciences", f: "MS/F02", level: "02", room: n });
const cafe: Poi = { kind: "cafe", name: "Good Earth", sub: "Café", x: -28.2, z: 40, floorId: "TFDL/F01" };
bind({ search: (q: string) => [room("211"), room("462"), cafe].filter((s) => ("kind" in s ? s.name : `MS ${s.room}`).startsWith(q.split(" ").slice(0, 2).join(" "))) } as never);
ui.set({ buildings: [{ id: "TFDL", name: "Taylor Family Digital Library" }] });

test("find: buildings, shared rooms and places; not an office, a near match or a place that is gone, and those take no turn", async () => {
  const at = "Good Earth @-28,40,TFDL/F01", all = ["Gone Café @1,2", "MS 462", "Good Earth @500,40,TFDL/F01", "TFDL", "MS 211", at];
  assert.deepEqual([...(await find(all, 9)).keys()], ["TFDL", "MS 211", at]);
  assert.deepEqual([...(await find(all, 2)).keys()], ["TFDL", "MS 211"]);
});

test("the user's own position takes no moment, nor does what the Worker has no name for", () => {
  for (const kind of ["here", "entrance", "lot", "sport", "bench", "count"] as const) assert.equal(keyOf({ ...cafe, kind }), null, kind);
});

test("the Worker knows every place of the app that takes one", () => {
  const campus = read("campus.json").buildings, places = read("places.json").places;
  const index = shareIndex(campus.map((b: { id: string; names: string[]; floors: object[] }) => ({ ...b, name: b.names[0], rooms: {} })), {}, places, [], pictured([], []), {});
  const keys: string[] = places.map((p: Parameters<typeof placeRef>[0]) => keyOf(placeRef(p))).filter(Boolean);
  assert.ok(keys.length > 100);
  assert.deepEqual(keys.filter((k) => !isKnown(k, index)), []);
});
