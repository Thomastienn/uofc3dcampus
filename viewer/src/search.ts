// Search: every building, loaded room, map place (poi.ts, map/places/places.ts) and water point has names, category
// words and a context, each query word scored against them by match.ts. Best first; match.ts scores in a few coarse
// steps, so among equal matches (every Tim Hortons, every room 110, every washroom) the nearest is first. A kind's
// category words (WORDS in map/places/places.ts and map/places/amenities.ts) find it: "coffee" cafés, "toilet"
// washrooms. A category word matches every one of its kind alike, whatever their names say, so "water" lists every
// water point and "coffee" every café nearest first. Query words match across all of it: "craigie 110", "washroom es",
// "coffee msc". rank.ts says what goes first: what people look for on a map. A building is also found by a unit inside it (data/building_info.json): "nickle galleries" lists the
// Taylor Family Digital Library, saying why in its sub. find, for the search card, reads near what, for how many and open when off a query
// first (query/conditions.ts), and guesses what one is for that no name or kind here says (query/needs.ts).
import type { Room } from "./campus/floors";
import type { Built, BuiltFloor, CampusScene } from "./campus/scene";
import { campusIso, fromCampusIso } from "./campus/facts/hours/hours.ts";
import { hitAt, routeClock } from "./campus/facts/hours/spotHours.ts";
import { factOf, osmNames, searchWords, type OsmFacts } from "./campus/facts/osmFacts.ts";
import { capacity, typeLabel, type RoomFacts } from "./campus/facts/roomFacts.ts";
import { MAIN, siteOf } from "./campus/sites.ts";
import { ALL_GENDER, away, microwaveRef, pointRef, washroomCredits, washroomNote, washroomNotes, waterRef, WORDS as AMENITY_WORDS, type Amenities } from "./map/places/amenities.ts";
import { located } from "./map/location/gps.ts";
import type { Found } from "./findings/found.ts";
import { spotRef } from "./findings/spots.ts";
import { liftRef, LIFT_WORDS } from "./map/places/lifts.ts";
import { blank, readConditions } from "./map/places/query/conditions.ts";
import { TWO_TYPOS, words } from "./map/places/query/match.ts";
import { SURE, type needFinder, type Need } from "./map/places/query/needs.ts";
import { BESIDE_WORDS, BUILDING_NAMES, BUILDING_UNITS, OPENS, PLACE_NAMES, PLACE_WORDS, SERVICE_WORDS, TRANSIT_WORDS, UNIT_NAMES, UNIT_WORDS, WORDS as KIND_WORDS, type PlaceKind } from "./map/places/places.ts";
import { floorKey, onlyWithin, readQuery, score, wholly, type Entry } from "./map/places/query/rank.ts";
import { hitKey, isSpot, spotName, ui, type Hit, type PoiRef, type RoomRef, type Spot } from "./ui/store.ts";

/** A kind ofKind lists: washrooms (allGender: only those a source says are), water, microwaves, train stations, bus stops, benches, or a kind of place. */
export type NearKind = "washroom" | "allGender" | "water" | "microwave" | "station" | "stop" | "bench" | PlaceKind;

/** What search lists for a query. maybe: guesses at what it is for (query/needs.ts); hits: what its words match; asked: the conditions
 *  both are listed by (query/conditions.ts), in words: "near MacEwan Hall, open ones first". fit: how well a guess fits, 1 when its phrase says the same. */
export interface Results { maybe: Hit[]; hits: Hit[]; asked?: string; fit?: number }

/** Results shown at most, and of those found only by the building they are in: "scurfield" is not 49 corridors; FEW of a guess. */
const MAX = 50, MAX_WITHIN = 12, FEW = 8;
/** Of a guess, the rows of each need, and those above what the words match. */
const EACH = 3, OVER = 4;
/** A guess that fits this well goes above what is found only by a typo. */
const TYPO = 0.7;
/** The searches for a query that says nothing but a condition: "what is open now", and for "room for 6 people" those for a group first, in this order. */
const ANY = { open: ["food", "gym", "shop", "library"], seats: ["breakout room", "conversation pod", "meeting room", "conference room", "seminar room", "classroom", "lecture theatre"] };
/** When what is asked for "late" should be open. */
const LATE = "21:00";
/** A result on another campus than the one in view goes under equal ones here: "health" is the clinic before Foothills. */
const AWAY = 2.5;
/** Each kind's category words, e.g. cafe: food, eat, lunch, coffee, cafe, as words (match.ts). */
const TAGS: Record<string, string[][]> = {};
for (const [w, ks] of Object.entries(KIND_WORDS)) for (const k of ks) (TAGS[k] ??= []).push(words(w));
for (const [w, a] of Object.entries(AMENITY_WORDS)) (TAGS[a] ??= []).push(words(w));
for (const [k, ws] of Object.entries({ ...TRANSIT_WORDS, elevator: LIFT_WORDS })) TAGS[k] = ws.map(words);
/** Kinds people look for by kind or not at all: by name they go under everything else. */
const MINOR = new Set<string>(["door", "bench", "bike", "loop", "stop", "count", "study", "art", "emergency", "club"]); // a club: "computer science" is the department first

/** One thing search can list. make: its result, d how far it is (amenities.ts away). id: its building, for a building and for a unit inside
 *  one, which lists as its building, once; for an elevator, once for all its floors. site: the campus it is on, when not the main one. */
interface Item extends Entry { x: number; z: number; make: (d: string) => Hit; id?: string; site?: string; seats?: number }
/** What run looks for: the words of q, nearest from first, with so many seats, those open then first; asked: these in words. */
interface Ask { q: string; from?: Item; seats?: number; open?: Date; asked?: string }
/** One match: how far it is, and its place among equal ones, the lowest first. */
type Row = [e: Item, m: number, order: number];

/** "Hotchkiss Brain Institute, main office" is HBI too; "" for a name of one or two words. */
const initials = (unit: string) => unit.replace(/,.*/, "").match(/(?<!['’\p{L}\p{N}])(?!(?:and|at|for|in|of|the)\b)\p{L}/giu)?.join("").replace(/^..?$/, "").toLowerCase() ?? "";
/** 0 for what is open at t, 1 where it is not known, as of a café with only its building's hours, 2 for what is closed. */
function shut(h: Hit, t: Date): number {
  const { state, building } = hitAt(h, t);
  return state === "closed" ? 2 : state === "unknown" || (building && "kind" in h && OPENS.has(h.kind)) ? 1 : 0;
}

/** A name without where it is: "Starbucks (Yamnuska Hall)", "Help phone, Olympic Oval". */
function split({ name, spotId, kind }: PoiRef): [name: string, where: string] {
  if (kind === "count") return ["", name]; // "Outside, between Administration and Science A"
  const where = spotId && kind === "emergency" ? /, .*$/ : /\s*\([^)]*\)/g;
  return [name.replace(where, "") || name, (name.match(where) ?? []).join(" ")];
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
  /** What each room is, by "<building> <ROOM>": "lecture theatre", "computer lab". */
  let types: Record<string, RoomFacts | undefined> = {};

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
  let entries: Item[] = [], stamp = "", codes = new Set<string>();
  function pool(): Item[] {
    const bs = [...campus.buildings()], now = `${bs.length}|${places.length}|${!!amenities}|${!!osm}|${spots.length}|${Object.keys(inside).length}|${Object.keys(types).length}`;
    if (now === stamp) return entries;
    (stamp = now), (entries = []);
    const add = (e: Omit<Item, "said"> & { said?: string[][] }) => entries.push({ said: [], ...e });
    codes = new Set(bs.map((b) => b.id.toLowerCase()));
    const microwaves = new Map(amenities?.microwave.map((m) => [m.b, m.note]));
    // a unit that is a place already (Student Success Centre, with its room) lists as that place only
    const placed = new Set(places.map((p) => words(p.name).join(" ")));
    /** What a building is called, as where the things in it are: "starbucks mac hall". */
    const called = new Map(bs.map((b) => [b.id, [b.id, b.name, ...(BUILDING_NAMES[b.id] ?? [])].map(words)]));
    for (const b of bs) {
      const [x, z] = b.entry.center, mw = microwaves.get(b.id), site = siteOf(b.id), inB = called.get(b.id)!, facts = osm?.buildings[b.id]?.tags;
      // its campus too: "foothills" lists the Foothills buildings
      add({ rank: "building", id: b.id, site, x, z, keys: [b.id, b.name, ...(site ? [site] : []), ...(BUILDING_NAMES[b.id] ?? []), ...osmNames(facts)].map(words), tags: mw ? TAGS.microwave : [], said: said(facts), context: [],
        make: (d) => ({ id: b.id, name: b.name, sub: [b.id, site, mw && `Microwaves · ${mw}`].filter(Boolean).join(" · ") + d }) });
      for (const u of [...(inside[b.id] ?? []), ...(BUILDING_UNITS[b.id] ?? [])]) if (!placed.has(words(u).join(" ")))
        add({ rank: "unit", id: b.id, site, x, z, keys: [u, u.toLowerCase(), ...(UNIT_NAMES[u] ?? []), initials(u)].map(words), // in lower case McCaig is one word
          tags: (UNIT_WORDS[u] ?? []).map(words), context: inB, make: (d) => ({ id: b.id, name: b.name, sub: `${b.id} · ${u}${d}` }) });
      // its building is its context: "craigie 110" and "chc 110" find the room, "110" every 110, "craigie" lists the rooms last
      for (const f of b.floors) for (const r of f.rooms) {
        const at = `${b.id} ${r[0]}`, wc = r[4] ? osm?.washrooms[at]?.tags : undefined, fact = types[`${b.id} ${r[0].toUpperCase()}`], type = fact && typeLabel(fact), seats = fact && capacity(fact);
        const lecture = !!type && /theatre/i.test(type), kind = lecture ? "Lecture theatre" : type;
        // a theatre on two floors is on both plans: two rows, each saying which way in it is
        const on = kind ? b.floors.filter((o) => o.rooms.some((q) => q[0] === r[0])) : [], tier = on.length > 1 && (f === on[0] ? "Lower level" : f === on.at(-1) ? "Upper level" : "Middle level");
        const wcNote = r[4] ? washroomNote(notes, b.id, r[0]) : undefined;
        const note = wcNote ? wcNote + (wc?.changing_table === "yes" ? " · changing table" : "") : kind && [tier, kind, seats && `${seats} seats`].filter(Boolean).join(" · ");
        add({ rank: "room", site, floor: floorKey(f.level), x: r[1], z: r[2], seats, keys: [r[0], ...osmNames(wc)].map(words), said: said(wc), context: inB,
          tags: r[4] ? [...TAGS.washroom, ...(notes.has(at) ? [words(wcNote!)] : []), ...(wcNote === ALL_GENDER ? [words("gender neutral"), words("unisex")] : [])] : kind ? [words(kind)] : [],
          make: (d) => ({ ...ref(b, f, r), ...(note && { note: note + d }) }) });
      }
    }
    for (const b of bs) for (const f of [...b.floors].sort((a, c) => Math.abs(a.y) - Math.abs(c.y))) for (const [x, z, n] of f.lifts ?? []) // the ground floor first: the one listed when no floor is asked for
      add({ rank: "minor", id: `${b.id}/lift/${n}`, site: siteOf(b.id), floor: floorKey(f.level), x, z, keys: [], tags: TAGS.elevator, context: called.get(b.id)!,
        make: (d) => { const p = liftRef(b, f, [x, z], b.floors.filter((o) => o.lifts?.some((l) => l[2] === n)).map((o) => o.level)); return { ...p, sub: p.sub + d }; } });
    // a place's sub starts with what it is: "Café", "Bus stop 5408", "Parking", "Public art"
    // the rest of its sub is context: "coffee msc" from "Café · MSC floor 01", "bus 20" from "Bus stop 5408 · Routes 9, 20"
    const addPlace = (p: PoiRef, sub = (d: string) => p.sub + d) => {
      const [name, where] = split(p), kind = p.sub.split(" · ")[0], facts = factOf(osm, p)?.tags, [b, level] = p.floorId?.split("/") ?? [p.within];
      add({ rank: MINOR.has(p.kind) || kind === "Campus service" ? "minor" : "place", site: siteOf(b ?? null), floor: level && floorKey(level.slice(1)), x: p.x, z: p.z,
        keys: [name, ...(PLACE_NAMES[name] ?? []), ...osmNames(facts)].map(words), said: said(facts), beside: BESIDE_WORDS[p.placeId ?? ""], context: [words(where), ...(called.get(b ?? "") ?? [])],
        line: words(p.kind === "emergency" && p.spotId ? p.sub.split(" · ")[1] ?? "" : p.sub), // not an AED's "by the elevator"
        tags: [words(kind), ...(TAGS[p.kind] ?? []), ...[...(PLACE_WORDS[p.placeId ?? ""] ?? []), ...(SERVICE_WORDS[p.placeId ?? ""] ?? [])].map(words),
          ...(p.kind === "lot" && /hourly|flat rate/i.test(p.sub) ? [words("visitor")] : [])], // paid by the hour or the day: no permit needed
        seats: p.kind === "study" ? +(/(\d+) seats?\b/.exec(p.sub)?.[1] ?? 0) : undefined,
        make: (d) => ({ ...p, sub: sub(d) }) });
    };
    // a loop's own length is there already: a second one would read as its length too
    for (const p of [...places, ...(amenities?.points ?? []).map(pointRef)]) addPlace(p, p.path && (() => p.sub));
    const homes = new Map(spots.length ? bs.map((b) => [b.id, { id: b.id, center: b.entry.center, floors: b.floors }]) : []);
    for (const s of spots) {
      const p = spotRef(s, homes.get(s.building ?? ""));
      if (p) addPlace(p);
    }
    for (const w of amenities?.water ?? []) addPlace(waterRef(w, w.floorId ? campus.floor(w.floorId)?.level : undefined));
    return entries;
  }

  /** What matches an ask, best first. spotsOnly: rooms and places, no buildings, left out before the cut to MAX. best: only those
   *  matching as well as the first, so Show all on map pins ES's washrooms for "washroom es", not the weaker ones under;
   *  all of them, not cut to MAX: a pin each costs little, and a missing one reads as none there.
   *  tries: how many typos a word may have, the next only when nothing matches with fewer. loose: things some of the words match, the most words first. */
  function run({ q, from, seats = 0, open }: Ask, spotsOnly: boolean, best: boolean, tries = [0, 1, 2], loose = false): Row[] {
    if (!q.trim()) return [];
    const [ax, az] = from ? [from.x, from.z] : origin(), es = spotsOnly || seats ? pool().filter((e) => (!spotsOnly || (e.rank !== "building" && e.rank !== "unit")) && (e.seats ?? 0) >= seats) : pool();
    const query = readQuery(q), hits: [...row: Row, score: number, rank: number][] = [], here = from ? from.site ?? MAIN : ui.get().campus || MAIN;
    const near = (e: Item) => (e.site ?? MAIN) === here || query.terms.includes(words(e.site ?? MAIN)[0]); // "foothills" asks for that campus
    // among equal matches the open ones, if asked for, then the fewest seats that are enough, unless near something, then the nearest
    const order = (e: Item, m: number) => (open ? shut(e.make(""), open) * 1e9 : 0) + (seats && !from ? e.seats! * 1e5 : 0) + m;
    query.codes = new Set(query.terms.filter((t, i, ts) => codes.has(t) && ts[i + 1]?.length !== 1)); // "eng a" is Engineering Block A
    for (const typos of tries) {
      if (hits.length || (typos > 1 && !query.terms.some((t) => t.length >= TWO_TYPOS))) break;
      for (const e of es) {
        const s = score(e, query, typos, loose), m = s && Math.hypot(e.x - ax, e.z - az);
        if (s) hits.push([e, m, order(e, m), s, near(e) || onlyWithin(s) ? s : s - AWAY]);
      }
    }
    hits.sort((a, b) => b[4] - a[4] || a[2] - b[2]);
    // a building lists once: as itself, or else by its best-matching unit
    const listed = new Set<string>(), once = hits.filter(([e]) => !e.id || (!listed.has(e.id) && !!listed.add(e.id)));
    let within = 0;
    return (best ? once.filter((h) => h[3] === once[0][3])
      : once.filter((h) => spotsOnly || query.floor || !onlyWithin(h[3]) || within++ < MAX_WITHIN).slice(0, MAX)).map(([e, m, o]) => [e, m, o]);
  }
  /** One row per key, the first: picking either opens the same thing, and two rows with one key never leave the list again. from: what they are near. */
  function rows(found: Row[], from?: Item): Hit[] {
    const seen = new Set<string>(), h = from?.make(""), by = h ? ` from ${isSpot(h) ? spotName(h) : h.id}` : "";
    return found.map(([e, m]) => e.make(away(m) + by)).filter((x) => !seen.has(hitKey(x)) && !!seen.add(hitKey(x)));
  }
  /** What matches every word of q. */
  const search = (q: string, spotsOnly = false, best = false) => rows(run({ q }, spotsOnly, best));

  /** a, nearest e first. */
  function nearTo(a: Ask, e: Item): Ask {
    const h = e.make("");
    return { ...a, from: e, asked: [`near ${isSpot(h) ? spotName(h) : h.name}`, a.asked].filter(Boolean).join(", ") };
  }
  /** q with its conditions read off; as typed when what it should be near is not found. */
  function ask(typed: string): Ask {
    const { q, near, seats, open } = readConditions(typed), from = near ? run({ q: near }, false, true)[0]?.[0] : undefined;
    if (near && !from) return { q: typed };
    const a: Ask = { q, seats, asked: seats ? `with ${seats} seats or more` : "" };
    if (open) {
      // later than LATE, and until morning, "late" is now
      const now = routeClock(), [day, time] = campusIso(now).split("T"), later = open === "late" && time > "05:00" && time < LATE;
      a.open = later ? fromCampusIso(`${day}T${LATE}`) : now;
      a.asked = [a.asked, later ? `open at ${LATE} first` : "open ones first"].filter(Boolean).join(", ");
    }
    return from ? nearTo(a, from) : a;
  }
  /** What look finds for q with its conditions read off, or else for q as typed. A phrase may hold such words itself: "late night pizza".
   *  "by" is near only when it finds nothing as typed: "bike rack by the library", not "art by" someone. */
  function met(q: string, look: (a: Ask) => Results): Results {
    const first: Ask = needs?.exact(q).length ? { q } : ask(q), asks = [first, ...(first.q === q ? [] : [{ q }]), ...(/ by /i.test(q) ? [ask(q.replace(/ by /i, " near "))] : [])];
    return asks.reduce<Results | null>((r, a) => (r && (r.maybe.length || r.hits.length) ? r : look(a)), null)!;
  }

  /** The phrases for what people need (data/needs_manual.json); none until they are in. */
  let needs: ReturnType<typeof needFinder> | undefined;
  const but = (hits: Hit[], of: Hit[]) => { const keys = new Set(of.map(hitKey)); return hits.filter((h) => !keys.has(hitKey(h))); };
  /** What the needs' own searches find, by a's conditions, the best need's first. */
  const forNeeds = (found: Pick<Need, "key" | "fit">[], a: Ask, spotsOnly: boolean) =>
    rows(found.flatMap(({ key, fit }) => run({ ...a, q: key }, spotsOnly, true, [0]).map((row) => ({ row, fit }))).sort((a, b) => b.fit - a.fit || a.row[2] - b.row[2]).map((x) => x.row), a.from);
  /** The rows of a guess: a few of each need, the best need's first, until there are FEW. best: all of the needs the card has rows of, for the map. */
  function guessed(found: Need[], a: Ask, spotsOnly: boolean, best: boolean): Hit[] {
    let out: Hit[] = [], few = 0;
    for (const { key } of found) {
      const more = but(rows(run({ ...a, q: key }, false, true, [0]), a.from), out);
      out = [...out, ...(best ? more : more.slice(0, EACH))];
      if ((few += Math.min(more.length, EACH)) >= FEW) break;
    }
    return (best ? out : out.slice(0, FEW)).filter((h) => !spotsOnly || isSpot(h));
  }
  /** search, by the conditions q has besides, and with what it may be for: hits match its words, maybe is a guess, to list apart, above them: by a phrase
   *  that says the same ("latte"), or by one near enough where the words match only parts of names, or only with a typo. */
  const find = (q: string, spotsOnly = false, best = false): Results => met(q, (a) => {
    const { asked } = a;
    if (!a.q) return { maybe: [], hits: forNeeds(a.seats ? ANY.seats.map((key, i) => ({ key, fit: -i })) : ANY.open.map((key) => ({ key, fit: 0 })), a, spotsOnly).slice(0, best ? undefined : MAX), asked };
    const got = run(a, spotsOnly, best, [0]), typed = rows(got, a.from), same = forNeeds(needs?.exact(a.q) ?? [], a, spotsOnly);
    if (same.length) {
      // what the words find first is no guess: "computer" lists the computer labs
      const maybe = (typed.length && but(typed.slice(0, 1), same).length ? same : but(same, typed)).slice(0, best ? undefined : FEW);
      return { maybe, hits: but(typed, maybe), asked };
    }
    const odd = needs?.odd(a.q) ?? true, hits = typed.length || !odd ? typed : rows(run(a, spotsOnly, best, [1, 2]), a.from);
    // no guess where the words name the first hit whole, nor above a word that may be mistyped
    const may = hits.length && !(typed.length && (odd || wholly(got[0][0], readQuery(a.q)))) ? needs?.maybe(a.q) ?? [] : [];
    const over = may[0]?.fit >= (typed.length ? SURE : TYPO) && (!spotsOnly || find(q).maybe.length) ? guessed(may, a, spotsOnly, best) : [];
    // nor where both find the same
    const maybe = but(over.slice(0, 3), hits.slice(0, 3)).length < Math.min(over.length, 3) ? [] : over.slice(0, best ? undefined : OVER);
    return { maybe, hits: but(hits, maybe), asked };
  });
  /** For when find has nothing: maybe by what q means or says, with typos also with a word misspelled, or else, with loose, hits: what matches
   *  the most of its words. */
  const guess = (q: string, loose = true, typos = true, spotsOnly = false, best = false): Results => met(q, (a) => {
    const may = needs?.maybe(a.q, typos) ?? [], rest = may.find((n) => n.rest)?.rest;
    const at = !a.from && rest ? run({ q: rest }, false, true, [0])[0]?.[0] : undefined, by = at?.rank === "building" ? nearTo(a, at) : a; // "latte mac hall"
    const maybe = guessed(may, by, spotsOnly, best);
    return { maybe, fit: may[0]?.fit, hits: maybe.length || !loose || blank(a.q) ? [] : rows(run(a, spotsOnly, best, [0], true), a.from), asked: by.asked };
  });
  /** What a list someone picks from shows for q: find's, or a guess; best: only the first kind of them. What
   *  takes the first hit unseen (a link's place, an office's room) must not take a guess: search. */
  function closest(q: string, spotsOnly = false, best = false): Hit[] {
    const sure = find(q, spotsOnly, best), { maybe, hits } = sure.maybe.length || sure.hits.length ? sure : guess(q, true, true, spotsOnly, best);
    return best && maybe.length ? maybe : [...maybe, ...hits];
  }

  /** Every loaded room and place of these kinds, as search lists them but with no distance: what Nearest ranks by the walk. */
  function ofKind(kinds: NearKind[]): Spot[] {
    const bs = [...campus.buildings()], has = (k: NearKind) => kinds.includes(k);
    const washrooms = has("washroom") || has("allGender") ? bs.flatMap((b) => b.floors.flatMap((f) => f.rooms.filter((r) => r[4]).map((r) => ref(b, f, r)))) : [];
    return [
      ...(has("washroom") ? washrooms : washrooms.filter((w) => w.note === ALL_GENDER)),
      ...(has("water") ? (amenities?.water ?? []).map((w) => waterRef(w, w.floorId ? campus.floor(w.floorId)?.level : undefined)) : []),
      ...(has("microwave") ? bs.flatMap((b) => (amenities?.microwave ?? []).filter((m) => m.b === b.id).map((m) => microwaveRef(b, b.entry.center, m.note))) : []),
      ...(has("bench") ? (amenities?.points ?? []).filter((p) => p.kind === "bench").map(pointRef) : []),
      ...places.filter((p) => has(p.kind as NearKind)),
    ];
  }

  return {
    ref,
    search,
    find,
    guess,
    closest,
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
    /** data/room_facts.json; without it rooms are found by number only. */
    setRooms: (r: typeof types) => void (types = r),
    /** data/osm_facts.json; without it things are found by their names and kinds only. */
    setOsm: (o: OsmFacts) => void (osm = o),
    /** data/needs_manual.json and what its words mean (query/needs.ts), once search is first used; without it find has no maybe. */
    setNeeds: (n: ReturnType<typeof needFinder>) => void (needs = n),
  };
}
