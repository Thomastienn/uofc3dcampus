import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { byLetter, clubRows, current, findClubs, shortName, type ClubsFile } from "./list.ts";

const read = (f: string) => JSON.parse(readFileSync(new URL(`../../../data/${f}`, import.meta.url), "utf8"));
const file: ClubsFile = read("clubs.json"), clubs = file.clubs;

test("a club not seen for a year is gone, even when the list is no longer read", () => {
  const f = { ...file, clubs: [{ name: "Old", seen: "2025-09" }, { name: "New", seen: "2025-10" }] };
  assert.deepEqual(current(f, "2026-09-30").map((c) => c.name), ["Old", "New"].slice(1));
  assert.deepEqual(current(f, "2026-08-30").length, 2);
  assert.deepEqual(current(file, "2028-01-01"), []);
});

test("a club is found by a word of its name, and the general words find none", () => {
  const named = (q: string) => findClubs(clubs, q).hits.map((c) => c.name);
  assert.ok(named("chess").some((n) => /chess/i.test(n)));
  assert.ok(named("muslim students association").every((n) => /muslim/i.test(n)) && named("muslim").length);
  assert.deepEqual(findClubs(clubs, "student clubs"), { hits: [], asked: true });
  assert.deepEqual(findClubs(clubs, "society"), { hits: [], asked: false });
  assert.deepEqual(findClubs(clubs, "zzzz"), { hits: [], asked: false });
});

test("search lists a few, and leaves a club with a room to the places", () => {
  assert.ok(clubRows(clubs, "engineering").hits.length <= 4);
  assert.deepEqual(clubRows(clubs, "ch").hits, []);
  assert.deepEqual(clubRows(clubs, "gauntlet").hits, []);
});

test("every room a club is given is a club's place", () => {
  const places = new Set(read("places.json").places.filter((p: { kind: string }) => p.kind === "club").map((p: { name: string }) => p.name));
  const given = clubs.flatMap((c) => c.place ?? []);
  assert.ok(given.length > 5);
  for (const p of given) assert.ok(places.has(p), p);
});

test("a row says what tells the club from the others", () => {
  const short = { "University of Calgary Chess Club": "Chess Club", "UCalgary Sleep Club": "Sleep Club", "U of C Badminton Club": "Badminton Club", "UofC panhellenic Association": "Panhellenic Association",
    "Computer Science Undergraduate Society (CSUS)": "Computer Science Undergraduate Society", "Kula Ring (anthropology club)": "Kula Ring (anthropology club)", UCMAP: "UCMAP" };
  for (const [name, want] of Object.entries(short)) assert.equal(shortName(name), want);
  assert.ok(clubs.every((c) => shortName(c.name).length > 1));
});

test("the alphabet's list has every club once, a letter's rows in order", () => {
  const rows = clubs.map((c) => ({ short: shortName(c.name) })), all = byLetter(rows);
  assert.equal(all.flatMap(([, rs]) => rs).length, clubs.length);
  assert.deepEqual(byLetter(["beta", "École", "Alpha", "3D Print", "Edge"].map((short) => ({ short }))).map(([l, rs]) => [l, ...rs.map((r) => r.short)]),
    [["#", "3D Print"], ["A", "Alpha"], ["B", "beta"], ["E", "École", "Edge"]]);
});
