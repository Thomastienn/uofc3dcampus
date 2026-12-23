// Places a route lately started or ended at, or picked in search, newest first, saved in one localStorage key: the first starts
// Directions offers (suggest.ts), and on top of the empty search field (ui/search/Shortcuts.tsx).
// A name and a key only: the place itself is found again in today's data, so one that is gone is not offered.
import { hitKey, isSpot, spotName, type BuildingRef, type Hit, type Spot } from "../../ui/store.ts";
import { recall, remember } from "../../ui/settings/labels.ts";

export interface Recent { name: string; key: string }
export const RECENT_KEY = "campusfinder.recent";
const KEEP = 8;

/** Saved places from their JSON; none when it is missing or bad. */
export function readRecent(saved = recall(RECENT_KEY)): Recent[] {
  try {
    const v: unknown = JSON.parse(saved ?? "[]");
    return Array.isArray(v) ? v.filter((r): r is Recent => typeof r?.name === "string" && typeof r.key === "string").slice(0, KEEP) : [];
  } catch {
    return [];
  }
}

/** The place again in today's data, by a search for its name; undefined when it is gone. */
export const findRecent = (r: Recent, search: (q: string) => Hit[]) =>
  search(r.name).find((h) => hitKey(h) === r.key || hitKey(h).startsWith(`${r.key}/`)); // saved before keys had a spotId

/** Remember places used, the likeliest next one first. Never the user's own position. */
export function notePlaces(places: (Spot | BuildingRef)[]) {
  const now = places.filter((h) => !(isSpot(h) && "kind" in h && h.kind === "here"))
    .map((h): Recent => ({ name: isSpot(h) ? spotName(h) : h.name, key: hitKey(h) }));
  const all = [...now, ...readRecent()];
  remember(RECENT_KEY, JSON.stringify(all.filter((r, i) => all.findIndex((x) => x.key === r.key) === i).slice(0, KEEP)));
}

/** A route's ends: where it led is the likeliest next start, so that goes first, the start last. */
export const noteTrip = ({ from, stops }: { from: Spot | BuildingRef; stops: (Spot | BuildingRef)[] }) => notePlaces([...stops].reverse().concat(from));
