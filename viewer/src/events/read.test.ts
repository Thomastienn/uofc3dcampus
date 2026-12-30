import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { plain, readHub, readIcs, readTribe } from "./read.ts";

const ics = (...events: string[]) => ["BEGIN:VCALENDAR", ...events.map((e) => `BEGIN:VEVENT\r\n${e}\r\nEND:VEVENT`), "END:VCALENDAR"].join("\r\n");

test("an iCalendar event: folded lines, escapes, categories, the host it names, and no people", () => {
  const [e] = readIcs(ics([
    "SUMMARY:Board Games\\, Snacks &amp; a very lo", " ng name", "DTSTART:20261212T000000Z", "DTEND:20261212T020000Z",
    "LOCATION;ALTREP=\"https://x.ca/a:b\":ICT 122", "X-HOSTS:Chess Club", "CATEGORIES:Social", "CATEGORIES:Arts", "URL:https://x.ca/event/1",
    "ORGANIZER;CN=Jane Doe:MAILTO:jane@ucalgary.ca", "DESCRIPTION:Ask jane@ucalgary.ca",
  ].join("\r\n")), "A club");
  assert.deepEqual(e, {
    title: "Board Games, Snacks & a very long name", host: "Chess Club", start: Date.UTC(2026, 11, 12, 0), end: Date.UTC(2026, 11, 12, 2),
    place: "ICT 122", url: "https://x.ca/event/1", tags: ["Social", "Arts"],
  });
  assert.equal(readIcs(ics("SUMMARY:Talk by jane@ucalgary.ca\r\nDTSTART:20261212T000000Z"), "A club")[0].title, "Talk by");
});

test("iCalendar dates: all day, a time with no zone is Calgary's, no end", () => {
  const [day, local, odd] = readIcs(ics("SUMMARY:Fair\r\nDTSTART;VALUE=DATE:20261212\r\nDTEND;VALUE=DATE:20261214", "SUMMARY:Talk\r\nDTSTART;TZID=America/Edmonton:20261212T170000", "SUMMARY:Odd\r\nDTSTART:soon"), "A club");
  assert.equal(day.allDay, true);
  assert.deepEqual([day.start, day.end], [Date.UTC(2026, 11, 12, 6), Date.UTC(2026, 11, 14, 6)]);
  assert.deepEqual([local.start, local.end], [Date.UTC(2026, 11, 12, 23), Date.UTC(2026, 11, 12, 23)]);
  assert.equal(odd, undefined);
});

test("private and cancelled entries are left out, unsafe links dropped, a meeting link is Online", () => {
  const at = "DTSTART:20261212T000000Z";
  const got = readIcs(ics(`SUMMARY:Busy\r\n${at}`, `SUMMARY:Off\r\nSTATUS:CANCELLED\r\n${at}`, `SUMMARY:Bad\r\nURL:javascript:alert(1)\r\n${at}`, `SUMMARY:Call\r\nLOCATION:https://zoom.us/j/1?pwd=2\r\nDESCRIPTION:At https://luma.com/abc-1 now\r\n${at}`), "A club");
  assert.deepEqual(got.map((e) => [e.title, e.url, e.place]), [["Bad", "", ""], ["Call", "https://luma.com/abc-1", "Online"]]);
});

test("an answer that is not a calendar throws, so the last good events stay", () => {
  assert.throws(() => readIcs("<html>Sign in</html>", "A club"));
  assert.throws(() => readTribe('{"code":"rest_no_route"}', "SU"));
  assert.deepEqual(readIcs(ics(), "A club"), []);
});

test("The Events Calendar's JSON: UTC times, an all-day end at midnight, odd fields", () => {
  const got = readTribe(JSON.stringify({ events: [
    { title: "Cinemania &#8211; Free", url: "https://su.ca/e", utc_start_date: "2026-12-12 01:00:00", utc_end_date: "2026-12-12 03:00:00", venue: { venue: "That Empty Space" }, categories: [{ name: "Film" }] },
    { title: "Closed", all_day: true, utc_start_date: "2026-12-12 06:00:00", utc_end_date: "2026-12-13 05:59:59", venue: [], is_virtual: true, url: "javascript:1" },
    { title: 3, utc_start_date: null },
  ] }), "SU");
  assert.deepEqual(got, [
    { title: "Cinemania – Free", host: "SU", start: Date.UTC(2026, 11, 12, 1), end: Date.UTC(2026, 11, 12, 3), place: "That Empty Space", url: "https://su.ca/e", tags: ["Film"] },
    { title: "Closed", host: "SU", start: Date.UTC(2026, 11, 12, 6), end: Date.UTC(2026, 11, 13, 6), allDay: true, place: "Online", url: "", tags: [] },
  ]);
});

const HUB = readFileSync(new URL("hub.fixture.json", import.meta.url), "utf8"); // cut from the real answer, 2026-12-30

test("ClubHub's JSON: perks as listed, no description, and the title, start, host and page its calendar file gave, so old links open", () => {
  const got = readHub(HUB, "A club");
  assert.deepEqual(got.map((e) => e.perks), [["food"], ["food"], ["food"], ["food"], ["credit", "food", "stuff"], ["credit"], ["stuff"]]);
  const [file] = readIcs(ics([
    "CATEGORIES:Social", "CATEGORIES:On-Campus", "CATEGORIES:Socializing", "CATEGORIES:Contest", "DTSTART:20270115T213000Z", "DTEND:20270115T230000Z",
    "LOCATION:Geography Collections Room (ES 457)", "SUMMARY:GeoGuessr Night!", "URL:https://suuofc.campuslabs.ca/engage/event/339436", "X-HOSTS:Urban Calgary Students' Association",
  ].join("\r\n")), "A club");
  assert.deepEqual(got[3], { ...file, perks: ["food"] });
});

test("ClubHub's JSON: only approved public events, emails out, odd fields left out; none that reads throws", () => {
  const one = JSON.parse(HUB).value[5], read = (...es: object[]) => readHub(JSON.stringify({ value: es.map((e) => ({ ...one, ...e })) }), "A club");
  assert.equal(read({}, { status: "Submitted" }, { visibility: "Institution" }, { startsOn: "soon" }, { name: null }).length, 1);
  const [e] = read({ id: "1/../x", name: "Ask jane@ucalgary.ca", organizationName: null, location: "https://zoom.us/j/1", categoryNames: null, benefitNames: ["Free Parking", 3] });
  assert.deepEqual([e.title, e.host, e.place, e.url, e.tags, "perks" in e], ["Ask", "A club", "Online", "", ["Fundraising"], false]);
  for (const bad of ["<html>Sign in</html>", "{}", '{"value":[]}', '{"value":[{"title":"x"}]}']) assert.throws(() => readHub(bad, "A club"), bad);
});

test("iCalendar times in another zone are moved to theirs; a zone not known is read as Calgary's", () => {
  const at = (zone: string) => readIcs(ics(`SUMMARY:Talk\r\nDTSTART;TZID=${zone}:20270712T170000`), "A club")[0].start;
  assert.equal(at("America/Toronto"), Date.UTC(2027, 6, 12, 21));
  assert.equal(at('"Europe/London"'), Date.UTC(2027, 6, 12, 16));
  for (const zone of ["America/Edmonton", "Canada/Mountain", "Mountain Standard Time"]) assert.equal(at(zone), Date.UTC(2027, 6, 12, 23), zone);
});

test("plain: emails go, and a long text with no spaces does not stall", () => {
  assert.equal(plain("ask mailto:a@b.ca, <c.d@e.ca> or f@g@h.ca now", 200), "ask , <> or f@ now");
  const from = performance.now();
  plain("a".repeat(100_000), 200);
  assert.ok(performance.now() - from < 1000); // 4 s when each letter started a search of its own
});
