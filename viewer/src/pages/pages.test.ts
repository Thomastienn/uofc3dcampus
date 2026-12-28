import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { buildingPage, buildingsPage, isRoom, type Building } from "./building.ts";
import { llms, sitemap } from "./crawl.ts";
import { datesPage, termSay } from "./dates.ts";
import { html, SAYS, TITLE } from "./page.ts";
import { byUse, parkingPage } from "./parking.ts";
import type { Place } from "../map/places/places.ts";
import { foodPage, spotRows, studyPage } from "./places.ts";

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
  for (const [from, h] of paths) for (const [, id] of h.matchAll(/href="#([\w-]+)"/g)) assert.ok(h.includes(`id="${id}"`), `${from} links to its #${id}`);
});

test("each page has its own title and description, short enough for a result, and JSON-LD that parses", () => {
  for (const k of ["title", "description", "path"] as const) assert.equal(new Set(pages.map((p) => p[k])).size, pages.length, k);
  for (const p of pages) {
    assert.ok(p.title.length <= TITLE && /UCalgary|University of Calgary/.test(p.title), `${p.path}: ${p.title.length} ${p.title}`);
    assert.ok(p.description.length <= SAYS && p.description.length > 60, `${p.path}: ${p.description.length} ${p.description}`);
    assert.match(p.read, /^\d{4}-\d\d-\d\d$/, p.path);
    assert.ok(p.sources.length, `${p.path} has no source`);
    for (const [, json] of html(p).matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)) JSON.parse(json);
    assert.doesNotMatch(html(p), /undefined|\[object|NaN/, p.path);
  }
});

test("long parts of a page join: many places fold by kind, doors with one holiday say it once, dates of one day share a row", () => {
  const ms = buildings.find((b) => b.id === "MS")!, door = (name: string) => ({ place: "MS", door: name, regular: "M-F 0600-2200", weekend: "Sat/Sun Secured", holiday: "Secured Dec 24" });
  const spot = (i: number) => ({ id: `${i}`, name: `Spot ${i}`, kind: i ? "food" : "atm", b: "MS", floorId: null, room: null, x: 0, z: 0, precision: "building" }) as Place;
  const at = (n: number) => buildingPage(ms, { ...facts, buildings: { MS: { hours: [door("North"), door("South")] } } }, rooms, { credits: [], places: Array.from({ length: n }, (_, i) => spot(i)) } as unknown as typeof places).body;
  assert.match(at(9), /<small>8 places<\/small>.*<small>1 place<\/small>/s);
  assert.doesNotMatch(at(8), /\d places?<\/small>/);
  assert.equal(at(1).split("Secured Dec 24").length, 2);
  assert.match(at(1), /<h3>All entrances<\/h3><dl><dt>Holidays<\/dt><dd>Secured Dec 24/);
  const other = ["Last day of Fall classes", "Last day to withdraw"].map((text) => ({ from: "2026-12-04", text, term: "Fall 2026" }));
  assert.match(datesPage({ ...read("academic_dates.json"), other }).body, /Last day of Fall classes<br>Last day to withdraw/);
});

test("a building's page prints the list's holiday hours as they are, and only when it has some", () => {
  const ms = buildings.find((b) => b.id === "MS")!, body = (holiday?: string) => buildingPage(ms, { ...facts, hoursUpdated: "Updated December 2026", buildings: { MS: { hours: [{ place: "MS", door: null, regular: "M-F 0600-2200", weekend: "Sat/Sun Secured", holiday }] } } }, rooms, places).body;
  for (const s of ["<dt>Holidays</dt><dd>Dec 24th 0600 - 1200<br>Dec 25/26th Closed</dd>", "updated December 2026"]) assert.ok(body("Dec 24th 0600 - 1200\nDec 25/26th Closed").includes(s), s);
  assert.ok(!body().includes(">Holidays</dt>"));
});

test("a building's page says its address, hours, rooms with seats and other room numbers, without the plans' vestibules", () => {
  const ms = html(buildingPage(buildings.find((b) => b.id === "MS")!, { ...facts, buildings: { MS: { ...facts.buildings.MS, hours: [{ place: "MS", door: null, regular: "M-F 0600-2200", weekend: "Sat/Sun Secured" }] } } }, rooms, places));
  for (const s of ["612 Campus Place NW", "<dt>Mon to Fri</dt><dd>6:00 to 22:00</dd>", "MS 205", "Classroom", "<td>40</td>", "Other rooms: 208."]) assert.ok(ms.includes(s), s);
  assert.ok(!ms.includes("201V"));
  assert.ok(page("/buildings/msc/").includes("Mac Hall"));
  assert.ok(isRoom("205A") && isRoom("B12") && !isRoom("200X"));
});

test("a building's page opens with what it is, and links the nearest buildings on its campus, nearest first", () => {
  const at = (id: string, lat: number): Building => ({ id, name: `${id} Hall`, floors: [], rooms: {}, at: [lat, -114.13] });
  const all = [at("MS", 51.078), at("SA", 51.080), at("ST", 51.079), at("HSC", 51.0781)];
  const { lead, body } = buildingPage(all[0], facts, { credits: [], rooms: { "MS 1": { type: "CLAS", cap: 40 }, "MS 2": { type: "CLAS", cap: 90 }, "SA 1": { type: "CLAS", cap: 900 } } }, places, all);
  assert.ok(lead.includes("<b>90 seats</b><span>Most seats: MS 2</span>") && lead.includes("<b>2</b><span>classrooms</span>"), lead);
  assert.match(body, /\/buildings\/st\/">ST Hall \(ST\)<\/a><\/b><span><\/span><i>110 m<.*\/buildings\/sa\/">SA Hall \(SA\)<\/a><\/b><span><\/span><i>220 m</);
  assert.ok(!body.includes("/buildings/hsc/")); // Foothills
  // the two sources' words for one kind count together, and rooms that tie are all named
  const two = buildingPage(all[0], facts, { credits: [], rooms: { "MS 1": { type: "SMNR", cap: 20 }, "MS 2": { classroom: { roomType: "Seminar", capacity: 20 } } } }, places).lead;
  const three = buildingPage(all[0], facts, { credits: [], rooms: Object.fromEntries([1, 2, 3].map((n) => [`MS ${n}`, { type: "CLAS", cap: 20 }])) }, places).lead;
  assert.ok(three.includes("<b>20 seats</b><span>Most seats: 3 rooms</span>"), three);
  assert.ok(two.includes("<b>20 seats</b><span>Most seats: MS 1 and MS 2</span>") && two.includes("<b>2</b><span>seminar rooms</span>"), two);
});

test("a building's page says its hours in words only when one row speaks for the whole building and is understood", () => {
  const ms = buildings.find((b) => b.id === "MS")!, row = { place: "MS", door: null, regular: "M- 0530-2230, Fri 0530-2100", weekend: "Sat/Sun Secured" };
  const at = (...hours: object[]) => buildingPage(ms, { ...facts, buildings: { MS: { hours } } }, rooms, places);
  const say = "Regular hours: Mon to Thu 5:30 to 22:30, Fri 5:30 to 21:00, Sat and Sun card only";
  assert.ok(at(row).description.includes(say));
  assert.match(at(row).lead, /<b>5:30 to 22:30<\/b><span>Mon to Thu, .*<b>5:30 to 21:00<\/b><span>Fri<.*<b>Card only<\/b><span>Sat and Sun</);
  assert.ok(at({ ...row, regular: "Secured 24Hrs", weekend: "Secured 24Hrs" }).description.includes("Card needed at all hours."));
  assert.match(at({ ...row, regular: "Secured 24Hrs", weekend: "Secured 24Hrs" }).lead, /<b>Card only<\/b><span>Every day<\/span>/); // on holidays too
  // two doors, one door, a link to it, two cores, a day left out, words not understood: the hours part only
  for (const h of [[row, { ...row, door: "North" }], [{ ...row, door: "North" }], [{ ...row, place: "MS (Link)" }], [{ ...row, regular: "Inner Core M-F 0600-1900\nOuter Core M-F 0600-2200", weekend: "Sat/Sun 0600-1900 (outer core only)" }],
    [{ ...row, weekend: "Sat 0700-1700" }], [{ ...row, regular: "Secured 24Hrs with event exceptions" }]]) {
    const p = at(...h);
    assert.ok(!/Regular hours|Card needed|Mon to/.test(p.description + p.lead) && p.lead.includes('href="#hours"') && p.body.includes('id="hours"'), JSON.stringify(h));
  }
});

test("the app's own page links the plain pages outside noscript, where a search engine that runs scripts looks", () => {
  const app = readFileSync(new URL("../../index.html", import.meta.url), "utf8").replace(/<noscript>.*?<\/noscript>/s, "");
  for (const p of pages.filter((p) => p.path.split("/").length === 3)) assert.ok(app.includes(`href="${p.path}"`), p.path);
  assert.ok(app.includes("<h1>University of Calgary campus map"));
  assert.ok(/<title>(.*)<\/title>/.exec(app)![1].length <= TITLE && /name="description" content="([^"]*)"/.exec(app)![1].length <= SAYS);
});

test("a building's page shows its picture, to a chat too; a topic's page has none", () => {
  const ms = page("/buildings/ms/"), food = page("/food/");
  assert.ok(ms.includes('<img src="/share/MS.jpg"') && ms.includes('og:image" content="https://uofcmap.com/share/MS.jpg"'));
  assert.ok(!food.includes('src="/share/') && food.includes('og:image" content="https://uofcmap.com/og.jpg"'));
});

test("food lists every place once under its building, Mac Hall first, and links each to its own spot", () => {
  const parts = (h: string) => h.split(/<h2 id="(?:chains|other)">/), [mac, , other] = parts(page("/food/")), links = (h: string) => [...h.matchAll(/href="(\/\?place=[^"]+)"/g)].map((m) => m[1]);
  const cafe = (name: string, floorId: string, room: string | null = null) => ({ id: floorId, name, kind: "cafe", b: floorId.split("/")[0], floorId, room, x: 0, z: 0, precision: "room" }) as Place;
  const [some, chains] = parts(html(foodPage({ ...places, places: [cafe("Starbucks", "MSC/F01", "176B"), cafe("Good Earth Coffeehouse", "TFDL/F01"), cafe("Good Earth Coffeehouse", "ICT/F01")] }, buildings)));
  assert.match(some, /<h3>Floor 1<\/h3>.*>Starbucks<\/a><\/b><span><\/span><i>Coffee, MSC 176B<\/i>/);
  assert.match(chains, /Good Earth Coffeehouse<\/b><span>.*>TFDL<\/a>.*>ICT<\/a>/);
  assert.equal(new Set(links(mac + other)).size, places.places.filter((p: { kind: string }) => p.kind === "food" || p.kind === "cafe").length);
});

test("study spots of one kind on a floor share a row that keeps every room and seat count", () => {
  const spot = (name: string, room: string | null, seats?: number, NOTES = ""): Place => ({ id: name, name, kind: "study", b: "MH", floorId: "MH/F02", room, x: 0, z: 0, precision: "room", attrs: { CAPACITY: seats, NOTES } } as Place);
  const h = spotRows([spot("Hallway", "250Z", 8), spot("Hallway", null, 14), spot("Hallway", "260Z"), spot("Study area (MH 215)", "215", 50, "Non Study Space / Short Use Only")]);
  assert.ok(h.includes("<b>Hallway</b><span>3 spots: room 250Z (8 seats), 14 seats, room 260Z</span><i>22 seats</i>"), h);
  assert.ok(h.includes("<b>Study area</b><span>Room 215. For short use, not a study space</span><i>50 seats</i>"), h);
  // no room of the real list is lost
  const study = page("/study/");
  for (const p of places.places.filter((p: Place) => p.kind === "study" && p.room)) assert.ok(study.split(`id="${p.b}"`)[1].split("</details>")[0].match(new RegExp(`[Rr]oom ${p.room}\\b`)), `${p.b} ${p.room}`);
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

test("the parking page opens with each price of the most common hourly and flat rate", () => {
  const { lead } = parkingPage(read("parking.json"), read("amenities.json"));
  assert.match(lead, /<b>\$[\d.]+<\/b><span>an hour, hourly lots<.*<b>\$[\d.]+<\/b><span>a day at most, hourly lots<.*<b>\$[\d.]+<\/b><span>a day, Lot .*<b>\$[\d.]+<\/b><span>a day after 5 p\.m\. and on weekends, Lot /);
});

test("parking lots group by use and rate, most lots first, and a lot the rates page leaves out goes by the university's map", () => {
  const kind = (id: string, rate: string) => ({ id, label: id, detail: id, public: "always", rate });
  const lots = [["A", [kind("flat", "$1")]], ["B", [kind("flat", "$2"), kind("permit", "$9")]], ["C", [kind("flat", "$2")]], ["D", [], "Public - Day Rate"], ["E", []]]
    .map(([name, kinds, DETAILS]) => ({ name, kinds, attrs: { DETAILS } })) as unknown as Parameters<typeof byUse>[0];
  assert.deepEqual(byUse(lots).map((g) => [g.use.label, g.use.public, g.rates.map(([rate, ls]) => `${rate} ${ls.map((l) => l.name)}`)]), [
    ["flat", "always", ["$2 B,C", "$1 A"]], ["permit", "always", ["$9 B"]], ["Public - Day Rate", "always", ["null D"]], ["Use not known", "no", ["null E"]]]);
});

test("a term's sentence leaves out what the Registrar's page does not print", () => {
  const a = { ...read("academic_dates.json"), breaks: [{ from: "2026-11-08", to: "2026-11-14", name: "Term break" }] };
  assert.equal(termSay(a, { name: "Fall 2026", classes: ["2026-09-01", "2026-12-04"], exams: ["2026-12-08", "2026-12-18"] }), "Fall 2026: classes Sep 1-Dec 4, reading week Nov 8-14, exams Dec 8-18.");
  assert.equal(termSay(a, { name: "Spring 2027", classes: ["2027-05-03", null], exams: ["2027-06-18", "2027-06-22"] }), "Spring 2027: classes start May 3, exams Jun 18-22.");
});

test("text from a source cannot open a tag or close the JSON-LD", () => {
  const h = html(buildingPage({ id: "X", name: '</script><img src=x onerror="1">', floors: [], rooms: {} }, facts, rooms, places));
  assert.ok(!h.includes("<img src=x") && h.match(/<\/script>/g)!.length === 2);
});

test("the sitemap and llms.txt list every page", () => {
  for (const p of pages) assert.ok(sitemap(pages).includes(`<loc>https://uofcmap.com${p.path}</loc>`) && llms(pages).includes(`(https://uofcmap.com${p.path})`), p.path);
});
