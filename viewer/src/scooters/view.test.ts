import assert from "node:assert/strict";
import { test } from "node:test";
import { STALE_S } from "./feeds.ts";
import type { FeedState, Vehicle } from "./read.ts";
import { ageOf, feedLine, note, showing, spotNow, spots, usable, type Answer } from "./view.ts";

const S = 1797319200; // s since 1970, the Worker's clock
const GOT = 5_000_000; // ms, this page's clock: wrong on purpose
const feed = (op: "lime" | "bird", o: Partial<FeedState> = {}): FeedState => ({ op, name: op === "lime" ? "Lime" : "Bird", site: "", state: "ok", updated: S, count: 0, ...o });
const at = (op: "lime" | "bird", lat: number): Vehicle => ({ op, kind: "scooter", lat, lon: -114.13, range: 9000, reported: S });
const answer = (feeds: FeedState[], vehicles: Vehicle[] = []): Answer => ({ radius: 1000, feeds, vehicles, now: (S + 30) * 1000, got: GOT });
const later = (s: number) => GOT + s * 1000;

const A = at("lime", 51.0776), B = at("bird", 51.079);

test("ages come from the Worker's clock, not this device's", () => {
  assert.equal(ageOf(answer([]), S, later(90)), 120);
});

test("a fresh feed with none listed is said as none listed", () => {
  const a = answer([feed("lime"), feed("bird", { updated: null })]);
  assert.equal(note(a, true, GOT), "No shared scooters or e-bikes listed near campus right now. Lime: none listed right now · updated under a minute ago. Bird: none listed right now.");
});

test("what is not known is never said as none listed", () => {
  assert.match(note(null, false)!, /^Reading/);
  assert.match(note(null, true)!, /did not answer, so we do not know/);
  const down = note(answer([feed("lime", { state: "down", updated: null }), feed("bird")]), true, GOT)!;
  assert.match(down, /^No shared scooters or e-bikes shown .*Lime: its feed did not answer\./);
  const stale = note(answer([feed("lime", { count: 1 })], [A]), true, later(STALE_S))!;
  assert.match(stale, /^No shared scooters or e-bikes shown .*out of date/);
});

test("with vehicles on the map, the note names only a feed that is left out", () => {
  assert.equal(note(answer([feed("lime", { count: 1 }), feed("bird", { updated: null })], [A]), true, GOT), null);
  assert.equal(note(answer([feed("lime", { count: 1 }), feed("bird", { state: "down" })], [A]), true, GOT), "Bird: its feed did not answer.");
});

test("an answer kept too long shows no vehicles", () => {
  const a = answer([feed("lime", { count: 1 })], [A]);
  assert.equal(usable(a, GOT).length, 1);
  assert.equal(usable(a, later(STALE_S)).length, 0);
  assert.match(feedLine(a.feeds[0], a, later(STALE_S)), /out of date \(updated 5 min ago\)/);
});

test("vehicles within a few metres share a spot", () => {
  assert.deepEqual(spots([A, at("bird", A.lat + 0.00001), B]).map((s) => s.length).sort(), [1, 2]);
});

test("a tapped spot follows the latest answer: there, gone, or not known", () => {
  const ok = [feed("lime"), feed("bird")], moved = { ...A, range: 8000 };
  assert.deepEqual(spotNow([A], answer(ok, [moved, B]), GOT), [moved]);
  assert.equal(spotNow([A], answer(ok, [B]), GOT), "gone");
  assert.equal(spotNow([A], answer([feed("lime", { state: "down" }), ok[1]], [B]), GOT), "unknown");
  assert.equal(spotNow([A], answer(ok, [A]), later(STALE_S)), "unknown");
  assert.equal(spotNow([A], null), "unknown");
});

test("the layer is drawn with its switch on, not over a floor plan or in Explore", () => {
  const on = { labels: { scooter: true }, floor: null, explore: null };
  assert.equal(showing(on), true);
  for (const off of [{ labels: { scooter: false } }, { floor: "MS/F02" }, { explore: {} }]) assert.equal(showing({ ...on, ...off }), false);
});
