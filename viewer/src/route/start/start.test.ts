import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import type { CampusScene } from "../../campus/scene";
import { campusSearch } from "../../search.ts";
import { noteTrip, readRecent, RECENT_KEY } from "../../ui/search/recent/recent.ts";
import { spotName, ui, type Hit, type PoiRef, type RoomRef, type UIState } from "../../ui/store.ts";
import { startRows } from "./suggest.ts";

const kept = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) } });
beforeEach(() => kept.clear());

const building = (id: string, name: string, x: number) => ({ id, name, entry: { center: [x, 0] }, floors: [{ id: `${id}/F01`, level: "01", rooms: [["162", x, 0, "n"]] }] });
const buildings = [building("ES", "Earth Sciences", 0), building("MH", "MacEwan Hall", 100), building("GS", "General Services", 60), building("ICT", "Information Technology", 150), building("KNB", "Kinesiology", 250), building("FAR", "Far Hall", 5000)];
const campus = { buildings: () => buildings, current: null, floor: () => undefined,
  resolve: (r: RoomRef) => { const b = buildings.find((x) => x.id === r.b)!; return [b, b.floors[0], b.floors[0].rooms[0]]; } } as unknown as CampusScene;
ui.set({ buildings: buildings.map(({ id, name }) => ({ id, name })) as unknown as UIState["buildings"] }); // a door is saved as its building
const s = campusSearch(campus, () => ({ x: 0, z: 0 }));
const poi = (kind: PoiRef["kind"], name: string, sub: string, x: number): PoiRef => ({ kind, name, sub, x, z: 0 });
const cafe = poi("cafe", "Good Earth", "Café", 40), other = poi("cafe", "Good Earth", "Café", 900);
s.add([cafe, other, poi("station", "University station", "Train station", 500), poi("station", "Brentwood station", "Train station", 800),
  poi("stop", "Old stop", "Bus stop 1", 5), poi("stop", "Bus Terminal", "Bus stop 5408 · Routes 9, 20", 300)]);
const room = (b: string): RoomRef => ({ b, bName: b, f: `${b}/F01`, level: "01", room: "162" });
const door = (id: string, name: string): PoiRef => ({ kind: "entrance", name, sub: "Way in", x: 1, z: 2, floorId: `${id}/F01` });
const starts = startRows(campus, s, readRecent, async (b) => (b.id === "GS" ? [] : [door(b.id, b.name)]));
const names = (hs: Hit[]) => hs.map((h) => ("id" in h ? h.id : spotName(h)));

test("with nothing used yet: the nearest station, the nearest stop with routes, then the nearest buildings that can be walked out of", async () => {
  const rows = await starts(room("ES"));
  assert.deepEqual(names(rows), ["University station", "Bus Terminal", "MH", "ICT"], "not the room's own building, nor one with no way in");
  assert.deepEqual(rows.map((h) => "sub" in h && h.sub), ["Train station · 500 m", "Bus stop 5408 · Routes 9, 20 · 300 m", "MH · 100 m", "ICT · 150 m"]);
});

test("places used lately come first, where the last route led before where it started, at most three", async () => {
  noteTrip({ from: room("KNB"), stops: [room("ICT")] });
  assert.deepEqual(names(await starts(room("ES"))), ["ICT 162", "KNB 162", "University station", "Bus Terminal"]);
  noteTrip({ from: cafe, stops: [room("MH"), door("ICT", "Information Technology")] });
  assert.deepEqual(names(await starts(room("ES"))), ["ICT", "MH 162", "Good Earth", "University station", "Bus Terminal"]);
});

test("a place used lately says how far it is from the destination, not from where the map looks", async () => {
  noteTrip({ from: cafe, stops: [door("ICT", "Information Technology")] });
  const rows = await starts(room("KNB"));
  assert.deepEqual(rows.slice(0, 2).map((h) => "sub" in h && h.sub), ["ICT · 100 m", "Café · 210 m"]);
});

test("the place gone to is not offered, a building by name or by its door either", async () => {
  noteTrip({ from: door("MH", "MacEwan Hall"), stops: [room("ES")] });
  assert.deepEqual(names(await starts({ id: "MH", name: "MacEwan Hall" })).filter((n) => n === "MH"), []);
  assert.deepEqual(names(await starts(room("ES"))).filter((n) => n === "ES 162"), []);
});

test("of two places with one name the one used comes back; one no longer in the data does not", async () => {
  noteTrip({ from: other, stops: [poi("cafe", "Closed Café", "Café", 10)] });
  const rows = await starts(room("ES"));
  assert.equal(names(rows)[0], "Good Earth");
  assert.equal((rows[0] as PoiRef).x, 900);
});

test("a destination far from every station and building gets no made-up start", async () => {
  assert.deepEqual(await starts({ id: "FAR", name: "Far Hall" }), []);
});

test("the user's own position is never offered, and bad storage reads as none", async () => {
  noteTrip({ from: poi("here", "Your location", "GPS", 1), stops: [cafe] });
  assert.deepEqual(names(await starts(room("ES"))), ["Good Earth", "University station", "Bus Terminal", "MH"]);
  for (const bad of ["{", "null", '{"a":1}', '[1,null,{"name":2}]']) {
    kept.set(RECENT_KEY, bad);
    assert.deepEqual(readRecent(), []);
  }
});
