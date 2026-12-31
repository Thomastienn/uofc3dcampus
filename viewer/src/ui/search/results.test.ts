import assert from "node:assert/strict";
import { test } from "node:test";
import { aboveSubject, arrange, asksHours, asksKind, byBuilding, failed, isLong, nothingMatches, rowName, rowWords } from "./results.ts";

test("nothing matches only when the empty list is for the query typed", () => {
  assert.equal(nothingMatches("Good Earth", "Good Earth", 0), true);
  assert.equal(nothingMatches("Good Earth", "", 0), false); // list still for the old query
  assert.equal(nothingMatches("Good Earth", "Good Earth", 3), false);
});

test("above a subject's courses go only the places called by its code", () => {
  assert.equal(aboveSubject("art", [["Art Building"], ["Art Parkade"], ["Bench"]]), 2);
  assert.equal(aboveSubject("math", [["Mathematical Sciences", "Math Sciences"]]), 3);
  assert.equal(aboveSubject("cpsc", [["Cascade Hall"], ["Cascade Athletic Courts"]]), 0);
  assert.equal(aboveSubject("cpsc", []), 3);
});

test("what is asked for goes on top, what another list has as typed above a guess, but for a sure one", () => {
  const no = { asked: false, typed: false }, typed = { asked: false, typed: true }, asked = { asked: true, typed: true };
  const none = { courses: no, clubs: no, staff: no, degrees: no, events: no, dates: no };
  const meant = (fit: number, asked = false) => ({ asked: false, typed: false, meant: { fit, asked } });
  const alone = { alone: true, guess: 0 }, beside = { ...alone, alone: false };
  const cases: [string, Partial<typeof none>, typeof alone, Record<string, string[]>][] = [
    ["asked, in the lists' own order", { dates: asked, clubs: asked }, beside, { asked: ["clubs", "dates"], mid: ["courses"] }],
    ["beside places: courses among them, the rest under", { courses: typed, staff: typed }, beside, { mid: ["courses"], under: ["clubs", "staff", "degrees", "events", "dates"] }],
    ["as typed, no place has the words", { courses: typed, staff: typed }, { ...alone, guess: 0.7 }, { over: ["courses", "staff"], mid: [] }],
    ["a sure guess stays above all but courses", { courses: typed, staff: typed }, { ...alone, guess: 0.9 }, { over: ["courses"], under: ["clubs", "staff", "degrees", "events", "dates"] }],
    ["courses that fit much better than the guess", { courses: meant(0.8) }, { ...alone, guess: 0.6 }, { guess: ["courses"], mid: [] }],
    ["courses that fit about as well", { courses: meant(0.62) }, { ...alone, guess: 0.6 }, { guess: [], mid: ["courses"] }],
    ["courses asked about, though a guess fits better", { courses: { ...meant(0.75, true), typed: true } }, { ...alone, guess: 0.9 }, { over: [], guess: ["courses"] }],
    ["no guess at a place: both", { courses: meant(0.62), clubs: meant(0.7) }, alone, { guess: ["courses", "clubs"] }],
    ["the better of two lists", { courses: meant(0.62), clubs: meant(0.7) }, { ...alone, guess: 0.6 }, { guess: ["clubs"], mid: ["courses"] }],
    ["neither fits much better than the other", { courses: meant(0.72), clubs: meant(0.7) }, { ...alone, guess: 0.6 }, { guess: [], mid: ["courses"] }],
    ["a club asked for, not the courses", { courses: meant(0.9), clubs: meant(0.6, true) }, { ...alone, guess: 0.6 }, { guess: ["clubs"], mid: ["courses"] }],
  ];
  for (const [what, lists, fits, want] of cases) {
    const at = arrange({ ...none, ...lists }, fits), all = (["asked", "over", "guess", "mid", "under"] as const).flatMap(at);
    for (const [where, names] of Object.entries(want)) assert.deepEqual(at(where as "asked"), names, `${what}: ${where}`);
    assert.equal(new Set(all).size, 6, `${what}: every list once`);
  }
});

test("a search failed when nothing has its words and no guess is a sure one: only then are its words sent", () => {
  const no = { hits: [] }, two = (fit: number) => ({ hits: [1, 2], meant: { fit, asked: false } });
  const cases: [string, Parameters<typeof failed>, boolean][] = [
    ["nothing at all", [true, 0, 0, [no, no]], true],
    ["a place has them", [false, 0, 0, [no, no]], false],
    ["an event or a person has them", [true, 1, 0, [no, no]], false],
    ["guesses, none sure", [true, 4, 0.7, [two(0.7), two(0.6)]], true],
    ["a sure guess at a place", [true, 0, 0.8, [no, no]], false],
    ["a sure guess at a club", [true, 2, 0.6, [no, two(0.8)]], false],
    ["an event has them beside guesses", [true, 3, 0, [two(0.7), no]], false],
    ["one of the courses has them in its title", [true, 2, 0, [{ ...two(0.7), weak: false }, no]], false],
  ];
  for (const [what, args, want] of cases) assert.equal(failed(...args), want, what);
});

test("only words for a kind of place, with those around a question, ask for that kind", () => {
  for (const q of ["food", "where can i eat", "vending machines", "parking", "elevators", "c train"]) assert.equal(asksKind(q), true, q);
  for (const q of ["physics", "food politics", "library", "tim hortons"]) assert.equal(asksKind(q), false, q);
});

test("a question of when something is open is not one of what is close to it", () => {
  for (const q of ["library hours", "when does the gym close", "is the library open"]) assert.equal(asksHours(q), true, q);
  for (const q of ["library", "parking close to the oval", "closest washroom"]) assert.equal(asksHours(q), false, q);
});

test("in a list of one kind a row leaves its kind out, and a washroom goes by whose it is", () => {
  const poi = (kind: "cafe" | "stop", sub: string) => ({ kind, name: "x", sub, x: 0, z: 0, placeId: kind === "cafe" ? "p" : undefined });
  const cafes = [poi("cafe", "Café · TFDL floor 01 · 49 m"), poi("cafe", "Café · MH floor 02 · 86 m")], stops = [poi("stop", "Bus stop 1 · Routes 9"), poi("stop", "Bus stop 2 · Routes 20")];
  const wc = { b: "ICT", bName: "ICT", f: "ICT/F01", level: "01", room: "102W", note: "Women's washroom · 22 m" };
  const club = { ...poi("cafe", "Student club · SB floor 01, room 117 · Club room · 90 m"), kind: "club" as const, name: "UCalgary Astronomy Club (AC)", floorId: "SB/F01", room: "117" };
  assert.deepEqual(rowWords([club])(club), { label: "Astronomy Club", sub: "SB 117 · 90 m" });
  const words = rowWords([...cafes, ...stops, wc]);
  assert.deepEqual(words(cafes[0]), { label: undefined, sub: "TFDL floor 01 · 49 m" });
  assert.deepEqual(words(stops[0]), { label: undefined, sub: "Bus stop 1 · Routes 9" }); // its number is not its kind
  assert.deepEqual(words(wc), { label: "Women's washroom", sub: "ICT 102W · Floor 01 · 22 m" });
  assert.deepEqual(rowName(wc, true), { label: "Women's washroom", first: "Room 102W" });
  assert.deepEqual(rowName({ ...cafes[0], kind: "locker", name: "Lockers (Craigie Hall Block F, basement)" }), { label: "Craigie Hall Block F, basement" });
});

test("a long list goes by building, the nearest first, what is in none last; benches do not", () => {
  const spot = (b: string | undefined, m: number) => ({ kind: "study" as const, name: "Hallway", sub: `Study spot · Hallway · ${m} m`, x: 0, z: 0, within: b });
  const by = byBuilding([spot("MS", 90), spot(undefined, 5), spot("ST", 0), spot("MS", 40), spot("ST", 70)]);
  assert.deepEqual(by.map((g) => [g.b, g.spots.length, g.away]), [["ST", 2, 0], ["MS", 2, 40], ["", 1, 5]]);
  const many = (b: string | undefined, n: number) => Array.from({ length: n }, () => spot(b, 1));
  assert.deepEqual([many("MS", 100), many("MS", 99), many(undefined, 350)].map(isLong), [true, false, false]);
});
