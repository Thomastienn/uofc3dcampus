import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { handle } from "../booking/worker.ts";
import { current, short } from "./list.ts";
import { CITY, PAGE, readCity, readPage, type Answer } from "./read.ts";

// two forecast pages as read 2026-12-24 about 06:05 UTC, cut to what is used: campus with none, and Crowsnest Pass (Alberta) with two
const pages = JSON.parse(readFileSync(new URL("./pages.fixture.json", import.meta.url), "utf8"));
const html = (state: unknown) => `<main></main><script>window.__INITIAL_STATE__=${JSON.stringify(state)};(function(){var s;}());</script><script src="/x.js"></script>`;
const NOW = Date.parse("2026-12-24T06:08:00Z"), HOUR = 3600e3;
type Raw = Record<string, unknown>;
const theirs: Raw[] = Object.values<{ alerts: Raw[] }>(pages.elsewhere.location.location)[0].alerts;
/** The campus page with other things in it. */
const campus = (more: Raw) => { const [[k, v]] = Object.entries(pages.campus.location.location); return html({ location: { location: { [k]: { ...(v as Raw), ...more } } } }); };
const read = (alerts: Raw[]) => readPage(campus({ alerts }), NOW);
const say = (w: Answer, now = NOW) => current(w, now).map((i) => i.pill);
const calm: Answer = { federal: readPage(html(pages.campus), NOW), city: null };

test("warnings over campus: a few words, when, and how the official text begins", () => {
  const federal = read([...theirs].reverse()), [wind, snow] = current({ federal, city: null }, NOW);
  assert.deepEqual([wind.pill, snow.pill, wind.colour], ["Wind warning", "Blowing snow advisory", "yellow"]);
  assert.equal(wind.when, "From Thu 09:00 to Fri 00:30");
  assert.equal(wind.gist, "Westerly winds will strengthen Thursday morning, with gusts up to 100 km/h. The winds will moderate Thursday night.");
  assert.equal(wind.link.url, PAGE);
  assert.equal(current({ federal, city: null }, Date.parse("2026-12-24T16:00:00Z"))[0].when, "Until Fri 00:30");
});

test("warnings elsewhere in Alberta: none, and a page for another place is refused", () => {
  assert.deepEqual(say(calm), []);
  assert.throws(() => readPage(html(pages.elsewhere), NOW));
});

test("ended: by its time, by its text's when it gives no other, or called off", () => {
  const w = { federal: read(theirs), city: null }, end = Date.parse("2026-12-25T06:30:00Z");
  assert.equal(say(w, end - 1).length, 2);
  assert.deepEqual(say(w, end), []);
  const open = { federal: read([{ ...theirs[0], eventEndTime: null }]), city: null }, lapse = Date.parse("2026-12-24T18:42:52.835Z");
  assert.equal(say(open, lapse - 1).length, 1);
  assert.deepEqual(say(open, lapse), []);
  assert.deepEqual(read([{ ...theirs[0], transitionStatus: "ended" }, { ...theirs[0], status: "ended" }, { ...theirs[0], type: "statement" }]).alerts, []);
});

test("malformed: a page not understood throws, one bad warning is left out alone", () => {
  for (const bad of ["", "<html>", "<script>window.__INITIAL_STATE__={oops};(function", html({}), html({ location: { location: {} } }), campus({ alerts: "none" })]) assert.throws(() => readPage(bad, NOW), bad);
  const wrong = [null, 3, { ...theirs[0], alertId: 5 }, { ...theirs[0], bannerText: "x".repeat(121) }, { ...theirs[0], text: "x".repeat(10_001) }, { ...theirs[0], issueTime: "soon" }] as Raw[];
  assert.equal(read([...wrong, theirs[1]]).alerts.length, 1);
  assert.equal(readPage(campus({ aqhi: { aqhiVal: "9", epochTime: "now" } }), NOW).air, null);
  for (const bad of [null, [], {}, [{ readingdate: "2026-12-24T00:00:00.000", value: "high" }], [{ value: "8.0" }]]) assert.throws(() => readCity(bad, NOW));
});

const city = (value: number, hoursOld: number) => ({ at: NOW, air: { value, at: NOW - hoursOld * HOUR } });
test("bad air from 7, and not from a reading over 3 hours old", () => {
  const at = (value: number, hoursOld = 1) => current({ federal: null, city: city(value, hoursOld) }, NOW).map((i) => `${i.pill}: ${i.title}`);
  assert.deepEqual(at(6), []);
  assert.deepEqual(at(7), ["Bad air: Air quality 7, high risk"]);
  assert.deepEqual(at(10), ["Bad air: Air quality 10, high risk"]);
  assert.deepEqual(at(11), ["Very bad air: Air quality 10+, very high risk"]);
  assert.equal(at(9, 3).length, 1);
  assert.deepEqual(at(9, 3.1), []);
  assert.deepEqual(readCity([{ readingdate: "2026-12-23T21:00:00.000", value: "5.0" }], NOW).air, { value: 5, at: Date.parse("2026-12-24T03:00:00Z") });
});

test("the newest reading counts, the station's in a tie", () => {
  const federal = { ...calm.federal!, air: { value: 8, at: NOW - HOUR } };
  assert.deepEqual(current({ federal, city: city(3, 2) }, NOW).map((i) => i.when), ["Calgary, Wed 23:08"]);
  assert.deepEqual(say({ federal, city: city(3, 1) }), []);
});

test("the worst comes first, bad air last", () => {
  const cold = { ...theirs[0], bannerText: "Orange Warning - Extreme Cold", colour: "orange" };
  assert.deepEqual(say({ federal: read([theirs[1], theirs[0], cold]), city: city(8, 1) }), ["Extreme cold warning", "Wind warning", "Blowing snow advisory", "Bad air"]);
  assert.equal(short("Extreme Cold Warning in effect"), "Extreme Cold Warning in effect");
});

test("the Worker: one source failing leaves the other, both is 502, and answers are kept, a failure for a minute", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: NOW });
  t.mock.method(console, "warn", () => {});
  let page = 503, calls = 0;
  const fetcher = (async (url: string) => (calls++, url === PAGE ? new Response(campus({}), { status: page }) : url === CITY ? new Response("down", { status: 503 }) : assert.fail(url))) as typeof fetch;
  const ask = () => handle(new Request("https://campus.example/api/warnings"), fetcher);
  assert.equal((await ask()).status, 502);
  assert.equal((await ask()).status, 502);
  assert.equal(calls, 2);
  page = 200;
  t.mock.timers.tick(61e3);
  const body = await (await ask()).json() as Answer;
  assert.equal(body.city, null);
  assert.deepEqual(body.federal!.alerts, []);
  t.mock.timers.tick(61e3);
  await ask();
  assert.equal(calls, 5); // the page is kept, the City's asked again
});

test("a warning still listed past the end it was given holds until its text lapses", () => {
  const federal = read([{ ...theirs[0], eventEndTime: new Date(NOW - 36e5).toISOString(), expiryTime: new Date(NOW + 36e5).toISOString() }]);
  assert.deepEqual([current({ federal, city: null }, NOW).map((i) => i.when), current({ federal, city: null }, NOW + 2 * 36e5)], [["Until Thu 01:08, unless renewed"], []]);
});
