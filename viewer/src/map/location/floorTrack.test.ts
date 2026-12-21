import assert from "node:assert/strict";
import { test } from "node:test";
import type { NavEdge, NavGraph, NavNode } from "../../../../schema/floorplan";
import { floorText, floorTracker, inRing, levelOf, outgrown, ringDist, trackBuilding, type Fix, type TrackState } from "./floorTrack.ts";

// A 60 m square building: entrances on F02 (west, at grade on a slope) and F01 (east), one elevator in the middle
// serving every floor, one stair in the south-west corner.
const FLOORS = [["FB1", -1, -4], ["F01", 1, 0], ["F02", 2, 4], ["F03", 3, 8], ["F04", 4, 12]] as const;
const id = (f: string) => `T/${f}`;
function graph(): NavGraph {
  const nodes: NavNode[] = [
    { id: "T/F02/w", floorId: id("F02"), point: [0, 30], kind: "exit" },
    { id: "T/F01/e", floorId: id("F01"), point: [60, 30], kind: "exit" },
  ];
  const edges: NavEdge[] = [];
  FLOORS.forEach(([f], i) => {
    nodes.push({ id: `T/${f}/lift`, floorId: id(f), point: [30, 30], kind: "elevator" }, { id: `T/${f}/st`, floorId: id(f), point: [10, 10], kind: "stair" });
    if (i === 0) return;
    const [g] = FLOORS[i - 1];
    edges.push({ from: `T/${g}/lift`, to: `T/${f}/lift`, kind: "elevator", meters: 0, accessible: true, rise: 4 },
      { from: `T/${g}/st`, to: `T/${f}/st`, kind: "stair", meters: 1, accessible: false, rise: 4 });
  });
  return { nodes, edges };
}
const ring: [number, number][] = [[0, 0], [60, 0], [60, 60], [0, 60]];
const building = trackBuilding("T", ring, FLOORS.map(([f, order, y]) => ({ id: id(f), order, y })), graph());

let now = 0;
const fix = (x: number, z: number, accuracy: number, floorLevel: number | null = null): Fix => ({ x, z, accuracy, timestamp: (now += 1000), floorLevel });
const indoor = (s: TrackState) => (assert.equal(s.kind, "indoor"), s as Extract<TrackState, { kind: "indoor" }>);

/** A tracker that watched the user walk up to the west door outdoors and in. */
function enteredWest() {
  const t = floorTracker(() => [building]);
  t.fix(fix(-20, 30, 6));
  t.fix(fix(-4, 30, 5));
  t.fix(fix(25, 30, 40)); // indoors the fix gets poor
  return t;
}

test("ring helpers: inside test and distance to the edge", () => {
  assert.ok(inRing(ring, 30, 30));
  assert.ok(!inRing(ring, -1, 30));
  assert.equal(ringDist(ring, 30, 5), 5);
  assert.equal(ringDist(ring, -3, 30), 3);
});

test("entering by a non-ground entrance takes that entrance's floor, not F01", () => {
  const s = indoor(enteredWest().state);
  assert.deepEqual(s, { kind: "indoor", building: "T", floor: id("F02"), confidence: "sure", candidates: [id("F02")] });
});

test("entering by the east door takes F01", () => {
  const t = floorTracker(() => [building]);
  t.fix(fix(75, 30, 5));
  assert.equal(t.state.kind, "outdoor");
  assert.equal(indoor(t.fix(fix(40, 30, 35))).floor, id("F01"));
});

test("a poor fix right after a good one by the wall counts as going in, even before a fix lands inside", () => {
  const t = floorTracker(() => [building]);
  t.fix(fix(-5, 30, 5));
  assert.equal(indoor(t.fix(fix(-30, 30, 50))).floor, id("F02"));
});

test("a good fix only just inside the wall stays outdoor (it may be an outdoor fix off by its error)", () => {
  const t = floorTracker(() => [building]);
  t.fix(fix(-10, 30, 5));
  assert.equal(t.fix(fix(3, 30, 8)).kind, "outdoor");
});

test("I'm here with no floor: outdoors at once even when tracked inside, and the anchor for the next walk in", () => {
  const t = enteredWest();
  assert.equal(t.stand(fix(75, 30, 2)).kind, "outdoor");
  assert.equal(indoor(t.fix(fix(40, 30, 35))).floor, id("F01")); // the east door, by the pin
});

test("I'm here with no floor inside a building: that building, floor unknown, no door guessed from older fixes", () => {
  const t = floorTracker(() => [building]);
  t.fix(fix(-4, 30, 5));
  const s = indoor(t.stand(fix(20, 30, 2)));
  assert.deepEqual([s.building, s.floor, t.entry], ["T", null, null]);
});

test("a pin outlasts poor fixes and good ones near it; a good fix well away or enough steps end it", () => {
  const pin = { x: 0, z: 0, accuracy: 2 };
  assert.ok(!outgrown(pin, fix(40, 0, 30)));
  assert.ok(!outgrown(pin, fix(60, 0, 20))); // poor: not on its own
  assert.ok(!outgrown(pin, fix(11, 0, 5)));
  assert.ok(outgrown(pin, fix(13, 0, 5)));
  assert.ok(outgrown({ ...pin, accuracy: 31 }, fix(0, 0, 30)));
});

test("starting inside with no outdoor fix: the building, floor unknown", () => {
  const t = floorTracker(() => [building]);
  const s = indoor(t.fix(fix(30, 30, 40)));
  assert.equal(s.floor, null);
  assert.equal(floorText(s, (f) => f), "T · Floor unknown");
});

test("elevator up 2 floors at the elevator moves F02 to F04", () => {
  const t = enteredWest();
  t.fix(fix(35, 25, 30));
  assert.deepEqual(indoor(t.ride(8.3)).candidates, [id("F04")]);
  assert.equal(indoor(t.state).confidence, "sure");
});

test("elevator down 1 floor from F01 reaches the basement", () => {
  const t = floorTracker(() => [building]);
  t.fix(fix(75, 30, 5));
  t.fix(fix(40, 30, 35));
  assert.equal(indoor(t.ride(-3.6)).floor, id("FB1"));
});

test("a ride far from any elevator is ignored", () => {
  const t = enteredWest();
  t.fix(fix(58, 58, 30)); // 39.6 m from the elevator
  assert.equal(indoor(t.ride(8)).floor, id("F02"));
});

test("a ride and stairs go by where the user is reckoned to be, when told, not by a fix far from it or missing", () => {
  const t = floorTracker(() => [building]);
  t.place("T", id("F01"));
  assert.equal(indoor(t.ride(8)).floor, id("F01")); // no fix, no spot: which elevator is not known
  assert.equal(indoor(t.ride(8, { x: 32, z: 30 })).floor, id("F03"));
  t.fix(fix(58, 58, 30));
  assert.equal(indoor(t.stairs({ x: 12, z: 10 })).confidence, "guess");
});

test("a fix too poor to name a building does not put the user in one", () => {
  const t = floorTracker(() => [building]);
  assert.equal(t.fix(fix(30, 30, 500)).kind, "unknown");
  t.fix(fix(-40, 30, 5)); // by no wall
  assert.equal(t.fix(fix(30, 30, 60)).kind, "outdoor");
  assert.equal(t.fix(fix(30, 30, 50)).kind, "indoor");
});

test("a fix that gets very poor right after a good one by the wall still counts as going in", () => {
  const t = floorTracker(() => [building]);
  t.fix(fix(-5, 30, 5));
  assert.equal(indoor(t.fix(fix(30, 30, 65))).floor, id("F02"));
});

test("a ride past the top floor stops at the top, as a guess", () => {
  const t = enteredWest();
  t.fix(fix(30, 30, 30));
  const s = indoor(t.ride(12));
  assert.deepEqual([s.floor, s.confidence], [id("F04"), "guess"]);
  assert.equal(floorText(s, (f) => f.slice(3)), "T · Floor 4?");
});

test("stairs near a stair: the floor above and below become candidates; away from stairs nothing changes", () => {
  const t = enteredWest();
  t.fix(fix(50, 50, 30)); // 56 m from the stair
  assert.equal(indoor(t.stairs()).confidence, "sure");
  t.fix(fix(20, 15, 30));
  const s = indoor(t.stairs());
  assert.deepEqual(s, { kind: "indoor", building: "T", floor: id("F02"), confidence: "guess", candidates: [id("F01"), id("F02"), id("F03")] });
  assert.equal(floorText(s, (f) => f.slice(3)), "T · Floor 2?");
});

test("an elevator ride narrows stair candidates: floors with no floor at the ride's height drop out", () => {
  const t = enteredWest();
  t.fix(fix(12, 12, 30));
  t.stairs(); // F01 F02 F03
  t.fix(fix(30, 30, 30));
  let s = indoor(t.ride(4)); // F02 F03 F04
  assert.deepEqual(s.candidates, [id("F02"), id("F03"), id("F04")]);
  s = indoor(t.ride(-8)); // F04 - 8 = F02, F03 - 8 = F01, F02 - 8 = FB1
  assert.equal(s.candidates.length, 3);
  s = indoor(t.ride(16)); // only FB1 + 16 = F04 exists
  assert.deepEqual([s.floor, s.confidence], [id("F04"), "sure"]);
});

test("two candidates read as 'Floor 2 or 3'", () => {
  const s: TrackState = { kind: "indoor", building: "ENG", floor: "ENG/F02", confidence: "guess", candidates: ["ENG/F02", "ENG/F03"] };
  assert.equal(floorText(s, (f) => f.slice(5)), "ENG · Floor 2 or 3");
  assert.equal(floorText({ kind: "outdoor" }, (f) => f), "");
});

test("iOS floorLevel overrides: 0 is the y = 0 floor, -1 the one below", () => {
  const t = enteredWest();
  assert.equal(indoor(t.fix(fix(30, 30, 30, 0))).floor, id("F01"));
  assert.equal(indoor(t.fix(fix(30, 30, 30, -1))).floor, id("FB1"));
  assert.equal(indoor(t.fix(fix(30, 30, 30, 9))).floor, id("FB1"), "no such floor: ignored");
});

test("?dev: a faked fix with levelOf lands on that floor, with no entrance walked through", () => {
  for (const f of ["FB1", "F01", "F03"]) {
    const t = floorTracker(() => [building]);
    const s = t.fix(fix(30, 30, 5, levelOf(building.floors, id(f))));
    assert.deepEqual(s.kind === "indoor" && [s.floor, s.confidence], [id(f), "sure"]);
  }
  assert.equal(levelOf(building.floors, "nope"), null);
});

test("back outdoors only after good fixes outside for a few seconds", () => {
  const t = enteredWest();
  t.fix(fix(-30, 30, 60)); // poor and outside: still in
  assert.equal(t.state.kind, "indoor");
  t.fix(fix(-30, 30, 6));
  t.fix(fix(-32, 30, 6)); // 1 s
  assert.equal(t.state.kind, "indoor");
  t.fix(fix(-34, 30, 6));
  t.fix(fix(-36, 30, 6)); // 3 s
  assert.equal(t.state.kind, "outdoor");
  t.fix(fix(75, 30, 5)); // round to the east door and back in
  assert.equal(indoor(t.fix(fix(40, 30, 35))).floor, id("F01"));
});

test("no motion events (permission denied): the entry floor holds", () => {
  const t = enteredWest();
  for (let i = 0; i < 20; i++) t.fix(fix(20 + i, 30, 30 + i));
  assert.equal(indoor(t.state).floor, id("F02"));
});

test("unchanged state keeps the same object, so the page redraws only on change", () => {
  const t = enteredWest();
  const s = t.state;
  assert.equal(t.fix(fix(26, 30, 40)), s);
});

test("a building with no graph yet: entry floor unknown", () => {
  const bare = trackBuilding("B", ring, []);
  const t = floorTracker(() => [bare]);
  t.fix(fix(-10, 30, 5));
  assert.equal(indoor(t.fix(fix(30, 30, 40))).floor, null);
});

test("walking in by a known door names that door and the outdoor fix before it, for dead reckoning; a link does not", () => {
  const t = enteredWest();
  assert.deepEqual([t.entry?.building, t.entry?.node, t.entry?.fix.x], ["T", "T/F02/w", -4]);
  const before = t.entry;
  t.fix(fix(30, 30, 40));
  assert.equal(t.entry, before); // the same walk in: the same object
  const none = floorTracker(() => [building]);
  none.fix(fix(30, 30, 40)); // first fix already inside: no door
  assert.equal(none.entry, null);
});

test("place() puts the user on a floor for sure, and only on a floor that building has", () => {
  const t = floorTracker(() => [building]);
  assert.deepEqual(t.place("T", id("F03")), { kind: "indoor", building: "T", floor: id("F03"), confidence: "sure", candidates: [id("F03")] });
  assert.equal(t.place("T", "T/F99"), t.state);
  assert.equal(t.place("NOPE", id("F01")).kind, "indoor");
  t.ride(-4); // the elevator is 0 m from no fix at all: rides need a fix to be near a shaft
  assert.equal(indoor(t.state).floor, id("F03"));
});
