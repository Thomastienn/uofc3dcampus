import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { buildingAccess, contacts, details, factOf, heightLimit, metres, offer, osmWeek, searchWords, shownHours, spotRow, type OsmFact, type OsmFacts } from "./osmFacts.ts";

const file = JSON.parse(readFileSync(new URL("../../../../data/osm_facts.json", import.meta.url), "utf8")) as OsmFacts;
const fact = (tags: Record<string, string>, more: Partial<OsmFact> = {}): OsmFact => ({ osm: "n1", tags, edited: "2026-09-18", ...more });

test("a better source's hours win; without one OSM's show", () => {
  const f = fact({ opening_hours: "Mo-Fr 10:00-19:00" });
  assert.equal(shownHours(f, { own: true, building: true }), undefined);
  assert.equal(shownHours(f, { own: false, building: true }), "Mo-Fr 10:00-19:00", "the building's hours are not the counter's");
  const oval = fact({ building: "yes", opening_hours: "Mo-Su 07:30-22:00" });
  assert.equal(shownHours(oval, { own: false, building: true }), undefined, "the building itself: Campus Security lists it");
  assert.match(spotRow(f, "Umi", false, true)!.note!, /better source/);
});

test("opening hours: days, lists, holidays; anything more is left as written", () => {
  assert.deepEqual(osmWeek("Mo-Th,Sa 10:00-19:00; PH,Fr off; Su 11:00-18:00"),
    { week: ["11:00–18:00", "10:00–19:00", "10:00–19:00", "10:00–19:00", "10:00–19:00", "Closed", "10:00–19:00"], holidays: "Closed" });
  assert.equal(osmWeek("Mo-We 11:30-20:00, Th-Fr 11:30-22:00")!.week[4], "11:30–22:00");
  assert.equal(osmWeek("Mo-Fr 09:00-17:00")!.week[0], "Not listed", "unknown stays unknown");
  assert.equal(osmWeek("Tu-Fr 10:00-13:00,14:00-18:00")!.week[2], "10:00–13:00, 14:00–18:00");
  assert.equal(osmWeek("24/7")!.week[3], "Open 24 hours");
  assert.equal(osmWeek('May-Jun 01:00-23:00 off "closed"'), null);
});

test("a place in plain words", () => {
  const t = { cuisine: "coffee_shop;sandwich", "diet:vegan": "yes", "diet:halal": "yes", takeaway: "yes", access: "customers", "payment:cash": "no", phone: "+1 403 202 9233", website: "javascript:alert(1)" };
  assert.equal(offer(t), "Coffee shop, sandwich · Vegan, halal options · Takeout");
  assert.equal(offer({ amenity: "cafe", cuisine: "coffee_shop", takeaway: "yes" }), "Takeout", "its card says Café already");
  assert.deepEqual(details(t), [["Who may use it", "Customers only"], ["Not accepted", "Cash"]]);
  assert.deepEqual(contacts(t), [["+1 403 202 9233", "tel:+14032029233"]], "no link that is not a web address");
  assert.ok(searchWords(t).includes("vegan"));
  assert.deepEqual(["pub", "pharmacy", "cafe"].map((amenity) => searchWords({ amenity })), [["pub bar beer"], ["drugstore"], []], "a kind our own places do not have");
});

test("height signs: the lowest, rounded down", () => {
  assert.ok(Math.abs(metres("6'6\"")! - 1.9812) < 1e-9);
  assert.deepEqual([metres("2"), metres("2.5 m"), metres("default"), metres()], [2, 2.5, null, null]);
  assert.equal(heightLimit([fact({ maxheight: "6'8\"" }), fact({ maxheight: "2" }), fact({})]), "2.00 m (6′6″)");
  assert.equal(heightLimit([fact({ maxheight: "6'6\"" })]), "1.98 m (6′6″)");
  for (const [lot, signs] of Object.entries(file.lots)) assert.match(heightLimit(signs) ?? "no sign", /^\d\.\d\d m \(\d+′\d+″\)$|^no sign$/, lot);
  assert.equal(heightLimit(undefined), null);
});

test("a washroom by its room, and a building's washrooms no room was given", () => {
  const o: OsmFacts = { formatVersion: 1, fetched: "", places: {}, lots: {}, washrooms: { "MSC 487W": fact({ wheelchair: "yes", changing_table: "yes" }) },
    buildings: { MSC: { washrooms: [fact({ wheelchair: "yes" }), fact({ wheelchair: "yes" }), fact({ "level:ref": "2", changing_table: "no" }), fact({ male: "yes" })], elevators: [fact({ wheelchair: "yes" }), fact({})] } } };
  assert.equal(factOf(o, { b: "MSC", bName: "", f: "MSC/F04", level: "04", room: "487W" })?.tags.changing_table, "yes");
  assert.deepEqual(buildingAccess(o, "MSC").lines, ["2 elevators mapped, 1 marked wheelchair accessible", "Washroom 487W: wheelchair accessible, changing table",
    "2 washrooms, floor not known: wheelchair accessible", "Washroom on floor 2, room not known: no changing table"]);
  assert.deepEqual(buildingAccess(o, "MSC").short.slice(0, 1), ["2 elevators"]);
  assert.deepEqual(buildingAccess(o, "MS").lines, []);
});
