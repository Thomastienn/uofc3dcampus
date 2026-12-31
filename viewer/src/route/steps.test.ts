import assert from "node:assert/strict";
import { test } from "node:test";
import type { NavNode } from "../../../schema/floorplan.ts";
import { doorsSay, guessedDoors, routeSteps, shortStep, sideOf, stepAt, type FloorAt } from "./steps.ts";

/** Two buildings a street apart, AB (B1, 01, 02) with its joined wing AC (its floors a level lower), and CD, 100 m east. */
const LEVELS: Record<string, string[]> = { AB: ["B1", "01", "02", "03"], AC: ["B2", "B1", "01"], AD: ["B1", "01"], CD: ["01", "02"], EF: ["1"] };
const floor = (id: string): FloorAt | null => {
  const [b, f] = id.split("/"), rank = LEVELS[b]?.indexOf(f);
  return LEVELS[b] ? { b, level: f, rank, y: 4 * (rank - (LEVELS[b][0].startsWith("B") ? 1 : 0)) } : null;
};
/** "AB/01 exit 10,0": a node there; a trailing word is its OSM entrance tag. */
const path = (...spots: string[]) => spots.map((s, i): NavNode => {
  const [floorId, kind, at, entrance] = s.split(" ");
  return { id: `n${i}`, floorId, kind: kind as NavNode["kind"], point: at.split(",").map(Number) as [number, number], ...(entrance && { osm: { entrance } }) };
});
const say = (p: NavNode[], more: { ends?: { i: number; name: string }[]; back?: boolean; side?: (n: NavNode) => string } = {}) =>
  routeSteps(p, { floor, side: () => "", ends: [{ i: p.length - 1, name: "CD 201" }], ...more });
const words = (...a: Parameters<typeof say>) => say(...a).map((s) => s.text);

test("a route on one floor is only its arrival", () => {
  assert.deepEqual(words(path("AB/01 space 0,0", "AB/01 door 0,3", "AB/01 corridor 0,5", "AB/01 corridor 40,5", "AB/01 door 40,7", "AB/01 space 40,9")), ["Arrive at CD 201"]);
});

const across = path("AB/02 space 0,0", "AB/02 corridor 5,0", "AB/02 stair 10,0", "AB/01 stair 10,0", "AB/01 corridor 15,0", "AB/01 exit 20,0 main", "outdoor outdoor 20,0", "outdoor outdoor 60,0",
  "outdoor outdoor 118,0", "CD/01 exit 120,0 yes", "CD/01 corridor 125,0", "CD/01 elevator 130,0", "CD/02 elevator 130,0", "CD/02 corridor 135,0", "CD/02 space 140,0");

test("two buildings with stairs and a walk outside: each door with its side, the metres outside, and the floors", () => {
  const steps = say(across, { side: (n) => (n.id === "n5" ? "east" : "west") });
  assert.deepEqual(steps.map((s) => s.text), ["Take the stairs down 1 floor to floor 01", "Leave AB by the main entrance on the east side", "Walk about 100 m outside",
    "Enter CD on the west side", "Take the elevator up 1 floor to floor 02", "Arrive at CD 201"]);
  assert.deepEqual(steps.map((s) => [s.kind, s.i, s.end]), [["stair", 2, 3], ["leave", 5, 5], ["walk", 7, 9], ["enter", 9, 9], ["elevator", 11, 12], ["arrive", 14, 14]]);
});

test("a door whose side is not known is said without one, and a few metres outside are not", () => {
  assert.deepEqual(words(path("AB/01 corridor 0,0", "AB/01 exit 20,0", "outdoor outdoor 24,0", "CD/01 exit 28,0", "CD/01 space 40,0")), ["Leave AB", "Enter CD", "Arrive at CD 201"]);
});

test("floors are counted over the missing floor 0, and two stairs a few metres apart are one climb", () => {
  assert.deepEqual(words(path("AB/B1 corridor 0,0", "AB/B1 stair 5,0", "AB/01 stair 5,0", "AB/01 corridor 9,0", "AB/01 stair 12,0", "AB/02 stair 12,0", "AB/03 stair 12,0", "AB/03 space 20,0")),
    ["Take the stairs up 3 floors to floor 03", "Arrive at CD 201"]);
  assert.deepEqual(words(path("AB/B1 stair 5,0", "AB/01 stair 5,0", "AB/01 stair 60,0", "AB/02 stair 60,0")).slice(0, 2), ["Take the stairs up 1 floor to floor 01", "Take the stairs up 1 floor to floor 02"]);
});

test("a joined building: through to it, its floor said when its number differs", () => {
  assert.deepEqual(words(path("AB/01 space 0,0", "AB/01 corridor 30,0", "AC/B1 corridor 34,0", "AC/B1 space 90,0")), ["Go through to AC, where this is floor B1", "Arrive at CD 201"]);
  assert.deepEqual(words(path("AB/01 space 0,0", "AB/01 corridor 30,0", "AD/01 corridor 34,0", "AD/01 space 90,0")), ["Go through to AD", "Arrive at CD 201"]);
});

test("a stair or elevator two buildings share is a climb to a floor of the next one, not a way through to it", () => {
  assert.deepEqual(words(path("AB/B1 elevator 0,0", "AB/01 elevator 0,0", "AC/01 elevator 0,0", "AC/01 space 9,0")), ["Take the elevator up 2 floors to floor 01 of AC", "Arrive at CD 201"]);
  assert.deepEqual(words(path("AB/01 space 0,0", "AB/01 corridor 30,0", "AD/01 corridor 34,0", "AD/01 stair 40,0", "AC/01 stair 40,0", "AC/01 space 90,0")),
    ["Go through to AD", "Take the stairs up 1 floor to floor 01 of AC", "Arrive at CD 201"]);
  const p = path("outdoor outdoor 0,0", "AB/01 exit 30,0", "AB/01 stair 40,0", "AC/B2 stair 40,0", "AC/B2 exit 60,0", "outdoor outdoor 90,0");
  assert.deepEqual(words(p), ["Walk about 30 m outside", "Enter AB", "Take the stairs down 1 floor to floor B2 of AC", "Leave AC", "Walk about 30 m outside", "Arrive at CD 201"]);
});

test("joined buildings only crossed are said with the next one, and not at all on the way back into the same building or past a door outside", () => {
  assert.deepEqual(words(path("AB/01 space 0,0", "AB/01 corridor 30,0", "AD/01 corridor 34,0", "AD/01 corridor 44,0", "CD/01 corridor 48,0", "CD/01 space 90,0")), ["Go through AD to CD", "Arrive at CD 201"]);
  const chain = say(path("AB/01 space 0,0", "AB/01 corridor 30,0", "AD/01 corridor 34,0", "AD/01 corridor 99,0", "EF/1 corridor 103,0", "CD/01 corridor 148,0", "CD/01 space 190,0"));
  assert.deepEqual(chain.map((s) => [s.text, s.i, s.end]), [["Go through AD and EF to CD", 2, 5], ["Arrive at CD 201", 6, 6]]);
  assert.deepEqual(words(path("AB/01 space 0,0", "AB/01 corridor 30,0", "AD/01 corridor 33,0", "AD/01 corridor 36,0", "AB/01 corridor 39,0", "AB/01 space 90,0")), ["Arrive at CD 201"]);
  assert.deepEqual(words(path("outdoor outdoor 0,0", "AB/01 exit 30,0", "outdoor outdoor 60,0")), ["Walk about 60 m outside", "Arrive at CD 201"]);
});

test("a building only crossed, from outside to outside, is one line with both its doors", () => {
  const p = path("outdoor outdoor 0,0", "AB/01 exit 40,0 main", "AB/01 corridor 60,0", "AB/01 exit 80,0", "outdoor outdoor 120,0"), side = (n: NavNode) => (n.id === "n1" ? "west" : "east");
  assert.deepEqual(words(p, { side }), ["Walk about 40 m outside", "Go through AB, in by the main entrance on the west side and out on the east side", "Walk about 40 m outside", "Arrive at CD 201"]);
  assert.equal(words(p)[1], "Go through AB, in by the main entrance");
  assert.equal(words(p, { side: (n) => (n.id === "n3" ? "east" : "") }).at(1), "Go through AB, in by the main entrance and out on the east side");
  assert.deepEqual(words(path("outdoor outdoor 0,0", "AB/01 exit 40,0", "AB/01 corridor 60,0", "AD/01 corridor 64,0", "AD/01 exit 80,0", "outdoor outdoor 120,0"), { side })[1], "Go through AB and AD, in on the west side and out on the east side");
});

test("several stops arrive one by one, a round trip back at the start", () => {
  const p = path("AB/01 space 0,0", "AB/01 corridor 20,0", "AB/01 space 40,0", "AB/01 exit 60,0", "outdoor outdoor 62,0", "outdoor outdoor 90,0", "CD/01 exit 92,0", "CD/01 space 99,0", "CD/01 exit 92,0", "outdoor outdoor 90,0", "outdoor outdoor 62,0", "AB/01 exit 60,0", "AB/01 space 0,0");
  assert.deepEqual(words(p, { ends: [{ i: 2, name: "AB 101" }, { i: 7, name: "CD 101" }, { i: 12, name: "AB 100" }], back: true }),
    ["Arrive at AB 101", "Leave AB", "Walk about 30 m outside", "Enter CD", "Arrive at CD 101", "Leave CD", "Walk about 30 m outside", "Enter AB", "Arrive back at the start"]);
});

test("where a walker is: the step they come to first, then the one they are on, and the next one", () => {
  const steps = say(across), cum = across.reduce<number[]>((c, n, i) => [...c, i ? c[i - 1] + Math.abs(n.point[0] - across[i - 1].point[0]) : 0], []);
  const at = (s: number) => { const { now, next } = stepAt(steps, cum, s); return [now, next].map((k) => steps[k]?.kind ?? "none").join(" then "); };
  assert.equal(at(0), "stair then stair");
  assert.equal(at(14), "leave then leave"); // past the stairs, on to the door
  assert.equal(at(80), "walk then enter");
  assert.equal(at(140), "arrive then none");
  // a tap on a step puts the walker there, and marks that step
  for (const s of steps) assert.equal(at(cum[s.i]).split(" ")[0], s.kind);
});

/** A 60 by 40 m building around (0, 0) with a wall through its middle: [ax, az, bx, bz, ...], north is -z. */
const box = [-30, -20, 30, -20, 30, -20, 30, 20, 30, 20, -30, 20, -30, 20, -30, -20, -30, 0, 30, 0];
test("a door's side is where none of the building is beyond it", () => {
  const at = (x: number, z: number) => sideOf([x, z], box);
  assert.deepEqual([at(0, -20), at(0, 20.5), at(30, 5), at(-29.5, 5)], ["north", "south", "east", "west"]);
  assert.equal(at(29, -20), "northeast");
  assert.equal(at(0, -10), ""); // walls all around: a courtyard
  // the north wall of a wing at the south end: not where someone outside looks for a north door
  assert.equal(sideOf([50, 12], [...box, 30, 12, 60, 12, 60, 12, 60, 20, 60, 20, 30, 20]), "");
  assert.equal(sideOf([0, 0], undefined), "");
});

test("what needs a card is said by where it is: a building's door, a room's, the way in from the next building, or a gate", () => {
  const [out, room, link, gate] = path("AB/01 exit 0,0", "CD/01 door 9,0", "EF/1 corridor 20,0", "outdoor outdoor 30,0");
  gate.osm = { barrier: "swing_gate", access: "private" };
  assert.equal(doorsSay([out, { ...out, id: "n9" }, room, link, gate]), "outside door of AB, room door in CD, way into EF and gate outside");
  assert.equal(doorsSay([]), "");
});

test("a guessed door is told of when the route goes in or out by it, or reaches a stop by it", () => {
  const p = path("AB/01 space 0,0", "AB/01 door 0,3", "AB/01 corridor 0,5", "AB/01 door 9,5", "AB/01 exit 20,5", "outdoor outdoor 30,5", "CD/01 exit 40,5", "CD/01 door 44,5", "CD/01 space 46,5");
  const guess = (at: number[], ends = [8]) => guessedDoors(p.map((n, k) => (at.includes(k) ? { ...n, guess: true as const } : n)), ends);
  assert.equal(guess([]), "");
  assert.deepEqual([1, 4, 6, 7].map((i) => guess([i])), ["room door in AB", "outside door of AB", "outside door of CD", "room door in CD"]); // the first door, out, in, and the last door
  assert.equal(guess([3]), ""); // a door on the way: the walker sees it
  assert.equal(guess([3], [4, 8]), "room door in AB"); // the last door before the first of two stops
  assert.equal(guess([1, 3, 6], [4, 8]), "room door in AB and outside door of CD"); // two of a kind in one building are said once
});

test("a stairs or elevator step in fewer words for a line of a card, any other as it is", () => {
  assert.equal(shortStep("Take the stairs down 1 floor to floor 01"), "Stairs down to floor 01");
  assert.equal(shortStep("Take the elevator up 3 floors to floor 04 of ST"), "Elevator up to floor 04 of ST");
  assert.equal(shortStep("Walk about 60 m outside"), "Walk about 60 m outside");
});
