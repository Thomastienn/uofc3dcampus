import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { buildingPage, buildingsPage, isRoom, type Building } from "./building.ts";
import { llms, sitemap } from "./crawl.ts";
import { html } from "./page.ts";
import { datesPage, foodPage, parkingPage, studyPage } from "./topics.ts";

const read = (f: string) => JSON.parse(readFileSync(new URL(`../../../data/${f}`, import.meta.url), "utf8"));
const facts = read("building_info.json"), places = read("places.json");
const rooms = { credits: [], rooms: { "MS 205": { type: "CLAS", cap: 40 } } };
// room numbers for one building only: the plans are up to 12 MB each
const buildings: Building[] = read("campus.json").buildings.map((b: { id: string; names: string[]; floors: Building["floors"] }) =>
  ({ id: b.id, name: b.names[0], floors: b.floors, rooms: b.id === "MS" ? { "MS/F02": ["205", "201V", "208"] } : {} }));
const pages = [buildingsPage(buildings, facts), foodPage(places, buildings), studyPage(places, buildings), parkingPage(read("parking.json"), read("amenities.json")), datesPage(read("academic_dates.json")),
  ...buildings.map((b) => buildingPage(b, facts, rooms, places, buildings))];
const page = (path: string) => html(pages.find((p) => p.path === path)!);

test("every link between pages leads to a page, and to a section that is there", () => {
  const paths = new Map(pages.map((p) => [p.path, html(p)]));
  for (const [from, h] of paths) for (const [, path, id] of h.matchAll(/href="(\/[a-z/]*\/)(?:#(\w+))?"/g)) {
    assert.ok(paths.has(path), `${from} links to ${path}`);
    if (id) assert.ok(paths.get(path)!.includes(`id="${id}"`), `${from} links to ${path}#${id}`);
  }
});

test("each page has its own title and description, short enough for a result, and JSON-LD that parses", () => {
  for (const k of ["title", "description", "path"] as const) assert.equal(new Set(pages.map((p) => p[k])).size, pages.length, k);
  for (const p of pages) {
    assert.ok(p.description.length <= 200, `${p.path}: ${p.description.length}`);
    assert.match(p.read, /^\d{4}-\d\d-\d\d$/, p.path);
    assert.ok(p.sources.length, `${p.path} has no source`);
    for (const [, json] of html(p).matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)) JSON.parse(json);
    assert.doesNotMatch(html(p), /undefined|\[object|NaN/, p.path);
  }
});

test("a building's page prints the list's holiday hours as they are, and only when it has some", () => {
  const ms = buildings.find((b) => b.id === "MS")!, body = (holiday?: string) => buildingPage(ms, { ...facts, hoursUpdated: "Updated December 2026", buildings: { MS: { hours: [{ place: "MS", door: null, regular: "M-F 0600-2200", weekend: "Sat/Sun Secured", holiday }] } } }, rooms, places).body;
  for (const s of ["<th scope=\"col\">Holidays</th>", "<td>Dec 24th 0600 - 1200<br>Dec 25/26th Closed</td>", "updated December 2026"]) assert.ok(body("Dec 24th 0600 - 1200\nDec 25/26th Closed").includes(s), s);
  assert.ok(!body().includes(">Holidays</th>"));
});

test("a building's page says its address, hours, rooms with seats and other room numbers, without the plans' vestibules", () => {
  const ms = page("/buildings/ms/");
  for (const s of ["612 Campus Place NW", "M-F 0600-2200", "MS 205", "Classroom", "<td>40</td>", "Other rooms: 208."]) assert.ok(ms.includes(s), s);
  assert.ok(!ms.includes("201V"));
  assert.ok(page("/buildings/msc/").includes("Mac Hall"));
  assert.ok(isRoom("205A") && isRoom("B12") && !isRoom("200X"));
});

test("a building's page opens with what it is, and links the nearest buildings on its campus, nearest first", () => {
  const at = (id: string, lat: number): Building => ({ id, name: `${id} Hall`, floors: [], rooms: {}, at: [lat, -114.13] });
  const all = [at("MS", 51.078), at("SA", 51.080), at("ST", 51.079), at("HSC", 51.0781)];
  const { body } = buildingPage(all[0], facts, { credits: [], rooms: { "MS 1": { type: "CLAS", cap: 40 }, "MS 2": { type: "CLAS", cap: 90 }, "SA 1": { type: "CLAS", cap: 900 } } }, places, all);
  assert.ok(body.includes("The university lists the type or seats of 2 rooms in it: 2 classrooms. The most seats: 90, in MS 2."), body.slice(0, 500));
  assert.match(body, /\/buildings\/st\/">ST Hall \(ST\)<\/a>, 110 m.*\/buildings\/sa\/">SA Hall \(SA\)<\/a>, 220 m/);
  assert.ok(!body.includes("/buildings/hsc/")); // Foothills
  // the two sources' words for one kind count together, and rooms that tie are all named
  const two = buildingPage(all[0], facts, { credits: [], rooms: { "MS 1": { type: "SMNR", cap: 20 }, "MS 2": { classroom: { roomType: "Seminar", capacity: 20 } } } }, places).body;
  assert.ok(two.includes("2 rooms in it: 2 seminar rooms. The most seats: 20, in MS 1 and MS 2."), two.slice(0, 500));
});

test("the app's own page links the plain pages outside noscript, where a search engine that runs scripts looks", () => {
  const app = readFileSync(new URL("../../index.html", import.meta.url), "utf8").replace(/<noscript>.*?<\/noscript>/s, "");
  for (const p of pages.filter((p) => p.path.split("/").length === 3)) assert.ok(app.includes(`href="${p.path}"`), p.path);
  assert.ok(app.includes("<h1>University of Calgary campus map"));
});

test("a building's page shows its picture, to a chat too; a topic's page has none", () => {
  const ms = page("/buildings/ms/"), food = page("/food/");
  assert.ok(ms.includes('<img src="/share/MS.jpg"') && ms.includes('og:image" content="https://uofcmap.com/share/MS.jpg"'));
  assert.ok(!food.includes('src="/share/') && food.includes('og:image" content="https://uofcmap.com/og.jpg"'));
});

test("food is one list under its buildings, each place with its floor and kind", () => {
  const food = page("/food/");
  assert.ok(!food.includes("<table") && food.includes('id="MSC"><h2><a href="/buildings/msc/">MacEwan Student Centre (MSC)</a></h2>'));
  assert.match(food, /Starbucks<\/a> <span>Floor 1, room 176B<\/span> <span>Coffee<\/span>/);
  assert.equal(food.match(/<li><a rel="nofollow"/g)!.length, places.places.filter((p: { kind: string }) => p.kind === "food" || p.kind === "cafe").length);
});

test("two blocks on one Facilities page each get their own address", () => {
  const [a, b] = ["/buildings/kna/", "/buildings/knb/"].map(page);
  assert.ok(a.includes("<dd>121 University Court NW, Calgary") && b.includes("<dd>376 Collegiate Blvd NW, Calgary"));
});

test("a lot in a closed area says so on the parking page, with its source, and only while the area is listed", () => {
  const parking = read("parking.json"), { x, z } = parking.lots[0], credits = [{ what: "Construction areas", source: "S", url: "https://example.org", read: "2026-12-23" }];
  const at = (closed: { note: string; ring: [number, number][] }[]) => parkingPage(parking, { closed, credits });
  const shut = at([{ note: "Lot <1> closed", ring: [[x - 1, z - 1], [x + 1, z - 1], [x + 1, z + 1], [x - 1, z + 1], [x - 1, z - 1]] }]);
  assert.ok(shut.body.includes("Closed: Lot &lt;1&gt; closed") && shut.sources.some((c) => c.what === "Construction areas"));
  assert.ok(!at([]).body.includes("Closed: ") && !at([]).sources.some((c) => c.what === "Construction areas"));
});

test("text from a source cannot open a tag or close the JSON-LD", () => {
  const h = html(buildingPage({ id: "X", name: '</script><img src=x onerror="1">', floors: [], rooms: {} }, facts, rooms, places));
  assert.ok(!h.includes("<img src=x") && h.match(/<\/script>/g)!.length === 2);
});

test("the sitemap and llms.txt list every page", () => {
  for (const p of pages) assert.ok(sitemap(pages).includes(`<loc>https://uofcmap.com${p.path}</loc>`) && llms(pages).includes(`(https://uofcmap.com${p.path})`), p.path);
});
