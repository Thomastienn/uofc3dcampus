import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { handle } from "../booking/worker.ts";
import type { CampusScene } from "../campus/scene";
import { PLACE_WORDS, placeRef, type Place } from "../map/places/places.ts";
import { campusSearch } from "../search.ts";
import { dayOf, readPool, spanOf } from "./pool.ts";
import { readCalendar } from "./read.ts";
import { ROOMS, SOURCES, sourceOf, URLS } from "./rooms.ts";

const iso = (ms: number) => new Date(ms - 6 * 3600e3).toISOString().slice(0, 16);
const READ = Date.parse("2026-12-18T08:00-06:00");

// rows as the calendar pages write them (read Dec 18, 2026)
const row = (start: string, end: string, what: string, where: string) =>
  `['236a4e42','Normal',false,128,false,new Date(${start}),new Date(${end}),59400000,'${what}','','${where}',['null'],2,2,null,null,{},'J+MG==']`;
const page = (...rows: string[]) => `<script>dxo.CreateAppointments([${rows.join()}]);</script>`;
const GYMS = page(
  row("2026,11,21,17,0,0,0", "2026,11,21,19,0,0,0", "Drop In Badminton", "Gold Gym"),
  row("2026,11,20,8,0,0,0", "2026,11,20,10,15,0,0", "Drop - In -  Open Gym Time", "Red Gym"),
  row("2027,0,4,9,0,0,0", "2027,0,4,11,0,0,0", "Drop In Basketball", "JS-East"),
  row("2026,11,18,6,0,0,0", "2026,11,18,21,30,0,0", "Exams", "Gold Gym"),
  row("2026,11,20,12,0,0,0", "2026,11,20,14,0,0,0", "Dinos WVB", "JS-East"),
  row("2026,11,20,12,0,0,0", "2026,11,20,14,0,0,0", "Drop In - Dinos WVB", "Gold Gym"),
  row("2026,11,20,12,0,0,0", "2026,11,20,14,0,0,0", "North Point Schools", "Red Gym"),
  row("2026,11,20,12,0,0,0", "2026,11,20,14,0,0,0", "Women\\'s Camp", "Jack Simpson Gym"),
  row("2026,11,20,12,0,0,0", "2026,11,20,14,0,0,0", "CLOSED - Floor Cleaning", "Red Gym"));
const SKATING = page(row("2026,11,18,12,0,0,0", "2026,11,18,13,0,0,0", "Public Skating", "Oval Ice"), row("2026,11,18,12,0,0,0", "2026,11,18,13,0,0,0", "Stick, Puck & Rings", "Hockey Ice"));
const TRACK = page(row("2026,11,18,6,0,0,0", "2026,11,18,21,30,0,0", "Drop In - Running", "KIN Track 1-2"), row("2026,11,18,6,0,0,0", "2026,11,18,21,30,0,0", "Drop In - Fitness", "KIN Track East"));

// the pool page's lists, cut down: its menu, two kinds of swim over New Year, its button, its rules
const POOL = `<ul><li><a href="/pool">Pool Schedule / Hours</a></li></ul><h2>Aquatic Centre</h2><p>Adult/Youth Lane Swim, Family Swim, and Inflatable Swim times.&nbsp;</p>
<a class="collapsed">Dec 28 - Jan 3 <span aria-hidden="true"></span></a>
<p><strong>Adult/Youth Lane Swim</strong></p><ul><li>Monday, December 28<ul><li>7:30 - 9:30 a.m. 25m *Limited Lanes</li><li>11 a.m. - &nbsp;1:30 p.m. 50m&nbsp;</li></ul></li><li>Thursday, December 31<ul><li>CLOSED</li></ul></li><li>Friday, January 1<ul><li>CLOSED&nbsp;</li></ul></li><li>Saturday, January 2&nbsp;<ul><li>CLOSED</li></ul></li></ul><p><strong>Family and Lane Swim</strong></p><ul><li>Saturday, January 2<ul><li>10 a.m. - 2 p.m. 25m</li></ul></li></ul>
<a href="/x.pdf">View full schedule for Dec 28 - Jan 3</a>
<h4>Adult/Youth Lane Swim</h4><p>This is a lane swim opportunity.</p><ul><li>Days and times will vary<ul><li>25m defined lanes</li></ul></li></ul>`;

test("only drop-in times go out, in our words and Calgary time, by the place each room is", () => {
  const { sessions, bookings } = readCalendar("gyms", GYMS);
  assert.deepEqual(sessions.map((s) => [s.place, s.what, iso(s.start), iso(s.end), s.note]), [
    ["red-gym-kna", "Open gym", "2026-12-20T08:00", "2026-12-20T10:15", undefined],
    ["gold-gym-kna", "Badminton drop-in", "2026-12-21T17:00", "2026-12-21T19:00", undefined],
    ["jack-simpson-gym-knb", "Basketball drop-in", "2027-01-04T09:00", "2027-01-04T11:00", "east part"]]);
  assert.equal(bookings.length, 1);
  assert.deepEqual(readCalendar("skating", SKATING).sessions.map((s) => [s.what, s.note]), [["Public skating", "oval ice"], ["Stick, puck & rings", "hockey ice"]]);
  assert.deepEqual(readCalendar("track", TRACK).sessions.map((s) => [s.place, s.what, s.note]), [["fitness-centre-knb", "Track running", "inside lanes 1-2"]]);
});

test("a calendar with no row it can read is not understood; an empty one is", () => {
  assert.throws(() => readCalendar("gyms", "<html>maintenance</html>"));
  assert.throws(() => readCalendar("gyms", page("['x',new Date('2026-12-18')]")));
  assert.deepEqual(readCalendar("skating", page()).sessions, []);
  assert.throws(() => readCalendar("skating", SKATING.replace("Public Skating", "Leisure Skate").replace("Stick, Puck & Rings", "Shinny")), "every row renamed");
  assert.deepEqual(readCalendar("gyms", page(row("2026,11,20,12,0,0,0", "2026,11,20,14,0,0,0", "Dinos WVB", "Gold Gym"))).sessions, [], "gyms booked solid");
});

test("the pool's lists: times, lanes, closed days, over New Year", () => {
  const { sessions, closed } = readPool(POOL, READ);
  assert.deepEqual(sessions.map((s) => [s.what, iso(s.start), iso(s.end), s.note]), [
    ["Lane swim", "2026-12-28T07:30", "2026-12-28T09:30", "25 m, limited lanes"],
    ["Lane swim", "2026-12-28T11:00", "2026-12-28T13:30", "50 m"],
    ["Family and lane swim", "2027-01-02T10:00", "2027-01-02T14:00", "25 m"]]);
  assert.deepEqual(closed, ["2026-12-31", "2027-01-01"], "Jan 2 is closed for lanes only");
});

test("a pool page that does not read as lists of days and times is not understood", () => {
  for (const [from, to] of [["7:30 - 9:30 a.m.", "Early birds"], ["Monday, December 28", "Dec 28"], ["Monday, December 28", "Tuesday, December 28"], ["Thursday, December 31", "Thursday, Dezember 31"]])
    assert.throws(() => readPool(POOL.replace(from, to), READ), `${from} as ${to}`);
  assert.throws(() => readPool("<html>maintenance</html>", READ));
  assert.throws(() => readPool(POOL, Date.parse("2027-12-28T08:00-06:00")), "last year's page");
});

test("the pool's days take the nearest year, from both sides of New Year", () => {
  assert.equal(dayOf("Friday, January 1", READ), "2027-01-01");
  assert.equal(dayOf("Thursday, December 31", Date.parse("2027-01-02T08:00-06:00")), "2026-12-31");
  assert.equal(dayOf("Times vary", READ), undefined);
});

test("spans: a start takes the end's a.m. or p.m., noon, midnight", () => {
  const span = (t: string) => { const s = spanOf(t); return s && [s.from / 60, s.to / 60]; };
  assert.deepEqual(span("5:30 - 10 p.m. 25m"), [17.5, 22]);
  assert.deepEqual(span("11 a.m. - 1:30 p.m."), [11, 13.5]);
  assert.deepEqual(span("11 - 1 p.m."), [11, 13]);
  assert.deepEqual(span("12 - 1 p.m."), [12, 13]);
  assert.deepEqual(span("10 a.m. - 12 p.m."), [10, 12]);
  assert.deepEqual(span("9 p.m. - 12 a.m."), [21, 24]);
  assert.deepEqual(span("12 a.m. - 1 a.m."), [0, 1]);
  assert.equal(span("10 p.m. - 9 p.m."), undefined);
  assert.equal(span("CLOSED"), undefined);
});

test("every room is a place on the map, and each is found by its activities", () => {
  const ids = new Set((JSON.parse(readFileSync(new URL("../../../data/places.json", import.meta.url), "utf8")).places as { id: string }[]).map((p) => p.id));
  const mapped = new Set(SOURCES.flatMap((s) => Object.values(ROOMS[s] ?? {}).map(([id]) => id)));
  for (const id of mapped) assert.ok(ids.has(id), id);
  assert.deepEqual(Object.keys(PLACE_WORDS).sort(), [...mapped].sort());
  assert.equal(sourceOf("aquatic-centre-kna"), "pool");
  assert.equal(sourceOf("climbing-wall-knb"), undefined);
});

test("search finds these places by what can be done there", () => {
  const { places } = JSON.parse(readFileSync(new URL("../../../data/places.json", import.meta.url), "utf8")) as { places: Place[] };
  const s = campusSearch({ buildings: () => [], current: null, resolve: () => null, floor: () => undefined } as unknown as CampusScene, () => ({ x: 0, z: 0 }));
  s.add(places.map(placeRef));
  const first = (q: string, n = 1) => s.search(q).slice(0, n).map((h) => "placeId" in h && h.placeId).sort();
  for (const [q, ...ids] of [["swim", "aquatic-centre-kna"], ["lane swim", "aquatic-centre-kna"], ["skate", "olympic-oval-oo"], ["volleyball", "gold-gym-kna"], ["running", "fitness-centre-knb"],
    ["badminton", "gold-gym-kna", "red-gym-kna"], ["soccer", "gold-gym-kna", "red-gym-kna"], ["hockey", "gold-gym-kna", "olympic-oval-oo"], ["basketball", "gold-gym-kna", "jack-simpson-gym-knb"],
    ["drop in", ...Object.keys(PLACE_WORDS)]]) assert.deepEqual(first(q, ids.length), ids.sort(), q);
});

test("/api/recreation: one page failing is null and leaves the others, all failing is a 502, and neither is kept", async () => {
  const calls: string[] = [];
  const bodies: Record<string, string> = { [URLS.gyms]: GYMS, [URLS.studios]: GYMS, [URLS.skating]: SKATING, [URLS.track]: TRACK };
  const get = (up: (u: string) => string | undefined) => handle(new Request("https://campus.example/api/recreation"),
    (async (u: string) => (calls.push(u), new Response(up(u) ?? "", { status: up(u) ? 200 : 500 }))) as unknown as typeof fetch);
  // the Worker reads the pool's years from its own clock: a page of today, whenever this runs
  const pool = new Date(Date.now() - 6 * 3600e3).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
  const all = (u: string) => (u === URLS.pool ? `<p>Adult/Youth Lane Swim</p><ul><li>${pool}<ul><li>9 - 10 a.m. 25m</li></ul></li></ul>` : bodies[u]);
  assert.equal((await get(() => undefined)).status, 502);
  calls.length = 0;
  const [a] = await Promise.all([get((u) => (u === URLS.pool ? "<html>moved</html>" : all(u))), get(all)]);
  const text = await a.text(), first = JSON.parse(text);
  assert.equal(first.pool, null);
  assert.equal(first.gyms.sessions.length, 3);
  assert.equal(first.studios.bookings.length, 1);
  assert.doesNotMatch(text, /dinos|camp|point|closed -/i, "no other group's booking");
  assert.equal(calls.length, SOURCES.length, "two requests share one read");
  calls.length = 0;
  const second = await (await get(all)).json() as { pool: { sessions: unknown[] } };
  assert.deepEqual(calls, [URLS.pool]);
  assert.equal(second.pool.sessions.length, 1);
});
