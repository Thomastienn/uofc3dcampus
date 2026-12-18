import assert from "node:assert/strict";
import { test } from "node:test";
import type { PoiRef, RoomRef } from "../ui/store.ts";
import type { Recreation, Session } from "./read.ts";
import { dropInPlace, dropIns, dropInSources, onNow } from "./sessions.ts";

const at = (iso: string) => new Date(`${iso}-06:00`), ms = (iso: string) => at(iso).getTime();
const OVAL = "olympic-oval-oo", POOL = "aquatic-centre-kna", TRACK = "fitness-centre-knb", GOLD = "gold-gym-kna";
const s = (place: string, what: string, start: string, end: string, note?: string): Session =>
  ({ place, what, start: ms(start), end: ms(`${start.slice(0, 10)}T${end}`), ...(note && { note }) });
const page = (sessions: Session[], closed: string[] = []) => ({ at: ms("2026-12-18T08:00"), bookings: [], sessions, closed });
const rec: Recreation = {
  gyms: page([s(GOLD, "Badminton drop-in", "2026-12-21T17:00", "19:00")]), studios: null,
  skating: page([s(OVAL, "Public skating", "2026-12-18T12:00", "13:00", "oval ice"), s(OVAL, "Stick, puck & rings", "2026-12-18T12:00", "13:15", "hockey ice")]),
  track: page([s(TRACK, "Track running", "2026-12-18T06:00", "07:00", "outside lanes 3-6"), s(TRACK, "Track running", "2026-12-18T06:00", "21:30", "inside lanes 1-2")]),
  pool: page([s(POOL, "Lane swim", "2026-12-18T11:00", "13:30"), s(POOL, "Lane swim", "2026-12-18T19:30", "21:00"), s(POOL, "Family and lane swim", "2026-12-27T10:00", "17:00")], ["2026-12-25", "2026-12-26"]),
};
const line = (place: string, iso: string, r: Recreation | null = rec) => { const d = dropIns(r, place, at(iso)); return d && `${d.bold} ${d.rest}`.trim(); };

test("the line: on now until when, else what is next and when", () => {
  assert.equal(line(POOL, "2026-12-18T11:00"), "Lane swim until 13:30");
  assert.equal(line(POOL, "2026-12-18T13:30"), "Next: lane swim today 19:30 to 21:00");
  assert.equal(line(POOL, "2026-12-26T22:00"), "Closed today · Next: family and lane swim tomorrow 10:00 to 17:00");
  assert.equal(line(GOLD, "2026-12-18T09:00"), "Next: badminton drop-in Mon, Dec 21 17:00 to 19:00");
});

test("two at once are both named; one activity on two parts is named once, with its last end", () => {
  assert.equal(line(OVAL, "2026-12-18T12:30"), "Public skating until 13:00 · Stick, puck & rings until 13:15");
  assert.equal(line(OVAL, "2026-12-18T09:00"), "Next: public skating today 12:00 to 13:00 · stick, puck & rings today 12:00 to 13:15");
  assert.equal(line(TRACK, "2026-12-18T06:30"), "Track running until 21:30");
  assert.equal(onNow(rec, OVAL, at("2026-12-18T12:30")), "Public skating until 13:00 · Stick, puck & rings until 13:15");
});

test("no answer says nothing; an answer with nothing more says so, and never shows what is over", () => {
  assert.equal(line(POOL, "2026-12-18T11:00", { ...rec, pool: null }), undefined);
  assert.equal(line(POOL, "2026-12-18T11:00", null), undefined);
  assert.equal(line(GOLD, "2026-12-21T19:00"), "No more drop-in times listed");
  assert.deepEqual(dropIns(rec, GOLD, at("2026-12-21T19:00"))!.days, []);
  assert.equal(line("jack-simpson-gym-knb", "2026-12-18T09:00"), "No more drop-in times listed");
  assert.equal(line(TRACK, "2026-12-18T21:30"), "No more track times listed");
});

test("the days to come: what is left of today, then days with times or closed", () => {
  const days = dropIns(rec, POOL, at("2026-12-18T14:00"))!.days;
  assert.deepEqual(days.map((d) => [d.label, d.times.length]), [["Today", 1], ["Fri, Dec 25", 0], ["Sat, Dec 26", 0], ["Sun, Dec 27", 1]]);
});

test("Nearest's words only while something is on", () => {
  assert.equal(onNow(rec, POOL, at("2026-12-18T13:29")), "Lane swim until 13:30");
  assert.equal(onNow(rec, POOL, at("2026-12-18T13:30")), null);
  assert.equal(onNow(rec, undefined, at("2026-12-18T12:00")), null);
});

test("only the places with a page, and the page is a source with the time it was read", () => {
  const poi = (placeId: string) => ({ kind: "gym", name: "", sub: "", x: 0, z: 0, placeId }) as PoiRef;
  assert.equal(dropInPlace(poi(POOL)), POOL);
  assert.equal(dropInPlace(poi("climbing-wall-knb")), undefined);
  assert.equal(dropInPlace({ b: "KNA", bName: "", f: "KNA/F01", level: "01", room: "110" } as RoomRef), undefined);
  assert.match(dropInSources(dropIns(rec, POOL, at("2026-12-18T11:00"))!)[0].date, /2026.* 08:00$/);
});
