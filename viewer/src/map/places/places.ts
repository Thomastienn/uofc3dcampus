// Campus places search lists by category: food, shops, ATMs, recreation, services, vending and study spots (data/places.json), and the
// residences (their exterior models, poi.ts). Pure (no DOM, no three.js) so it can be tested.
import { siteOf } from "../../campus/sites.ts";
import type { PoiRef } from "../../ui/store.ts";
import type { Credit } from "./amenities.ts";

export const PLACE_LABELS = {
  food: "Food", cafe: "Café", shop: "Shop", atm: "ATM or bank", gym: "Fitness and recreation",
  service: "Student service", vending: "Vending", study: "Study spot", residence: "Residence",
} as const;
export type PlaceKind = keyof typeof PLACE_LABELS;
export const isPlace = (p: PoiRef) => p.kind in PLACE_LABELS;

/** One entry of data/places.json (scripts/fetch_places.py). x, z: world metres; precision "building": the building's centre. */
export interface Place {
  id: string; name: string; kind: Exclude<PlaceKind, "residence">; b: string | null; floorId: string | null; room: string | null;
  x: number; z: number; precision: "room" | "point" | "building";
  /** Its credit's `what` in Places.credits; missing in a file cached before it came. */
  source?: string;
  /** A study spot named by hand (scripts/places_list.py STUDY_NAMES); the others are named by their type. */
  picked?: boolean;
  /** A study spot's whole row of the map's Study Spaces layer: CAPACITY (seats, may be null), NOTES (its type), and the rest as given. */
  attrs?: Record<string, string | number | null>;
}
/** Tagged on the map: every place but the study spots not picked by hand (hallway seats and the like, 245 of them);
 *  those are found by search and Nearest. */
export const tagged = (p: Place) => p.kind !== "study" || !!p.picked;
export interface Places { formatVersion: 1; credits: Credit[]; places: Place[] }
let loading: Promise<Places> | undefined;
/** data/places.json, fetched once; rejects without it. */
export const loadPlaces = () => (loading ??= fetch("/places.json").then((r) => r.json() as Promise<Places>));

/** A place as a map place. The subtitle names a campus other than the main one, and says when the floor or the exact
 *  spot is not known; a study spot's has its type (unless that is its name) and seats, as the source gives them. */
export function placeRef(p: Place): PoiRef {
  const level = p.floorId?.split("/")[1].slice(1); // "MSC/F02" -> "02", as campus.json names it
  const rough = p.precision === "building";
  const where = p.floorId
    ? [`${p.floorId.split("/")[0]} floor ${level}${p.room ? `, room ${p.room}` : ""}`, rough && "exact spot not known"]
    : [p.b, rough ? "floor and exact spot not known" : "floor not known"];
  const a = p.kind === "study" ? p.attrs : undefined, type = String(a?.NOTES ?? "").trim(), seats = a?.CAPACITY;
  const facts = [type !== p.name && type, seats != null && `${seats} ${seats === 1 ? "seat" : "seats"}`];
  return { kind: p.kind, name: p.name, sub: [PLACE_LABELS[p.kind], ...facts, siteOf(p.b), ...where].filter(Boolean).join(" · "), x: p.x, z: p.z, floorId: p.floorId ?? undefined, placeId: p.id, credit: p.source,
    ...(rough && p.b && { within: p.b }) };
}

/** Words a kind is also found by, e.g. "coffee" for a café (search.ts). */
export const WORDS: Record<string, PlaceKind[]> = {
  food: ["food", "cafe"], eat: ["food", "cafe"], lunch: ["food", "cafe"], restaurant: ["food"],
  coffee: ["cafe"], cafe: ["cafe"], atm: ["atm"], bank: ["atm"], cash: ["atm"],
  shop: ["shop"], store: ["shop"], shopping: ["shop"], gym: ["gym"], fitness: ["gym"], recreation: ["gym"],
  service: ["service"], vending: ["vending"], "vending machine": ["vending"],
  residence: ["residence"], dorm: ["residence"], housing: ["residence"],
  study: ["study"], "study spot": ["study"], "study space": ["study"], seating: ["study"],
};
