// Places a route lately started or ended at, newest first, saved in one localStorage key: the first starts Directions offers (suggest.ts).
// A name and a key only: the place itself is found again in today's data, so one that is gone is not offered.
import { hitKey, isSpot, spotName, type BuildingRef, type Spot } from "../../ui/store.ts";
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

/** Remember a route's ends: where it led is the likeliest next start, so that goes first, the start last. Never the user's own position. */
export function noteTrip({ from, stops }: { from: Spot | BuildingRef; stops: (Spot | BuildingRef)[] }) {
  const now = [...stops].reverse().concat(from).filter((h) => !(isSpot(h) && "kind" in h && h.kind === "here"))
    .map((h): Recent => ({ name: isSpot(h) ? spotName(h) : h.name, key: hitKey(h) }));
  const all = [...now, ...readRecent()];
  remember(RECENT_KEY, JSON.stringify(all.filter((r, i) => all.findIndex((x) => x.key === r.key) === i).slice(0, KEEP)));
}
