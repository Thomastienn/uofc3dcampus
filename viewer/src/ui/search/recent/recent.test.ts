import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import type { Hit, PoiRef, RoomRef } from "../../store.ts";
import { clearRecent, findRecent, note, noteLooked, notePlace, noteTrip, readRecent, recentId, RECENT_KEY, type CardSeen } from "./recent.ts";

const kept = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) } });
beforeEach(() => kept.clear());

const room = (n: string): RoomRef => ({ b: "MS", bName: "Mathematical Sciences", f: "MS/F02", level: "02", room: n });
const here: PoiRef = { kind: "here", name: "Your location", sub: "GPS", x: 5, z: 6 };
const course = (n: string): CardSeen => ({ card: { card: "course", id: `CPSC ${n}` }, name: `CPSC ${n}` });
const says = () => readRecent().map((r) => ("route" in r ? `${r.route.from || "me"}>${r.route.to.join(">")}${r.route.loop ? " loop" : ""}` : "find" in r ? `?${r.find}` : r.name));

test("browsing leaves only the last thing looked at, over everything chosen", () => {
  notePlace(room("1")), note({ find: "coffee" }), note(course("217"));
  for (const n of ["2", "3", "4"]) notePlace(room(n), noteLooked);
  noteLooked(course("331"));
  assert.deepEqual(says(), ["CPSC 331", "CPSC 217", "?coffee", "MS 1"]);
});

test("something chosen stays chosen when it is looked at, and what was looked at stays once it is chosen", () => {
  notePlace(room("1")), notePlace(room("2")), notePlace(room("1"), noteLooked), notePlace(room("3"), noteLooked);
  assert.deepEqual(says(), ["MS 3", "MS 2", "MS 1"]);
  notePlace(room("3")), notePlace(room("4"), noteLooked);
  assert.deepEqual(says(), ["MS 4", "MS 3", "MS 2", "MS 1"]);
  note(readRecent()[0]), notePlace(room("5"), noteLooked); // its Recent row tapped
  assert.deepEqual(says(), ["MS 5", "MS 4", "MS 3", "MS 2", "MS 1"]);
});

test("a route is one row, without the place just picked to set out for, and doing it again moves it up", () => {
  notePlace(room("9")), notePlace(room("2"));
  noteTrip({ from: room("1"), stops: [room("2")] });
  assert.deepEqual(says(), ["MS 1>MS 2", "MS 9"]);
  notePlace(room("3")), noteTrip({ from: room("1"), stops: [room("2")] });
  assert.deepEqual(says(), ["MS 1>MS 2", "MS 3", "MS 9"]);
});

test("a route changed on screen takes the row of the one it was; another route keeps both", () => {
  const a = { from: room("1"), stops: [room("2")] }, b = { from: room("1"), stops: [room("5"), room("2")], loop: true };
  noteTrip(a), noteTrip(b, a);
  assert.deepEqual(says(), ["MS 1>MS 5>MS 2 loop"]);
  noteTrip(a);
  assert.deepEqual(says(), ["MS 1>MS 2", "MS 1>MS 5>MS 2 loop"]);
});

test("the user's own position is never saved: a route from it asks for it again, one to it is left out", () => {
  notePlace(here), noteTrip({ from: here, stops: [room("2")] }), noteTrip({ from: room("2"), stops: [here] });
  assert.deepEqual(says(), ["me>MS 2"]);
  assert.doesNotMatch(kept.get(RECENT_KEY)!, /Your location|@5,6/);
});

test("an event that is over goes, places saved before there were routes stay, broken rows are dropped, and Clear empties it", () => {
  const now = Date.now(), event = (id: string, ends: number) => ({ card: { card: "event", id, at: now - 9 * 864e5 }, name: id, ends });
  kept.set(RECENT_KEY, JSON.stringify([event("Old", now - 1), event("Now", now + 6e4), { name: "MS 1", key: "MS/F02/1" }, { route: { from: "MS 1", to: [] } }, { route: { from: 1, to: ["x"] } }, { card: {}, name: "x" }, null]));
  assert.deepEqual(says(), ["Now", "MS 1"]);
  clearRecent();
  assert.deepEqual(readRecent(), []);
});

test("at most 20 are kept, the oldest go first", () => {
  for (let i = 0; i < 25; i++) notePlace(room(`${i}`));
  assert.equal(readRecent().length, 20);
  assert.equal(says()[0], "MS 24");
});

test("a bench past the 50 rows a search lists is found again", () => {
  const benches = Array.from({ length: 80 }, (_, x): PoiRef => ({ kind: "bench", name: "Bench", sub: "", x, z: 0 }));
  notePlace(benches[70]);
  const [r] = readRecent();
  assert.ok("key" in r);
  assert.equal((findRecent(r, (_, __, best): Hit[] => (best ? benches : benches.slice(0, 50))) as PoiRef).x, 70);
  assert.equal(recentId(r), r.key);
});
