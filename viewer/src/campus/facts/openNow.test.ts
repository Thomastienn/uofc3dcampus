import assert from "node:assert/strict";
import { test } from "node:test";
import { fromCampusIso } from "./hours/hours.ts";
import { openLook, osmState } from "./openNow.ts";

const at = (iso: string) => fromCampusIso(iso);
const CAFE = "Mo-Th 07:00-19:00; Fr 07:00-15:00; Sa-Su,PH off", PUB = "Mo-Su 18:00-02:00";
const say = (hours: string, iso: string, closed: string[] = []) => {
  const l = openLook(osmState(hours, at(iso), (d) => closed.includes(d)), at(iso));
  return l && [l.tone, l.say, l.when].filter(Boolean).join(" ");
};

test("a place's OSM hours say open, closing soon or closed", () => {
  assert.equal(say(CAFE, "2026-11-16T13:00"), "success Open until 19:00"); // a Monday
  assert.equal(say(CAFE, "2026-11-16T18:35"), "warning Closes in 25 min at 19:00");
  assert.equal(say(CAFE, "2026-11-16T06:00"), "error Closed · opens 07:00");
  assert.equal(say(CAFE, "2026-11-20T16:00"), "error Closed · opens Mon 07:00");
  assert.equal(say("24/7", "2026-11-16T13:00"), "success Open");
});

test("hours past midnight run on from the day before", () => {
  assert.equal(say(PUB, "2026-11-16T00:30"), "success Open until 02:00");
  assert.equal(say(PUB, "2026-11-16T23:30"), "success Open until Tue 02:00");
  assert.equal(say(PUB, "2026-11-16T03:00"), "error Closed · opens 18:00");
});

test("a university closure takes the holiday hours, and says nothing without them", () => {
  assert.equal(say(CAFE, "2026-12-25T13:00", ["2026-12-25", "2026-12-28"]), "error Closed · opens Tue 07:00");
  assert.equal(say(PUB, "2026-12-25T19:00", ["2026-12-25"]), null);
});

test("a day with no hours listed, or hours not understood, is unknown", () => {
  assert.equal(say("Mo-Fr 09:00-17:00", "2026-11-15T13:00"), null);
  assert.equal(say("sunrise-sunset", "2026-11-16T13:00"), null);
});
