import assert from "node:assert/strict";
import { test } from "node:test";
import type { PoiRef } from "../ui/store.ts";
import type { LiveTrip, Transit } from "./read.ts";
import { busStop, clock, departures, departuresRow, lateness, stopAlerts, titled } from "./stop.ts";

const NOW = Date.UTC(2026, 11, 18, 4, 50) / 1000; // 22:50 in Calgary
const trip = (id: string, stops: LiveTrip["stops"], o: Partial<LiveTrip> = {}): LiveTrip => ({ id, route: "9", headsign: "DALHOUSIE STATION", shape: "1", on: NOW, off: NOW, stops, ...o });
const alert = (id: string, routes: string[], stops: string[]) => ({ id, effect: "DETOUR", routes, stops, text: "x" });
const d = {
  at: NOW * 1000, feeds: { vehicles: NOW - 20, trips: NOW - 60, alerts: NOW }, source: { url: "https://data.calgary.ca/d/am7c-qe3u", schedule: { fetched: "2026-12-15" } },
  trips: [
    trip("later", [["5408", NOW + 900, NOW + 900, null]]),
    trip("soon", [["5408", NOW + 100, NOW + 130, 130], ["5409", NOW + 200, NOW + 200, 60]], { route: "20" }),
    trip("gone", [["5408", NOW - 100, NOW - 60, 0]]),
    trip("ends here", [["5409", NOW, NOW, 0], ["5408", NOW + 300, NOW + 300, 0]], { ends: true }),
  ],
  alerts: [alert("route", ["9", "77"], ["1"]), alert("other", ["77"], ["1"]), alert("stop", ["77"], ["5408"])],
} as unknown as Transit;
const stop = { ids: ["5408"], routes: ["9", "20"] };

test("departures: soonest first, live or scheduled, without buses gone or ending there", () => {
  assert.deepEqual(departures(d, stop, NOW).map((x) => [x.route, x.to, x.at - NOW, x.late]), [["20", "Dalhousie Station", 130, 130], ["9", "Dalhousie Station", 900, null]]);
});

test("departures: a stop without a prediction on a trip that has some is estimated, not the timetable's", () => {
  const t = { ...d, trips: [trip("part", [["5407", NOW, NOW, 60], ["5408", NOW + 60, NOW + 60, null]]), trip("none", [["5408", NOW + 90, NOW + 90, null]])] };
  assert.deepEqual(departures(t, stop, NOW).map((x) => [x.trip, x.late, x.moved]), [["part", null, true], ["none", null, false]]);
});

test("alerts: the stop's own first, then its routes'", () => {
  assert.deepEqual(stopAlerts(d, stop).map((a) => [a.id, a.here, a.on]), [["stop", true, []], ["route", false, ["9"]]]);
});

test("busStop: a stop with an id, inside the circle the schedule covers", () => {
  const p = (o: Partial<PoiRef>): PoiRef => ({ kind: "stop", name: "x", sub: "", x: 0, z: 0, stop, ...o });
  assert.equal(busStop(p({})), stop);
  assert.equal(busStop(p({ x: 1501 })), undefined);
  assert.equal(busStop(p({ stop: undefined })), undefined);
});

test("words", () => {
  assert.deepEqual([130, -70, 20, -20].map(lateness), ["2 min late", "1 min early", "on time", "on time"]);
  assert.deepEqual(["NORTHMOUNT DR N", "MADELEINE D'HOUET DALHOUSIE", "MAX ORANGE BRENTWOOD", "UNIVERSITY OF CALGARY"].map(titled), ["Northmount Dr N", "Madeleine D'Houet Dalhousie", "MAX Orange Brentwood", "University of Calgary"]);
  assert.equal(clock(NOW), "22:50");
  assert.equal(departuresRow(d).date, "read today 22:49, timetable of 2026-12-15");
});
