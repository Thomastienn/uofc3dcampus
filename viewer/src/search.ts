// Search: every building, loaded room, map place (poi.ts, map/places/places.ts) and water point has names, category
// words and a context, each query word scored against them by match.ts. Best first; match.ts scores in a few coarse
// steps, so among equal matches (every Tim Hortons, every room 110, every washroom) the nearest is first. A kind's
// category words (WORDS in map/places/places.ts and map/places/amenities.ts) find it: "coffee" cafés, "toilet"
// washrooms. A category word matches every one of its kind alike, whatever their names say, so "water" lists every
// water point and "coffee" every café nearest first. Query words match across all of it: "craigie 110", "washroom es",
// "coffee msc". A building is also found by a unit inside it (data/building_info.json): "nickle galleries" lists the
// Taylor Family Digital Library, saying why in its sub.
import type { Room } from "./campus/floors";
import type { Built, BuiltFloor, CampusScene } from "./campus/scene";
import { factOf, osmNames, searchWords, type OsmFacts } from "./campus/facts/osmFacts.ts";
import { siteOf } from "./campus/sites.ts";
import { ALL_GENDER, away, microwaveRef, pointRef, washroomCredits, washroomNote, washroomNotes, waterRef, WORDS as AMENITY_WORDS, type Amenities } from "./map/places/amenities.ts";
import { located } from "./map/location/gps.ts";
import type { Found } from "./findings/found.ts";
import { spotRef } from "./findings/spots.ts";
import { termScore, words } from "./map/places/match.ts";
import { PLACE_WORDS, WORDS as KIND_WORDS, type PlaceKind } from "./map/places/places.ts";
import { ui, type Hit, type PoiRef, type RoomRef, type Spot } from "./ui/store.ts";

/** A kind ofKind lists: washrooms (allGender: only those a source says are), water, microwaves, train stations, bus stops, or a kind of place. */
export type NearKind = "washroom" | "allGender" | "water" | "microwave" | "station" | "stop" | PlaceKind;

/** Results shown at most. */
const MAX = 50;
/** Each kind's category words, e.g. cafe: food, eat, lunch, coffee, cafe, as words (match.ts). */
const TAGS: Record<string, string[][]> = {};
for (const [w, ks] of Object.entries(KIND_WORDS)) for (const k of ks) (TAGS[k] ??= []).push(words(w));
for (const [w, a] of Object.entries(AMENITY_WORDS)) (TAGS[a] ??= []).push(words(w));

/** A category word scores under the same match in another thing's name, as Algolia ranks a match in a more important
 *  field first: the washrooms' "loo" goes under "Lot 10" for "lo", but whole "toilet" still beats the start of a name. */
const TAG_PENALTY = 1.5;
/** A result no query word names itself, found only by its context, goes under every one that is named: "earth" lists
 *  Earth Sciences and Good Earth, then the rooms of Earth Sciences, best building first. */
const CONTEXT_ONLY = 1 / 100;
/** Query words that need not match: "washroom in es", "room 110", "coffee near me". */
const FILLER = new Set(["in", "at", "near", "by", "the", "me", "room", "rm"]);

/** One thing search can list. keys: its names (a room's is its number); tags: its category words; context: where it
 *  is (a room's building, code and name; a place's line under its name), all as words (match.ts). make: its result at a
 *  distance. id: its building, for a building and for a unit inside one (unit), which lists as its building, once. */
interface Entry { keys: string[][]; tags: string[][]; context: string[][]; x: number; z: number; make: (m: number) => Hit; building: boolean; id?: string; unit?: boolean }
/** A unit inside goes under an equal match of a building, room or place by its own name. */
const UNIT_PENALTY = 0.25;

/** How t matches the best of ws, not counting where in it. */
const best = (t: string, ws: string[][], typos: boolean) => Math.max(0, ...ws.map((w) => termScore(t, w, typos, 0)));

/** How well e matches the query's words, 0 for no match: each word takes its best match in e and all but fillers
 *  must match. A name the query spells out whole is one step up: "lot 1" lists Lot 1 before Lot 1 East. */
function score(e: Entry, terms: string[], typos: boolean): number {
  let sum = 0, own = false;
  const named: string[] = [];
  for (const t of terms) {
    let s = 0, g = 0, c = 0;
    for (const k of e.keys) s = Math.max(s, termScore(t, k, typos));
    for (const k of e.tags) g = Math.max(g, termScore(t, k, typos));
    // a word that names e's kind as well as its name does (whole word, start, typo; not where in the name) is a
    // category search: e scores as every one of its kind, "Water fountain" as "Bottle refill station" on "water"
    if (g && best(t, e.tags, typos) >= best(t, e.keys, typos)) s = g - TAG_PENALTY;
    else if (s) named.push(t);
    for (const k of e.context) c = Math.max(c, termScore(t, k, typos));
    if (s > 0) own = true;
    if (s > 0 || c > 0) sum += Math.max(s, c);
    else if (!FILLER.has(t)) return 0;
  }
  if (!own) return sum * CONTEXT_ONLY;
  // a name may hold a category word ("gold gym" is Gold Gym before Gold Fitness Alcove), but not be only that: "parking"
  const whole = e.keys.some((k) => k.every((w) => terms.includes(w)) && k.some((w) => named.includes(w)));
  // half a step for a building: "sci b" is Science B before room B001 of Health Sciences
  return sum + (whole ? 1 : 0) + (e.unit ? -UNIT_PENALTY : e.building ? 0.5 : 0);
}

/** target: the view's centre on the ground, where distances measure from when nothing else says. */
export function campusSearch(campus: CampusScene, target: () => { x: number; z: number }) {
  /** Map places search finds (poi.ts), filled as the map and the models load; one per kind, name and spot. */
  const places: PoiRef[] = [], seen = new Set<string>();
  let amenities: Amenities | null = null, notes = new Map<string, string>(), noteCredits: ReturnType<typeof washroomCredits> = new Map();
  /** Units inside each building, by building id (campus/facts/facts.ts). */
  let inside: Record<string, string[] | undefined> = {};
  /** What OpenStreetMap says of places, washrooms and buildings: found by it too ("vegan", "changing table"). */
  let osm: OsmFacts | null = null, spots: NonNullable<Found["spots"]> = [];
  const said = (t?: Record<string, string>) => (t ? searchWords(t).map(words) : []);

  const ref = (b: Built, f: BuiltFloor, r: Room): RoomRef =>
    ({ b: b.id, bName: b.name, f: f.id, level: f.level, room: r[0], ...(r[4] && { note: washroomNote(notes, b.id, r[0]), credit: noteCredits.get(`${b.id} ${r[0]}`) }) });

  /** Where distances measure from: the GPS fix on campus, else the picked place, the selected building, the view's centre. */
  function origin(): [number, number] {
    const { gps, place } = ui.get(), p = located();
    if (gps.fixed && !gps.msg && p) return [p.x, p.z];
    if (place && "kind" in place) return [place.x, place.z];
    const r = place && campus.resolve(place);
    if (r) return [r[2][1], r[2][2]];
    if (campus.current) return campus.current.entry.center;
    const t = target();
    return [t.x, t.z];
  }

  /** Everything search can list, built again only when buildings, places or amenities come in: search scores ~20k rooms
   *  on every key press. */
  let entries: Entry[] = [], stamp = "";
  function pool(): Entry[] {
    const bs = [...campus.buildings()], now = `${bs.length}|${places.length}|${!!amenities}|${!!osm}|${spots.length}|${Object.keys(inside).length}`;
    if (now === stamp) return entries;
    (stamp = now), (entries = []);
    const add = (keys: string[], tags: string[][] = [], context: string[][], x: number, z: number, make: (m: number) => Hit, building = false) =>
      entries.push({ keys: keys.map(words), tags, context, x, z, make, building });
    const microwaves = new Map(amenities?.microwave.map((m) => [m.b, m.note]));
    // a unit that is a place already (Student Success Centre, with its room) lists as that place only
    const placed = new Set(places.map((p) => words(p.name).join(" ")));
    for (const b of bs) {
      const [x, z] = b.entry.center, mw = microwaves.get(b.id), site = siteOf(b.id), inB = [words(b.id), words(b.name)];
      // its campus too: "foothills" lists the Foothills buildings
      add([b.id, b.name, ...(site ? [site] : []), ...osmNames(osm?.buildings[b.id]?.tags)], [...(mw ? TAGS.microwave : []), ...said(osm?.buildings[b.id]?.tags)], [], x, z,
        (m) => ({ id: b.id, name: b.name, sub: [b.id, siteOf(b.id), mw && `Microwaves · ${mw}`].filter(Boolean).join(" · ") + away(m) }), true);
      entries[entries.length - 1].id = b.id;
      for (const u of inside[b.id] ?? []) if (!placed.has(words(u).join(" "))) {
        add([u], [], inB, x, z, (m) => ({ id: b.id, name: b.name, sub: `${b.id} · ${u}${away(m)}` }), true);
        Object.assign(entries[entries.length - 1], { id: b.id, unit: true });
      }
      // its building is its context: "craigie 110" and "chc 110" find the room, "110" every 110, "craigie" lists the rooms last
      for (const f of b.floors) for (const r of f.rooms) add([r[0], ...(r[4] ? osmNames(osm?.washrooms[`${b.id} ${r[0]}`]?.tags) : [])], r[4] ? [...TAGS.washroom, ...said(osm?.washrooms[`${b.id} ${r[0]}`]?.tags)] : [], inB, r[1], r[2], (m) => {
        const s = ref(b, f, r);
        return s.note ? { ...s, note: s.note + away(m) } : s;
      });
    }
    // a place's sub starts with what it is: "Café", "Bus stop 5408", "Parking", "Public art"
    // the rest of its sub is context: "coffee msc" from "Café · MSC floor 01", "bus 20" from "Bus stop 5408 · Routes 9, 20"
    const own = (p: PoiRef) => (PLACE_WORDS[p.placeId ?? ""] ?? []).map(words);
    for (const p of [...places, ...(amenities?.points ?? []).map(pointRef)]) add([p.name, p.sub.split(" · ")[0], ...osmNames(factOf(osm, p)?.tags)], [...(TAGS[p.kind] ?? []), ...own(p), ...said(factOf(osm, p)?.tags)], [words(p.sub)], p.x, p.z,
      (m) => ({ ...p, sub: p.sub + (p.path ? "" : away(m)) })); // a loop's own length is there already: a second one would read as its length too
    const homes = new Map(spots.length ? bs.map((b) => [b.id, { id: b.id, center: b.entry.center, floors: b.floors }]) : []);
    for (const s of spots) {
      const p = spotRef(s, homes.get(s.building ?? ""));
      if (p) add([p.name, p.sub.split(" · ")[0]], TAGS[p.kind] ?? [], [words(p.sub)], p.x, p.z, (m) => ({ ...p, sub: p.sub + away(m) }));
    }
    for (const w of amenities?.water ?? []) add([w.name, "Drinking water"], TAGS.water, [], w.x, w.z, (m) => {
      const p = waterRef(w, w.floorId ? campus.floor(w.floorId)?.level : undefined);
      return { ...p, sub: p.sub + away(m) };
    });
    return entries;
  }

  /** spotsOnly: rooms and places, no buildings, left out before the cut to MAX. best: only those
   *  matching as well as the first, so Show all on map pins ES's washrooms for "washroom es", not the weaker ones under;
   *  all of them, not cut to MAX: a pin each costs little, and a missing one reads as none there. */
  function search(q: string, spotsOnly = false, best = false): Hit[] {
    if (!q.trim()) return [];
    const [ax, az] = origin(), es = spotsOnly ? pool().filter((e) => !e.building) : pool();
    const terms = words(q), hits: [e: Entry, score: number, m: number][] = [];
    // typos only when nothing matches as typed
    for (const typos of [false, true]) {
      if (hits.length) break;
      for (const e of es) {
        const s = score(e, terms, typos);
        if (s) hits.push([e, s, Math.hypot(e.x - ax, e.z - az)]);
      }
    }
    hits.sort((a, b) => b[1] - a[1] || a[2] - b[2]);
    // a building lists once: as itself, or else by its best-matching unit
    const listed = new Set<string>(), once = hits.filter(([e]) => !e.id || (!listed.has(e.id) && !!listed.add(e.id)));
    return (best ? once.filter((h) => h[1] === once[0][1]) : once.slice(0, MAX)).map(([e, , m]) => e.make(m));
  }

  /** Every loaded room and place of these kinds, as search lists them but with no distance: what Nearest ranks by the walk. */
  function ofKind(kinds: NearKind[]): Spot[] {
    const bs = [...campus.buildings()], has = (k: NearKind) => kinds.includes(k);
    const washrooms = has("washroom") || has("allGender") ? bs.flatMap((b) => b.floors.flatMap((f) => f.rooms.filter((r) => r[4]).map((r) => ref(b, f, r)))) : [];
    return [
      ...(has("washroom") ? washrooms : washrooms.filter((w) => w.note === ALL_GENDER)),
      ...(has("water") ? (amenities?.water ?? []).map((w) => waterRef(w, w.floorId ? campus.floor(w.floorId)?.level : undefined)) : []),
      ...(has("microwave") ? bs.flatMap((b) => (amenities?.microwave ?? []).filter((m) => m.b === b.id).map((m) => microwaveRef(b, b.entry.center, m.note))) : []),
      ...places.filter((p) => has(p.kind as NearKind)),
    ];
  }

  return {
    ref,
    search,
    ofKind,
    /** OSM maps some places twice, and the models may add theirs again: one per kind, name, spot and floor. */
    add: (ps: PoiRef[]) => {
      for (const p of ps) {
        const k = `${p.kind}|${p.name}|${Math.round(p.x)},${Math.round(p.z)}|${p.floorId ?? ""}`;
        if (!seen.has(k)) seen.add(k), places.push(p);
      }
    },
    /** data/amenities.json; without it washrooms still list, with no gender. */
    setAmenities: (a: Amenities) => void ((amenities = a), (notes = washroomNotes(a)), (noteCredits = washroomCredits(a))),
    /** data/building_info.json's units by building id; without it buildings are found by name only. */
    setInside: (by: Record<string, string[] | undefined>) => void (inside = by),
    /** AEDs, help phones and street counts (findings/spots.ts), once search is first used. */
    setSpots: (s: typeof spots) => void (spots = s),
    /** data/osm_facts.json; without it things are found by their names and kinds only. */
    setOsm: (o: OsmFacts) => void (osm = o),
  };
}
