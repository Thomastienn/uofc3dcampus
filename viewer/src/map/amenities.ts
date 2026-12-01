// Amenities search finds by keyword: washrooms (floor-plan spaces), drinking water and microwaves (data/amenities.json).
// Pure (no DOM, no three.js) so it can be tested.
import { buildingId } from "../campus/floors.ts";
import type { PoiRef } from "../ui/store.ts";

/** Where some data came from, shown in Settings. */
export interface Credit { what: string; source: string; url: string }
/** data/amenities.json. x, z: world metres; a water point's floorId null = outdoors; allGender room = the space label. */
export interface Amenities {
  formatVersion: 1;
  credits: Credit[];
  allGender: { b: string; room: string }[];
  water: { name: string; floorId: string | null; x: number; z: number; floorConfirmed: boolean; source: string }[];
  microwave: { b: string; note: string }[];
}

export type Amenity = "washroom" | "water" | "microwave";
const WORDS: Record<string, Amenity> = {
  toilet: "washroom", washroom: "washroom", bathroom: "washroom", restroom: "washroom", wc: "washroom", loo: "washroom",
  water: "water", fountain: "water", "water fountain": "water", refill: "water", drink: "water", "drinking water": "water", bottle: "water",
  microwave: "microwave",
};

/** The amenity a query names (any case, plural too) or starts (3+ letters, e.g. "toi"), else null. */
export function amenityOf(q: string): Amenity | null {
  const s = q.trim().toLowerCase().replace(/\s+/g, " ");
  const word = WORDS[s.replace(/s$/, "")] ? s.replace(/s$/, "") : s.length >= 3 && Object.keys(WORDS).find((w) => w.startsWith(s));
  return word ? WORDS[word] : null;
}

/** Items nearest first from at (straight line, horizontal metres), at most n, each with its distance. */
export function nearest<T>(items: T[], at: [number, number], xz: (t: T) => [number, number], n = 10): [T, number][] {
  return items.map((t): [T, number] => {
    const [x, z] = xz(t);
    return [t, Math.hypot(x - at[0], z - at[1])];
  }).sort((a, b) => a[1] - b[1]).slice(0, n);
}

/** "<building> <room>" keys of the all-gender washrooms. */
export const allGenderSet = (a: Amenities | null) => new Set(a?.allGender.map((r) => `${r.b} ${r.room}`));
/** All-gender only when the list names it; men's or women's is never guessed (no data). */
export const washroomNote = (allGender: Set<string>, b: string, room: string) =>
  allGender.has(`${b} ${room}`) ? "All-gender washroom" : "Washroom · gender not listed";
/** Distance for a result's description. */
export const away = (m: number) => ` · ${Math.round(m)} m`;

/** A water point as a map place; level: its floor's level when loaded. */
export function waterRef(w: Amenities["water"][number], level?: string): PoiRef {
  const where = !w.floorId ? "outdoors"
    : `${buildingId(w.floorId)} floor ${level ?? w.floorId.split("/")[1]}${w.floorConfirmed ? "" : " (floor not confirmed)"}`;
  return { kind: "water", name: w.name, sub: `Drinking water · ${where}`, x: w.x, z: w.z, floorId: w.floorId ?? undefined };
}
