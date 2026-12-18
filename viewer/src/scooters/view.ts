// What the map and the card say about the scooter answer (live.ts): ages, the feed lines, which vehicles still count. Pure.
import { latLonToWorld } from "../campus/model.ts";
import { stacks } from "../map/places/shown.ts";
import { STALE_S } from "./feeds.ts";
import type { FeedState, Kind, Scooters, State, Vehicle } from "./read.ts";

/** An /api/scooters answer; now: the Worker's clock (ms) when it answered, got: this page's clock when it arrived. */
export interface Answer extends Scooters { now: number; got: number }

/** Seconds since `epoch` (s since 1970). Both ends come from the Worker's clock, plus the time since the answer came, so a phone with a wrong clock is not wrong here. */
export const ageOf = (a: Answer, epoch: number, at = Date.now()) => Math.max(0, (a.now - epoch * 1000 + (at - a.got)) / 1000);
export const ago = (s: number) => (s < 60 ? "under a minute ago" : s < 3600 ? `${Math.floor(s / 60)} min ago` : `${Math.floor(s / 3600)} h ago`);

/** A feed's state as of `at`: an answer that was fresh when it came is stale once it is older than STALE_S. */
export const stateOf = (f: FeedState, a: Answer, at = Date.now()): State => (f.state === "ok" && f.updated && ageOf(a, f.updated, at) > STALE_S ? "stale" : f.state);

/** The vehicles of the feeds that are fresh now. */
export const usable = (a: Answer, at = Date.now()) => a.vehicles.filter((v) => a.feeds.some((f) => f.op === v.op && stateOf(f, a, at) === "ok"));

/** One feed in a line: what it lists and how old it is, or why nothing from it is shown. */
export function feedLine(f: FeedState, a: Answer, at = Date.now()): string {
  const when = f.updated ? `updated ${ago(ageOf(a, f.updated, at))}` : "";
  switch (stateOf(f, a, at)) {
    case "down": return "its feed did not answer";
    case "stale": return f.updated ? `its feed is out of date (${when}), so none are shown` : "its feed gives no update time, so none are shown";
    default: return [f.count ? `${f.count} listed near campus` : "none listed right now", when].filter(Boolean).join(" · ");
  }
}

/** Whether the layer is drawn: its switch on, and not over floor plans, which a marker out in the street would cover. */
export const showing = (s: { labels: { scooter: boolean }; floor: unknown; explore: unknown }) => s.labels.scooter && !s.floor && !s.explore;

/** The note over the map: only when no vehicle shows, or a feed's are left out, so a quiet map is never read as an empty street. */
export function note(a: Answer | null, tried: boolean, at = Date.now()): string | null {
  if (!a) return tried ? "The scooter feeds did not answer, so we do not know what is near campus." : "Reading the scooter feeds…";
  const line = (f: FeedState) => `${f.name}: ${feedLine(f, a, at)}.`, left = a.feeds.filter((f) => stateOf(f, a, at) !== "ok");
  if (usable(a, at).length) return left.length ? left.map(line).join(" ") : null;
  const head = left.length ? "No shared scooters or e-bikes shown near campus." : "No shared scooters or e-bikes listed near campus right now.";
  return [head, ...a.feeds.map(line)].join(" ");
}

/** The same vehicle in the next answer: it has no id here, so one that has not moved is told by where it is. */
export const same = (a: Vehicle, b: Vehicle) => a.op === b.op && a.lat === b.lat && a.lon === b.lon;

export const km = (m: number) => `${m < 10e3 ? (m / 1e3).toFixed(1) : Math.round(m / 1e3)} km`;
export const kindName = (k: Kind) => (k === "e-bike" ? "e-bike" : "scooter");

/** Vehicles that stand within a few metres of each other, as one spot of the map: stacked at a rack, they would hide each other. */
export const spots = (vs: Vehicle[], within = 3): Vehicle[][] => stacks(vs.map((v) => { const [x, z] = latLonToWorld(v.lat, v.lon); return { x, z }; }), within).map((g) => g.map((i) => vs[i]));

/** What the latest answer lists at the spot tapped earlier; gone: its feeds are fresh and list none of it there; unknown: a feed is down or too old to say. */
export function spotNow(picked: Vehicle[], a: Answer | null, at = Date.now()): Vehicle[] | "gone" | "unknown" {
  if (!a) return "unknown";
  const spot = spots(usable(a, at)).find((vs) => vs.some((v) => picked.some((p) => same(p, v))));
  return spot ?? (picked.every((p) => a.feeds.some((f) => f.op === p.op && stateOf(f, a, at) === "ok")) ? "gone" : "unknown");
}
