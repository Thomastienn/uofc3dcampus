import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import chart from "../../../data/event_rooms.json" with { type: "json" };
import type { Places } from "../map/places/places.ts";
import { findRoom, sameRoom, whereIs } from "./place.ts";

const campus = JSON.parse(readFileSync(new URL("../../../data/campus.json", import.meta.url), "utf8")) as { buildings: { id: string; names: string[] }[] };
const buildings = campus.buildings.map((b) => ({ id: b.id, name: b.names[0] ?? b.id })); // as campus/load.ts names them
/** A place in short: "ICT 122", "MTH", "online", "none", "other: The Den", "off: Indigo Room". */
const read = (text: string, tags: string[] = []) => {
  const w = whereIs(text, tags, buildings);
  return w.kind === "building" ? [w.b, ...w.rooms].join(" ") : w.kind === "other" ? `${w.off ? "off" : "other"}: ${w.names[0]}` : w.kind;
};

// texts as clubs typed them in the feeds, 2026-12
const CASES: [string, string][] = [
  ["ICT 122", "ICT 122"],
  ["HNSC 336", "HNSC 336"],
  ["HNSC 124A", "HNSC 124A"],
  ["MTH 145", "MTH 145"],
  ["MTH 305 - ViewPoint", "MTH 305"],
  ["Main Campus - MS 461 (Math Lounge)", "MS 461"],
  ["HQ - ENA03", "ENA 03"],
  ["Electronics Makerspace - ENG 29", "ENG 29"],
  ["Esports - ENA04", "ENA 04"],
  ["CNC Shop - ENC 06", "ENC 06"],
  ["Meet in ENC 09", "ENC 09"],
  ["Virtual Reality Lab - ICT 224", "ICT 224"],
  ["Hunter Student Commons 128", "HNSC 128"],
  ["Scurfield Hall 310", "SH 310"],
  ["Biological Sciences Building, Room 249", "BI 249"],
  ["Engineering Block G, Room 224", "ENG 224"],
  ["Kinesiology Atrium", "KNB 146C"],
  ["Jack Simpson Gym", "KNB 60"],
  ["UC Red Gym", "KNA 110"],
  ["UCalgary Aquatic Centre", "KNA"],
  ["Eckhardt-Gramatté Hall", "RC"],
  ["University Theatre", "CHG"],
  ["Reeve Theatre", "RT"],
  ["Matthews Theatre", "CHF 101"],
  ["Olympic Oval", "OO"],
  ["Mathison Hall", "MTH"],
  ["Mathison Hall 2nd Floor", "MTH"],
  ["Mathison Hall, 215 Haskayne Pl NW, Calgary, AB T2M 4G4, Canada", "MTH"],
  ["Hunter Student Commons, 460 Campus Ln NW, Calgary, AB T2N 1N4, Canada", "HNSC"],
  ["Science A, 731 Campus Pl NW, Calgary, AB T2N 1N4, Canada", "SA"],
  ["North Courtyard: MSC", "MSC 249E"],
  ["North Courtyard, Mac Hall", "MSC 249E"],
  ["South Courtyard, Mac Hall", "MSC 249C"],
  ["Council Chambers: MSC", "MSC 280"],
  ["That Empty Space: TES", "MH 135"],
  ["TES", "MH 135"],
  ["MacEwan Hall", "MH"],
  ["MacEwan Hall: A", "MH 104"],
  ["MacEwan Hall: B", "MH 102"],
  ["MacEwan Hall: Foyer", "MH 101Z"],
  ["MacEwan Ballroom", "MH 301"],
  ["Mac Hall Ballroom", "MH 301"],
  ["Mac Hall a great party", "MH"],
  ["Cassio", "MH 228 230"],
  ["Cassio A/B in MacEwan Hall", "MH 228 230"],
  ["Cassio B", "MH 230"],
  ["Guildenstern", "MH 237"],
  ["Hamlet, Reeve Theatre", "RT"],
  ["The Den/Black Lounge", "MH 101"],
  ["Shirley Annastasia Robertson Lounge", "MH 250"],
  ["MacEwan Student Centre", "MSC"],
  ["Firmitas B in the Vitruvian Space in the Dining Centre", "DC"],
  ["Online", "online"],
  ["Virtual Space, Online", "online"],
  ["", "none"],
  ["University of Calgary", "none"],
  ["That Empty Space", "MH 135"],
  ["Kampus Brewing", "other: Kampus Brewing"],
  ["Cassio AB", "MH 228 230"],
  ["Red Paperclip (near Olympic Oval)", "other: Red Paperclip"],
  ["The Den, 2500 University Dr NW, Calgary, AB T2N 1N4, Canada", "MH 101"],
  ["Council Chambers, 800 Macleod Trail SE, Calgary", "off: Council Chambers"],
  ["Indigo Room, Alt Hotel, University District", "off: Indigo Room"],
  ["The Banquet (University District), 3953 Univ Ave NW #220, Calgary, AB T3B 6K3, Canada", "off: The Banquet"],
];
for (const [text, want] of CASES) test(`"${text}" is ${want}`, () => assert.equal(read(text), want));

test("the feed's own Off-Campus mark counts, but not over a campus building", () => {
  assert.equal(read("Camp Evergreen", ["Off-Campus"]), "off: Camp Evergreen");
  assert.equal(read("ICT 122", ["Off-Campus"]), "ICT 122");
  assert.equal(read("Bella Concert Hall", ["Music", "Off-Campus"]), "off: Bella Concert Hall");
});

test("a room the event centre lets keeps the centre's name, by which its card is found", () => {
  assert.deepEqual(whereIs("The Black Lounge", [], buildings), { kind: "building", b: "MH", rooms: ["211"], name: "Black Lounge" });
  const { places, credits } = JSON.parse(readFileSync(new URL("../../../data/places.json", import.meta.url), "utf8")) as Places, bare = (n: string) => n.replace(/^The /, "");
  // a refresh reads the chart first, and the places may fail
  if (credits.some((c) => c.what === chart.credits[0].what && c.read === chart.credits[0].read)) for (const r of chart.rooms) if (Object.keys(r.seats).length) assert.ok(places.some((p) => p.holds && p.b === r.b && bare(p.name) === bare(r.name)), r.name);
});

test("a time or a street number is not a room", () => {
  assert.equal(read("Mathison Hall 5:30 pm"), "MTH");
  assert.deepEqual(whereIs("1234 4 St 220, Calgary", [], buildings), { kind: "other", names: [], off: true });
});

test("basement numbers match however many zeros the plans write", () => {
  assert.ok(sameRoom("03", "3") && sameRoom("124a", "124A") && !sameRoom("30", "3"));
});

test("a room is found by its exact number, however many zeros the plans write", () => {
  const spot = (room: string) => ({ b: "ST", bName: "", f: "", level: "", room });
  const search = (q: string) => ["27A", "27", "010", "239Z"].filter((r) => r.startsWith(q.split(" ")[1])).map(spot);
  assert.equal(findRoom(search, "ST", "27")?.room, "27");
  assert.equal(findRoom(search, "ST", "10")?.room, "010");
  assert.equal(findRoom(search, "ST", "239"), undefined);
});
