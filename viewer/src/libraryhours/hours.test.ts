import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { handle } from "../booking/worker.ts";
import { openParts } from "../campus/facts/hours/dining.ts";
import { fromCampusIso } from "../campus/facts/hours/hours.ts";
import { BUILDINGS, INSIDE, PLACES, under, unit, unitName } from "./map.ts";
import { libraryOf } from "./place.ts";
import { fetchHours, GRID, readHours, TODAY, type Unit } from "./read.ts";
import { minutes, unitAt } from "./state.ts";

// the library's real answers of Tuesday 15 December 2026 (some units, the grid one week), saved as fetched
const today = JSON.parse(readFileSync(new URL("today.fixture.json", import.meta.url), "utf8"));
const grid = JSON.parse(readFileSync(new URL("grid.fixture.json", import.meta.url), "utf8"));
const AT = Date.UTC(2026, 11, 15, 7, 30);
const h = readHours(today, grid, AT);
const at = (iso: string) => fromCampusIso(iso);

test("readHours: every unit with its parent, its fields and its days by date", () => {
  assert.equal(h.units.length, 10);
  const tfdl = unit(h, 2624)!, desk = unit(h, 7724)!;
  assert.equal(tfdl.name, "TFDL Building Hours");
  assert.equal(tfdl.parent_lid, undefined);
  assert.equal(tfdl.lat, "51.077258");
  assert.equal(tfdl.color, "#E81010");
  assert.match(tfdl.desc, /Taylor Family Digital Library/);
  assert.equal(desk.parent_lid, 3053);
  assert.equal(tfdl.days.length, 7);
  assert.deepEqual(tfdl.days[2], { date: "2026-12-15", status: "open", hours: [{ from: "7am", to: "8pm" }], rendered: "7am - 8pm", currently_open: false });
  assert.deepEqual(unit(h, 3055)!.days[2], { date: "2026-12-15", status: "text", hours: [], text: "CLOSED FOR EXAMS", rendered: "CLOSED FOR EXAMS", currently_open: false });
  assert.deepEqual(under(h, 2624).map((u) => u.lid), [7793, 3025, 7497, 7964, 3048]);
});

test("readHours: without the grid each unit has today, dated by when it was read", () => {
  const one = readHours(today, null, AT);
  assert.deepEqual(unit(one, 2624)!.days.map((d) => [d.date, d.rendered]), [["2026-12-15", "7am - 8pm"]]);
  assert.equal(unit(one, 3048)!.days[0].status, "closed");
});

test("readHours: an answer that is not a list of units is a failure", () => {
  assert.throws(() => readHours({ locations: [] }, null, AT));
  assert.throws(() => readHours({ error: "x" }, null, AT));
  assert.throws(() => readHours({ locations: [{ name: "a" }] }, null, AT));
});

test("minutes reads the library's times", () => {
  assert.deepEqual(["7am", "4:45pm", "12pm", "12am", "10:15am", "noon"].map(minutes), [420, 1005, 720, 0, 615, NaN]);
});

test("unitAt: open until it closes, closed until it opens", () => {
  const tfdl = unit(h, 2624)!;
  assert.deepEqual(unitAt(tfdl, at("2026-12-15T09:00")), { state: "open", until: at("2026-12-15T20:00") });
  assert.deepEqual(unitAt(tfdl, at("2026-12-15T21:00")), { state: "closed", until: at("2026-12-16T07:00") });
  assert.deepEqual(unitAt(tfdl, at("2026-12-15T06:59")), { state: "closed", until: at("2026-12-15T07:00") });
  assert.equal(unitAt(tfdl, at("2026-12-15T20:00")).state, "closed");
});

test("unitAt: an overnight span carries into the next morning, with its own opening after", () => {
  const night = unit(h, 7793)!; // Mon-Thu 8pm-7am, Fri and Sat 8pm-10am
  assert.deepEqual(unitAt(night, at("2026-12-15T01:19")), { state: "open", until: at("2026-12-15T07:00") });
  assert.deepEqual(unitAt(night, at("2026-12-15T12:00")), { state: "closed", until: at("2026-12-15T20:00") });
  assert.deepEqual(unitAt(night, at("2026-12-15T23:00")), { state: "open", until: at("2026-12-16T07:00") });
  assert.deepEqual(unitAt(night, at("2026-12-19T09:00")), { state: "open", until: at("2026-12-19T10:00") });
});

test("unitAt: the first day of the week has no yesterday, so an overnight morning is not known", () => {
  const night = unit(h, 7793)!;
  assert.equal(unitAt(night, at("2026-12-13T03:00")).state, "unknown");
  assert.equal(unitAt(night, at("2026-12-13T12:00")).state, "closed");
});

test("unitAt: the library's words for a day: closed for exams is closed, by appointment is neither", () => {
  assert.deepEqual(unitAt(unit(h, 3055)!, at("2026-12-15T12:00")), { state: "closed", until: at("2026-12-19T12:00"), say: "Closed for exams" });
  assert.deepEqual(unitAt(unit(h, 3025)!, at("2026-12-15T12:00")), { state: "unknown", until: null, note: "By Appointment" });
  assert.deepEqual(unitAt(unit(h, 7964)!, at("2026-12-15T12:00")), { state: "unknown", until: null });
  assert.deepEqual(unitAt(unit(h, 3048)!, at("2026-12-15T12:00")), { state: "closed", until: null });
});

test("unitAt: last night's overnight span still runs on a day that is neither open nor closed", () => {
  const day = (date: string, rest: object) => ({ date, status: "text", hours: [], rendered: "", ...rest });
  const u = { ...unit(h, 7793)!, days: [day("2026-12-15", { status: "open", hours: [{ from: "8pm", to: "7am" }] }), day("2026-12-16", { text: "CARD ACCESS", rendered: "CARD ACCESS" })] } as Unit;
  assert.deepEqual(unitAt(u, at("2026-12-16T01:00")), { state: "open", until: at("2026-12-16T07:00") });
  assert.deepEqual(unitAt(u, at("2026-12-16T09:00")), { state: "unknown", until: null, note: "CARD ACCESS" });
});

test("libraryOf: a place or building finds its unit; others, or no answer yet, find none", () => {
  assert.equal(libraryOf(h, { placeId: "doucette-library-edc" })?.unit.lid, 3055);
  assert.ok(libraryOf(h, { building: "TFDL" })!.kids.some((k) => k.lid === 7793));
  assert.equal(libraryOf(h, { building: "MSC" }), undefined);
  assert.equal(libraryOf(null, { building: "TFDL" }), undefined);
});

test("openParts: a closed day in the library's words", () => {
  const p = openParts({ state: "closed", until: at("2026-12-19T12:00"), say: "Closed for exams" }, at("2026-12-17T12:00"));
  assert.equal(p?.state, "Closed for exams");
});

test("unitAt: a date the library did not give is unknown", () => assert.equal(unitAt(unit(h, 2624)!, at("2026-12-25T12:00")).state, "unknown"));

test("map: every mapped unit is one the library lists, and TFDL's inside list is named as the library names it", () => {
  const lids = Object.values({ ...PLACES, ...BUILDINGS, ...INSIDE });
  assert.ok(lids.every((l) => l > 0));
  assert.equal(unit(h, INSIDE["Nickle Galleries"])?.name, "Nickle Galleries");
  assert.equal(unit(h, 2624)?.lid, BUILDINGS.TFDL);
  assert.equal(unitName(unit(h, 7793)!), "Overnight Study Access (UCID Required)");
});

test("map: every mapped place exists, and every place named as a mapped library is mapped to the same unit", () => {
  const { places } = JSON.parse(readFileSync(new URL("../../../data/places.json", import.meta.url), "utf8")) as { places: { id: string; name: string; b: string | null }[] };
  const mapped = places.filter((p) => p.id in PLACES), key = (p: { name: string; b: string | null }) => `${p.name}/${p.b}`;
  assert.equal(mapped.length, Object.keys(PLACES).length);
  const lidOf = new Map(mapped.map((p) => [key(p), PLACES[p.id]]));
  for (const p of places) if (lidOf.has(key(p))) assert.equal(PLACES[p.id], lidOf.get(key(p)), p.id);
});

test("/api/hours: one pair of calls serves everyone, a failure is a 502 and not kept", async () => {
  const urls: string[] = [];
  const answer = (ok: boolean) => (async (u: string) => (urls.push(u), ok ? new Response(JSON.stringify(u === TODAY ? today : grid)) : new Response("", { status: 500 }))) as unknown as typeof fetch;
  const get = (f: typeof fetch) => handle(new Request("https://campus.example/api/hours"), f);
  assert.equal((await get(answer(false))).status, 502);
  urls.length = 0;
  const [a, b] = await Promise.all([get(answer(true)), get(answer(true))]);
  assert.equal(a.status, 200);
  assert.deepEqual(urls.sort(), [GRID, TODAY].sort());
  assert.equal(b.headers.get("Cache-Control"), "public, max-age=300");
  assert.equal(((await a.json()) as { units: unknown[] }).units.length, 10);
  await get(answer(true));
  assert.equal(urls.length, 2);
});

test("fetchHours: a grid that fails leaves today's hours", async () => {
  const f = (async (u: string) => (u === TODAY ? new Response(JSON.stringify(today)) : new Response("", { status: 500 }))) as unknown as typeof fetch;
  assert.equal((await fetchHours(f, AT)).units[0].days.length, 1);
});
