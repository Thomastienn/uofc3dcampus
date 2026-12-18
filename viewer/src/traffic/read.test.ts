import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { handle } from "../booking/worker.ts";
import { fetchRoads, fromCentre, RADIUS_M, readCameras, readDetours, readIncidents } from "./read.ts";

// Real answers of the City's open data on 2026-12-15, cut to a few rows: some on the way to campus, some far from it, some over.
const fixture = (name: string) => JSON.parse(readFileSync(new URL(`./${name}.fixture.json`, import.meta.url), "utf8")) as Record<string, unknown>[];
const NOW = Date.parse("2026-12-15T07:30:00Z");

test("incidents: the circle, not the box: far ones and one 3.1 km out are dropped; newest first; every field kept", () => {
  const rows = fixture("incidents");
  assert.equal(rows.length, 4);
  const got = readIncidents(rows);
  assert.deepEqual(got.map((i) => i.what), ["John Laurie Boulevard at 19 Street NW", "Bowness Road at 16 Avenue NW"]);
  assert.deepEqual(got[0], {
    what: "John Laurie Boulevard at 19 Street NW", detail: "Multi-vehicle incident. Blocking multiple lanes.", lat: 51.092623335338004, lon: -114.10624529717387,
    start: Date.parse("2026-12-14T22:30:28Z"), updated: Date.parse("2026-12-14T22:33:43Z"), quadrant: "NW", count: 1,
  });
  assert.ok(got.every((i) => fromCentre(i.lat, i.lon) <= RADIUS_M));
});

test("incidents: both time shapes of the City are UTC; a row with no place or time is dropped", () => {
  const row = { incident_info: "A at B", description: "x", latitude: "51.08", longitude: "-114.13", quadrant: "NW", count: "2" };
  assert.equal(readIncidents([{ ...row, start_dt_utc: "2026-12-15 02:14:59+00:00" }])[0].start, Date.parse("2026-12-15T02:14:59Z"));
  assert.equal(readIncidents([{ ...row, start_dt_utc: "2026-12-14T22:30:28.000" }])[0].start, Date.parse("2026-12-14T22:30:28Z"));
  assert.equal(readIncidents([{ ...row, start_dt_utc: "2026-12-14T22:30:28.000" }])[0].count, 2);
  assert.deepEqual(readIncidents([{ ...row, start_dt_utc: "soon" }, { ...row, start_dt_utc: "2026-12-15 02:14:59+00:00", latitude: "" }]), []);
});

test("detours: those over are dropped, as are the far ones; the one on now stays, read as Calgary's clock", () => {
  const rows = fixture("detours");
  assert.equal(rows.length, 9);
  const got = readDetours(rows, NOW);
  assert.deepEqual(got.map((d) => d.what), ["16 Avenue at Montgomery Avenue NW"]);
  assert.equal(got[0].detail, "Right lane closed eastbound.");
  assert.equal(got[0].start, Date.parse("2026-09-28T18:00:00Z")); // 12:00 at UTC-6
  assert.equal(got[0].end, Date.parse("2027-01-03T05:34:00Z"));
});

test("detours: one that starts within three days is shown, a later one is not, and one that ended an hour ago is gone", () => {
  const row = { construction_info: "Main St", description: "Closed.\n\n  Use 2 Ave.", latitude: "51.08", longitude: "-114.13" };
  const at = (start: string, end: string) => readDetours([{ ...row, start_dt: start, end_dt: end }], NOW);
  assert.equal(at("2026-12-17T08:00:00", "2026-12-20T08:00:00").length, 1);
  assert.equal(at("2026-12-19T08:00:00", "2026-12-20T08:00:00").length, 0);
  assert.equal(at("2026-12-14T08:00:00", "2026-12-15T00:30:00").length, 0); // 00:30 Calgary = 06:30Z
  assert.equal(at("2026-12-14T08:00:00", "2026-12-15T01:30:00").length, 1);
  assert.equal(at("2026-12-17T08:00:00", "2026-12-20T08:00:00")[0].detail, "Closed. Use 2 Ave.");
});

test("detours: the City's lost en dash is put back", () => {
  const [d] = readDetours([{ construction_info: "9 Avenue", description: "between 4 ¿ 5 ST", start_dt: "2026-12-01T00:00:00", end_dt: "2027-01-01T00:00:00", latitude: "51.08", longitude: "-114.13" }], NOW);
  assert.equal(d.detail, "between 4 – 5 ST");
});

test("cameras: only those near campus, nearest first, with the City's picture and name", () => {
  const rows = fixture("cameras");
  assert.equal(rows.length, 10);
  const got = readCameras(rows);
  assert.equal(got.length, 8);
  assert.deepEqual(got.slice(0, 3).map((c) => [c.id, c.name]), [["loc16", "24 Avenue / Crowchild Trail NW"], ["loc220", "16 Ave & 19 St NW"], ["loc154", "Charleswood Dr / John Laurie Bv NW"]]);
  assert.equal(got[0].url, "https://trafficcam.calgary.ca/loc16.jpg");
  assert.equal(got[0].label, "Camera 17");
  assert.equal(got[0].quadrant, "NW");
});

test("cameras: a picture on another server is not shown", () => {
  const [row] = fixture("cameras");
  assert.equal(readCameras([{ ...row, camera_url: { url: "https://evil.example/loc16.jpg", description: "x" } }]).length, 0);
  assert.equal(readCameras([{ ...row, camera_url: { url: "https://trafficcam.calgary.ca/loc16.jpg?x=1", description: "x" } }]).length, 0);
});

/** The City's three lists as one fetch: each asked by its dataset id. */
const city = (down: string[] = []) => (async (url: string) => {
  const id = /resource\/([^.]+)\.json/.exec(url)![1];
  const name = { "4jah-h97u": "incidents", "w8zq-79bq": "detours", "k7p9-kppz": "cameras" }[id]!;
  return down.includes(name) ? new Response("busy", { status: 503 }) : new Response(JSON.stringify(fixture(name)));
}) as unknown as typeof fetch;

test("fetchRoads: asks the City for the campus area only, once per list", async () => {
  const urls: string[] = [];
  const f = (async (url: string, init?: RequestInit) => (urls.push(decodeURIComponent(url.replaceAll("+", " "))), city()(url, init))) as unknown as typeof fetch;
  const r = await fetchRoads(f, NOW);
  assert.equal(urls.length, 3);
  assert.ok(urls.some((u) => u.includes("4jah-h97u") && u.includes("latitude::number between 51.05")));
  assert.ok(urls.some((u) => u.includes("k7p9-kppz") && u.includes("within_circle(point, 51.0776, -114.13, 3000)")));
  assert.deepEqual([r.incidents.length, r.detours.length, r.cameras.length, r.failed, r.at], [2, 1, 8, [], NOW]);
});

test("fetchRoads: a list that does not answer is empty and named; all three down is an error", async () => {
  const r = await fetchRoads(city(["detours"]), NOW);
  assert.deepEqual([r.incidents.length, r.detours.length, r.cameras.length, r.failed], [2, 0, 8, ["detours"]]);
  await assert.rejects(fetchRoads(city(["incidents", "detours", "cameras"]), NOW));
});

test("/api/traffic: kept two minutes, shared; a failure is a 502 and not kept", async () => {
  let calls = 0, down = true;
  const f = (async (url: string, init?: RequestInit) => (calls++, down ? new Response("x", { status: 500 }) : city()(url, init))) as unknown as typeof fetch;
  const get = () => handle(new Request("https://campus.example/api/traffic"), f);
  assert.equal((await get()).status, 502);
  down = false;
  calls = 0;
  const r = await get();
  assert.equal(r.status, 200);
  assert.equal(r.headers.get("Cache-Control"), "public, max-age=120");
  assert.equal((await r.json()).cameras.length, 8);
  await get();
  assert.equal(calls, 3);
});
