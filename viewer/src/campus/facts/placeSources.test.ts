import assert from "node:assert/strict";
import { test } from "node:test";
import type { PoiRef, RoomRef } from "../../ui/store.ts";
import type { Facts } from "./facts.ts";
import { OSM, placeSources, type Known } from "./placeSources.ts";

const credit = (what: string, read?: string) => ({ what, source: `${what} list`, url: "https://example.org", read });
const known = (o: Partial<Known> = {}): Known => ({
  credits: ["All-gender washrooms", "Men's and women's washrooms, OpenStreetMap", "Room types and capacities", "Classroom facts", "Microwaves"].map((w) => credit(w)).concat(credit("Food", "2026-12-11")),
  facts: null, dining: null, bookable: null, open: { state: "unknown" }, ...o,
});
const poi = (o: Partial<PoiRef>): PoiRef => ({ kind: "food", name: "A&W", sub: "Food", x: 0, z: 0, ...o });
const room = (o: Partial<RoomRef> = {}): RoomRef => ({ b: "MSC", bName: "MacEwan", f: "MSC/F01", level: "01", room: "188W", ...o });
const rows = (...a: Parameters<typeof placeSources>) => placeSources(...a).map((s) => [s.what, s.kind]);

test("a place names its source and what that source leaves out", () => {
  const [s] = placeSources(poi({ credit: "Food", placeId: "a", floorId: "MSC/F02" }), known());
  assert.match(s.date, /^read .*2026/);
  assert.deepEqual(rows(poi({ credit: "Food", placeId: "a", floorId: "MSC/F02" }), known()), [["Food", "fact"]]);
  assert.deepEqual(rows(poi({ credit: "Food", placeId: "a", within: "EDC" }), known()), [["Food", "fact"], ["Floor, exact spot", "unknown"]]);
});

test("a student's word on Reddit is never a fact", () => {
  const tip = { text: "", source: "Food", heard: "2025-02" };
  assert.deepEqual(rows(poi({ credit: "Food", placeId: "a", floorId: "MSC/F02", tip }), known()), [["Food", "heard"]]);
  assert.deepEqual(rows(poi({ credit: "Food", placeId: "a", floorId: "MSC/F02", tip: { text: "", source: "Food" } }), known()), [["Food", "fact"]]);
});

test("a water point's unconfirmed floor is a guess", () =>
  assert.deepEqual(rows(poi({ kind: "water", credit: "Food", floorId: "MSC/F01", sub: "Drinking water · MSC floor 01 (floor not confirmed)" }), known()), [["Food", "fact"], ["Floor", "guess"]]));

test("no source recorded: no row, and a map stop credits OpenStreetMap", () => {
  assert.deepEqual(rows(poi({ kind: "art" }), known()), []);
  for (const p of [poi({ kind: "stop" }), poi({ kind: "art", credit: OSM.what })]) assert.match(placeSources(p, known())[0].source, /OpenStreetMap/);
});

test("a washroom: named by a source, placed by the nearest point, or named by none", () => {
  const plan = ["Room number and position", "fact"];
  assert.deepEqual(rows(room({ note: "All-gender washroom", credit: "All-gender washrooms" }), known()), [plan, ["All-gender washrooms", "fact"]]);
  const osm = "Men's and women's washrooms, OpenStreetMap";
  assert.deepEqual(rows(room({ note: "Men's washroom", credit: osm }), known()), [plan, [osm, "guess"]]);
  assert.deepEqual(rows(room({ note: "Pin 2 · Washroom · gender not listed" }), known()), [plan, ["Who the washroom is for", "unknown"]]);
});

test("a room's type and capacity go to the source each was taken from", () => {
  const of = (f: Known["room"]) => rows(room(), known({ room: f })).slice(1).map((r) => r[0]);
  assert.deepEqual(of({ type: "CLAS", cap: 30 }), ["Room type, capacity"]);
  assert.deepEqual(of({ type: "OTHR" }), []);
  assert.deepEqual(of({ type: "CLAS", cap: 30, classroom: { roomType: "Classroom", capacity: 31 } }), ["Capacity", "Room type, details"]);
  assert.deepEqual(of({ classroom: { capacity: 31 } }), ["Capacity, details"]);
});

test("the hours row follows whose hours the card shows", () => {
  const facts: Facts = { formatVersion: 1, fetched: "2026-12-10", hoursUpdated: "Updated April 2026", hoursFetched: "2026-12-11", buildings: {}, credits: [credit("Building hours")] };
  const dining = { source: "https://example.org/dining", fetched: "2026-12-11", note: "", outlets: [] };
  const at = (open: Known["open"]) => placeSources(poi({}), known({ facts, dining, open })).map((s) => s.source);
  assert.deepEqual(at({ state: "open", building: true }), ["Building hours list"]);
  assert.deepEqual(at({ state: "open" }), ["University of Calgary Dining"]);
  assert.deepEqual(at({ state: "unknown" }), []);
  const [live] = placeSources(poi({}), known({ facts, dining, open: { state: "open", live: { name: "Business Library", at: Date.UTC(2026, 11, 15, 7, 30) } } }));
  assert.deepEqual([live.what, live.kind, live.source], ["Library hours", "fact", "UCalgary Libraries: hours"]);
  assert.match(live.date, /^read (today|2026-12-15) 01:30$/);
  assert.match(live.note!, /Business Library.*matched/);
});

test("a bookable room: live times, and a guess when its spaces were placed by hand", () => {
  const bookable = (guess?: string) => ({ source: "https://example.org/rooms", groups: {}, items: [{ eid: 1, name: "211A", gid: 1, lid: 1, guess }], rooms: [{ b: "MSC", f: "MSC/F01", label: "188W", ring: [], items: [1] }] });
  assert.deepEqual(rows(room(), known({ bookable: bookable() })).slice(1), [["Free times", "fact"]]);
  assert.deepEqual(rows(room(), known({ bookable: bookable("no room number") })).slice(1), [["Free times", "fact"], ["Which bookable spaces are in this room", "guess"]]);
});

test("a place that is a bookable room cites that group's own page, for its locked-room number too", () => {
  const page = "https://example.org/eeel";
  const bookable = {
    source: "https://example.org/rooms", items: [{ eid: 1, name: "214", gid: 1, lid: 1 }], rooms: [{ b: "EEEL", f: "EEEL/F02", label: "214", ring: [], items: [1] }],
    groups: { 1: { name: "Workrooms", lid: 1, listed: false, oneTap: true, emailDomains: [], terms: null, page, locked: { phone: "(403) 220-7555", read: "2026-12-19" } } },
  };
  const got = placeSources(poi({ kind: "study", floorId: "EEEL/F02", room: "214" }), known({ bookable }));
  assert.deepEqual(got.map((s) => [s.what, s.url]), [["Free times", page], ["Number for a locked room", page]]);
  assert.deepEqual(rows(poi({ kind: "study", floorId: "EEEL/F02" }), known({ bookable })), []);
});
