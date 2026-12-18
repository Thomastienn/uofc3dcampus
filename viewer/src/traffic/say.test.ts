import assert from "node:assert/strict";
import { test } from "node:test";
import { isListed, itemsOf, same, type RoadState } from "./live.ts";
import type { Camera, Detour, Incident, Roads } from "./read.ts";
import { ago, reported, span, summary, trouble, when } from "./say.ts";

const MIN = 60e3, NOW = Date.parse("2026-12-15T07:30:00Z"); // 1:30 a.m. in Calgary
const incident: Incident = { what: "A at B", detail: "Stalled vehicle.", lat: 51.08, lon: -114.13, start: NOW - 70 * MIN, updated: NOW - 5 * MIN, quadrant: "NW", count: 1 };
const detour: Detour = { what: "C St", detail: "Closed.", lat: 51.08, lon: -114.12, start: NOW - 1440 * MIN, end: NOW + 60 * MIN };
const camera: Camera = { id: "loc16", url: "https://trafficcam.calgary.ca/loc16.jpg", name: "D / E", label: "Camera 17", lat: 51.07, lon: -114.11, quadrant: "NW" };
const data = (d: Partial<Roads> = {}): Roads => ({ at: NOW, incidents: [incident], detours: [], cameras: [camera, { ...camera, id: "loc17" }], failed: [], ...d });
const state = (d: Roads | null, s: Partial<RoadState> = {}): RoadState => ({ data: d, tried: true, failed: false, ...s });
/** Node writes "a.m." and its space in more than one way. */
const plain = (s: string) => s.replace(/[\u00a0\u202f]/g, " ");

test("times are Calgary's clock, with the day when it is not today", () => {
  assert.match(plain(when(NOW, NOW)), /^1:30 a\.m\.$/);
  assert.match(plain(when(NOW - 120 * MIN, NOW)), /^Dec 14, 11:30 p\.m\.$/);
  assert.deepEqual([0, 12, 190, 3000].map((m) => ago(NOW - m * MIN, NOW)), ["just now", "12 min ago", "3 h ago", "2 days ago"]);
});

test("an incident says when it was reported and changed; a detour whether it is on", () => {
  assert.match(plain(reported(incident, NOW)), /^Reported 12:20 a\.m\. \(1 h ago\), updated 1:25 a\.m\. \(5 min ago\)$/);
  assert.doesNotMatch(reported({ ...incident, updated: incident.start }, NOW), /updated/);
  assert.match(plain(span(detour, NOW)), /^On now, until 2:30 a\.m\.$/);
  assert.match(plain(span({ ...detour, start: NOW + 30 * MIN }, NOW)), /^Starts 2:00 a\.m\., until 2:30 a\.m\.$/);
  assert.match(plain(span({ ...detour, end: NOW - 30 * MIN }, NOW)), /^Ended 1:00 a\.m\.$/);
});

test("an empty list that answered reads as none; one that did not answer is unknown, never none", () => {
  const all = summary(state(data()));
  assert.match(all, /^As of .*: 1 incident, no detours, 2 cameras within 3 km of campus\.$/);
  assert.equal(trouble(state(data())), "");
  const lost = summary(state(data({ failed: ["detours"] })));
  assert.match(lost, /: 1 incident, 2 cameras within/);
  assert.match(lost, /Detours are unknown: the City's list did not answer\.$/);
  assert.doesNotMatch(lost, /no detours/);
  assert.equal(trouble(state(data({ failed: ["incidents", "detours"] }))), "Incidents and detours are unknown: the City's lists did not answer.");
});

test("no answer at all is said, and not before a read has ended; a failed later read gives the age of what shows", () => {
  assert.equal(summary(state(null, { tried: false })), "Loading…");
  assert.equal(trouble(state(null, { tried: false })), "");
  assert.match(summary(state(null, { failed: true })), /^Road conditions are unknown: the City of Calgary's data could not be read/);
  assert.match(trouble(state(data(), { failed: true })), /could not be read just now: road conditions are from .* and may have changed\.$/);
});

test("a picked item is found again in the next read though its words changed, and is missed once the City drops it", () => {
  const [, , pick] = itemsOf(data());
  const next = data({ at: NOW + 2 * MIN, incidents: [{ ...incident, detail: "Cleared.", updated: NOW }] });
  assert.equal(pick.kind, "incident");
  assert.ok(itemsOf(next).some((p) => same(p, pick) && p.at === next.at));
  assert.ok(isListed(next, pick));
  assert.ok(!isListed(data({ incidents: [] }), pick));
});
