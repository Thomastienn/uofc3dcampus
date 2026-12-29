// Amenities search finds: washrooms (floor-plan spaces), drinking water and microwaves (data/amenities.json).
// Pure (no DOM, no three.js) so it can be tested.
import { buildingId } from "../../campus/floors.ts";
import type { PoiRef } from "../../ui/store.ts";

/** Where some data came from, shown in Settings and on the cards. read: the day it was read (2026-12-11), when recorded; changed: the day its page was first seen without something we took from it. */
export interface Credit { what: string; source: string; url: string; read?: string; changed?: string }
/** data/amenities.json. x, z: world metres; a water point's floorId null = outdoors; allGender room = the space label.
 *  A washroom's source: its credit's `what`; missing in a file cached before it came. */
export interface Amenities {
  formatVersion: 1;
  credits: Credit[];
  allGender: { b: string; room: string; source?: string }[];
  gendered: { b: string; room: string; gender: "men" | "women"; source?: string }[];
  water: { name: string; floorId: string | null; x: number; z: number; floorConfirmed: boolean; source: string }[];
  microwave: { b: string; note: string }[];
  /** Outdoor points of data/map_layers.json (oid: OBJECTID there), and bike racks only OpenStreetMap has (osm: its id there). b: the building it stands on; near: else the one
   *  within 10 m; note: the source's remark. Missing in a file cached before they came. */
  points?: { kind: PointKind; x: number; z: number; oid?: number; osm?: string; b?: string; near?: string; note?: string }[];
  /** Areas the university lists as closed for construction (closedAreas.ts): its note and outline, the last point the first. Missing in a file cached before they came.
   *  Where the fences are known (data/worksites_manual.json) each fenced piece is one, `listed` the university's outline they stand in for and `seen` the month of the photo they are on. */
  closed?: { note: string; ring: [number, number][]; listed?: [number, number][]; seen?: string }[];
}
export const POINT_LABELS = { door: "Automatic door", bench: "Bench", bike: "Bike rack" } as const;
export type PointKind = keyof typeof POINT_LABELS;
/** Each kind's credit in amenities.json (its `what`). */
const POINT_CREDITS: Record<PointKind, string> = { door: "Automatic doors", bench: "Benches", bike: "Bike racks" };

export type Amenity = "washroom" | "water" | "microwave" | PointKind;
/** Words an amenity is also found by, e.g. "toilet" for a washroom (search.ts). */
export const WORDS: Record<string, Amenity> = {
  toilet: "washroom", washroom: "washroom", bathroom: "washroom", restroom: "washroom", wc: "washroom", loo: "washroom",
  water: "water", fountain: "water", "water fountain": "water", refill: "water", drink: "water", "drinking water": "water", bottle: "water",
  microwave: "microwave",
  door: "door", "automatic door": "door", entrance: "door", "accessible entrance": "door",
  bench: "bench", seat: "bench", seating: "bench", sit: "bench",
  bike: "bike", bicycle: "bike", "bike rack": "bike", "bike parking": "bike", rack: "bike",
};

/** Items nearest first from at (straight line, horizontal metres), at most n, each with its distance. */
export function nearest<T>(items: T[], at: [number, number], xz: (t: T) => [number, number], n = 10): [T, number][] {
  return items.map((t): [T, number] => {
    const [x, z] = xz(t);
    return [t, Math.hypot(x - at[0], z - at[1])];
  }).sort((a, b) => a[1] - b[1]).slice(0, n);
}

export const ALL_GENDER = "All-gender washroom";
/** "<building> <room>" -> its washroom note, for the washrooms a source names; all-gender wins a clash. */
export const washroomNotes = (a: Amenities | null) => new Map([
  ...(a?.gendered ?? []).map((r) => [`${r.b} ${r.room}`, r.gender === "men" ? "Men's washroom" : "Women's washroom"] as const),
  ...(a?.allGender ?? []).map((r) => [`${r.b} ${r.room}`, ALL_GENDER] as const),
]);
/** "<building> <room>" -> the credit (its `what`) of the source washroomNotes took the note from. */
export const washroomCredits = (a: Amenities | null) =>
  new Map([...(a?.gendered ?? []), ...(a?.allGender ?? [])].map((r) => [`${r.b} ${r.room}`, r.source] as const));
/** The note a source gives; never guessed (most washrooms have no data). */
export const washroomNote = (notes: Map<string, string>, b: string, room: string) =>
  notes.get(`${b} ${room}`) ?? "Washroom · gender not listed";
/** Distance for a result's description. */
export const away = (m: number) => ` · ${Math.round(m)} m`;

/** A water point as a map place; level: its floor's level when loaded. */
export function waterRef(w: Amenities["water"][number], level?: string): PoiRef {
  const where = !w.floorId ? "outdoors"
    : `${buildingId(w.floorId)} floor ${level ?? w.floorId.split("/")[1]}${w.floorConfirmed ? "" : " (floor not confirmed)"}`;
  return { kind: "water", name: w.name, sub: `Drinking water · ${where}`, x: w.x, z: w.z, floorId: w.floorId ?? undefined,
    credit: w.source === "osm" ? "Drinking water" : "Bottle refill stations" };
}

/** A building's microwaves as a map place at its centre: the source gives the building only, so a walk there ends at a way in. */
export const microwaveRef = (b: { id: string; name: string }, [x, z]: readonly number[], note: string): PoiRef =>
  ({ kind: "microwave", name: `Microwaves (${b.id})`, sub: `Microwaves · ${b.name} · ${note}`, x, z, within: b.id, credit: "Microwaves" });

/** A door, bench or bike rack as a map place. A door's name says its building: every one is an "Automatic door". */
export function pointRef(p: NonNullable<Amenities["points"]>[number]): PoiRef {
  const label = POINT_LABELS[p.kind], at = p.b ?? (p.near && `near ${p.near}`);
  return { kind: p.kind, name: p.kind === "door" && at ? `${label} (${at})` : label, sub: [label, at ?? "outdoors", p.note].filter(Boolean).join(" · "), x: p.x, z: p.z, credit: p.osm ? "Bike racks, OpenStreetMap" : POINT_CREDITS[p.kind] };
}
