// The university's car parks (data/parking.json, scripts/fetch_parking.py): who may park in each, what it costs and how
// many stalls it has, as the university's pages and OSM give them. On the map and in search they take the place of OSM's
// own markers for the same lots. Pure but for loadParking, so it can be tested.
import type { Marks } from "../ground/osmGround.ts";
import { addCredits, ui, type PoiRef } from "../../ui/store.ts";
import type { Credit } from "./amenities.ts";

/** One way a lot is used. public: a driver with no permit may park there "always", "later" (weekdays from
 *  Parking.publicAfter, weekends and holidays) or "no" (permit only). rate: as the Parking Rates page prices it; null: not listed there. */
export interface LotKind { id: string; label: string; detail: string; public: "always" | "later" | "no"; rate: string | null }
/** name: the university's ("Lot 10", "NOR"); label: what a code stands for ("North Oval"). stalls: OSM's count, or an
 *  estimate from the lot's area (basis). seen: the cars counted on the aerial photo of data/parking_seen.json; null when not counted.
 *  photos: cars counted on each year's photo (Parking.photos); summer: their median over summer weekdays since COVID, null without one.
 *  attrs: its row of the university's map layer, whose DETAILS may say a kind the pages do not. */
export interface Lot {
  name: string; label: string | null; x: number; z: number; kinds: LotKind[];
  stalls: { n: number; basis: "osm" | "estimate"; accessible?: number } | null; seen?: { cars: number } | null;
  photos?: Record<string, number>; summer?: { cars: number; years: string[] } | null;
  attrs: { DETAILS?: string | null } | null; osm: { id?: string; tags: { name?: string } }[];
}
/** One year's aerial photo. day: the day it was flown over campus, null when not known (guess then says which it likely was in why).
 *  when: the kind of day; only "term" is during classes. */
export interface Photo { year: string; day: string | null; when: "term" | "summer" | "weekend" | "holiday" | "closed"; why: string; guess: boolean }
/** checked: the day the pages were read; publicAfter: the hour "later" lots open to everyone on a weekday. */
export interface Parking {
  formatVersion: 1; checked: string; ratesYear: string; sources: { find: string; rates: string }; credits: Credit[];
  publicAfter: number; payment: string[]; lots: Lot[]; photos?: Photo[];
}

export const lotName = (l: Lot) => (l.label ? `${l.label} (${l.name})` : l.name);
/** The lot as a map place: what search lists, the map tags and a route starts from. */
export const lotSpot = (l: Lot): PoiRef => ({ kind: "lot", name: lotName(l), sub: ["Parking", kindsSay(l)].filter(Boolean).join(" · "), x: l.x, z: l.z });
/** The university's lot a map place is, if any. */
export const lotOf = (p: Parking | null, s: { name: string; x: number; z: number }) => p?.lots.find((l) => l.x === s.x && l.z === s.z && lotName(l) === s.name);

/** The kinds of l a driver with no permit may use on campus week day `day` (0 Sunday) at `min` past midnight.
 *  shortcut: a holiday counts as its week day, so a "later" lot stays out until the afternoon; a holiday list would fix that */
export function publicKinds(l: Lot, day: number, min: number, after: number): LotKind[] {
  const late = day % 6 === 0 || min >= after * 60;
  return l.kinds.filter((k) => k.public === "always" || (k.public === "later" && late));
}

/** The kinds in a line ("Hourly, Motorcycle permit"), else what the university's map layer says of the lot; "" when neither says. */
export const kindsSay = (l: Lot, kinds = l.kinds) => kinds.map((k) => k.label).join(", ") || (kinds === l.kinds && l.attrs?.DETAILS) || "";
/** An hour of the day as signs print it: 15.5 is "3:30 p.m.", 9 is "9 a.m.". */
export const hourSay = (h: number) =>
  `${Math.floor(h) % 12 || 12}${h % 1 ? `:${String(Math.round((h % 1) * 60)).padStart(2, "0")}` : ""} ${h < 12 ? "a.m." : "p.m."}`;

/** How full a lot looked with `cars` parked (by default those on the 2026 photo): the share of its spaces with a car,
 *  and that in words; null when not counted. */
export function fullness(l: Lot, cars = l.seen?.cars): { share: number; say: string } | null {
  if (cars == null || !l.stalls) return null;
  const share = Math.min(1, cars / l.stalls.n);
  const say = share >= 0.9 ? "Full" : share >= 0.7 ? "Mostly full" : share >= 0.4 ? "Some room" : "Plenty of room";
  return { share, say };
}

/** OSM names a lot "University of Calgary Lot 09"; the baked markers drop the university (map/ground/osmGround.ts). */
const bare = (n = "") => n.replace(/^University of Calgary /i, "");
/** An OSM marker this near a lot of its name is that lot; farther it is another campus's ("Lot 5" at Foothills). */
const SAME_M = 300;
/** The map's car park markers with the university's lots in place of OSM's markers for them; all OSM's own without p. */
export function withLots(osm: Marks["lots"], p: Parking | null): Marks["lots"] {
  if (!p) return osm;
  const ours = p.lots.flatMap((l) => l.osm.map((e) => ({ name: bare(e.tags.name), x: l.x, z: l.z })));
  return [...osm.filter((m) => !ours.some((o) => o.name === bare(m.name) && Math.hypot(o.x - m.x, o.z - m.z) < SAME_M)), ...p.lots.map(lotSpot)];
}

let loading: Promise<Parking | null> | undefined;
/** data/parking.json, fetched once; null without it: the map keeps OSM's markers and no lot has facts. */
export const loadParking = () =>
  (loading ??= fetch("/parking.json").then((r) => r.json()).then((parking: Parking) => (ui.set({ parking }), addCredits(parking.credits), parking))
    .catch((e) => (console.warn("no parking.json", e), null)));
