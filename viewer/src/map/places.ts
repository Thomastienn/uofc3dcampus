// Campus places search lists by category: food, shops, ATMs, recreation, services and vending (data/places.json), and the
// residences (their exterior models, poi.ts). Pure (no DOM, no three.js) so it can be tested.
import { siteOf } from "../campus/sites.ts";
import type { PoiRef } from "../ui/store.ts";
import { away, nearest, type Credit } from "./amenities.ts";
import { LETTERS, matchScore } from "./match.ts";

export const PLACE_LABELS = {
  food: "Food", cafe: "Café", shop: "Shop", atm: "ATM or bank", gym: "Fitness and recreation",
  service: "Student service", vending: "Vending", residence: "Residence",
} as const;
export type PlaceKind = keyof typeof PLACE_LABELS;
export const isPlace = (p: PoiRef) => p.kind in PLACE_LABELS;

/** One entry of data/places.json (scripts/fetch_places.py). x, z: world metres; precision "building": the building's centre. */
export interface Place {
  name: string; kind: Exclude<PlaceKind, "residence">; b: string | null; floorId: string | null; room: string | null;
  x: number; z: number; precision: "room" | "point" | "building";
}
export interface Places { formatVersion: 1; credits: Credit[]; places: Place[] }

/** A place as a map place. The subtitle names a campus other than the main one, and says when the floor or the exact
 *  spot is not known. */
export function placeRef(p: Place): PoiRef {
  const level = p.floorId?.split("/")[1].slice(1); // "MSC/F02" -> "02", as campus.json names it
  const rough = p.precision === "building";
  const where = p.floorId
    ? [`${p.floorId.split("/")[0]} floor ${level}${p.room ? `, room ${p.room}` : ""}`, rough && "exact spot not known"]
    : [p.b, rough ? "floor and exact spot not known" : "floor not known"];
  return { kind: p.kind, name: p.name, sub: [PLACE_LABELS[p.kind], siteOf(p.b), ...where].filter(Boolean).join(" · "), x: p.x, z: p.z, floorId: p.floorId ?? undefined };
}

/** Upper case without accents, spaces or punctuation, so "carls" finds Carl's Jr. and "stor" finds Stör. */
const plain = (s: string) => s.normalize("NFKD").toUpperCase().replace(/[^A-Z0-9&]/g, "");

const WORDS: Record<string, PlaceKind[]> = {
  food: ["food", "cafe"], eat: ["food", "cafe"], lunch: ["food", "cafe"], restaurant: ["food"],
  coffee: ["cafe"], cafe: ["cafe"], atm: ["atm"], bank: ["atm"], cash: ["atm"],
  shop: ["shop"], store: ["shop"], shopping: ["shop"], gym: ["gym"], fitness: ["gym"], recreation: ["gym"],
  service: ["service"], vending: ["vending"], "vending machine": ["vending"],
  residence: ["residence"], dorm: ["residence"], housing: ["residence"],
};

/** The kinds a query names (any case or accent, plural too) or starts (3+ letters). */
export function kindsOf(q: string): PlaceKind[] {
  const s = q.normalize("NFKD").replace(/\p{M}/gu, "").trim().toLowerCase().replace(/\s+/g, " ");
  const exact = WORDS[s] ?? WORDS[s.replace(/s$/, "")];
  if (exact) return exact;
  return s.length < 3 ? [] : [...new Set(Object.keys(WORDS).filter((w) => w.startsWith(s)).flatMap((w) => WORDS[w]))];
}

/** Places of a kind the query names, plus places whose name matches it (match.ts): the 10 nearest of each, nearest first from at,
 *  with their distance. */
export function findPlaces(all: PoiRef[], query: string, at: [number, number]): PoiRef[] {
  const q = plain(query), kinds: string[] = kindsOf(query);
  if (!q) return [];
  const xz = (p: PoiRef): [number, number] => [p.x, p.z];
  const top = (f: (p: PoiRef) => boolean) => nearest(all.filter(f), at, xz).map(([p]) => p);
  // letters-in-order matches only when nothing matches better, so they do not crowd near ones in ahead of a real match
  const score = (p: PoiRef) => matchScore(query, p.name), best = Math.max(0, ...all.map(score));
  const hits = [...new Set([...top((p) => score(p) > LETTERS || (best === LETTERS && score(p) > 0)), ...top((p) => kinds.includes(p.kind))])];
  return nearest(hits, at, xz, hits.length).map(([p, m]) => ({ ...p, sub: p.sub + away(m) }));
}
