// Search, fzf style: every building, loaded room, map place (poi.ts, map/places/places.ts) and water point is a few lines of
// text scored by match.ts; best first, the nearer one first on a tie. A kind's category words (WORDS in map/places/places.ts
// and map/places/amenities.ts) are part of its text, so "coffee" finds cafés and "toilet" washrooms; so is a room's
// building name, so "craigie 110" finds CHC 110.
import type { Room } from "./campus/floors";
import type { Built, BuiltFloor, CampusScene } from "./campus/scene";
import { siteOf } from "./campus/sites.ts";
import { allGenderSet, away, washroomNote, waterRef, WORDS as AMENITY_WORDS, type Amenities } from "./map/places/amenities.ts";
import { position } from "./map/location/gps.ts";
import { matchScore, prep, type Prepared } from "./map/places/match.ts";
import { WORDS as PLACE_WORDS } from "./map/places/places.ts";
import { ui, type Hit, type PoiRef, type RoomRef } from "./ui/store.ts";

/** Results shown at most. */
const MAX = 50;
/** Each kind's category words, e.g. cafe: food, eat, lunch, coffee, cafe; each its own key, so no match spans two. */
const TAGS: Record<string, string[]> = {};
for (const [w, ks] of Object.entries(PLACE_WORDS)) for (const k of ks) (TAGS[k] ??= []).push(w);
for (const [w, a] of Object.entries(AMENITY_WORDS)) (TAGS[a] ??= []).push(w);

/** A category word scores one word-start bonus (match.ts) under the same match in a name, as Algolia ranks a match in a
 *  more important field first: the washrooms' "loo" goes under "Lot 10" for "lo", but whole "toilet" still beats a
 *  name that only has its letters scattered. */
const TAG_PENALTY = 8;

/** One thing search can list: its names and category words folded once (match.ts), where it is, and how to make its
 *  result at a distance. */
interface Entry { keys: Prepared[]; tags: Prepared[]; x: number; z: number; make: (m: number) => Hit; building: boolean }

/** target: the view's centre on the ground, where distances measure from when nothing else says. */
export function campusSearch(campus: CampusScene, target: () => { x: number; z: number }) {
  /** Map places search finds (poi.ts), filled as the map and the models load; one per kind, name and spot. */
  const places: PoiRef[] = [], seen = new Set<string>();
  let amenities: Amenities | null = null, allGender = new Set<string>();

  const ref = (b: Built, f: BuiltFloor, r: Room): RoomRef =>
    ({ b: b.id, bName: b.name, f: f.id, level: f.level, room: r[0], ...(r[4] && { note: washroomNote(allGender, b.id, r[0]) }) });

  /** Where distances measure from: the GPS fix on campus, else the picked place, the selected building, the view's centre. */
  function origin(): [number, number] {
    const { gps, place } = ui.get(), p = position();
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
    const bs = [...campus.buildings()], now = `${bs.length}|${places.length}|${!!amenities}`;
    if (now === stamp) return entries;
    (stamp = now), (entries = []);
    const add = (keys: string[], tags: string[], x: number, z: number, make: (m: number) => Hit, building = false) =>
      entries.push({ keys: keys.map(prep), tags: tags.map(prep), x, z, make, building });
    const microwaves = new Map(amenities?.microwave.map((m) => [m.b, m.note]));
    for (const b of bs) {
      const [x, z] = b.entry.center, mw = microwaves.get(b.id), site = siteOf(b.id);
      // its campus too: "foothills" lists the Foothills buildings
      add(site ? [b.id, b.name, site] : [b.id, b.name], mw ? TAGS.microwave : [], x, z,
        (m) => ({ id: b.id, name: b.name, sub: [b.id, siteOf(b.id), mw && `Microwaves · ${mw}`].filter(Boolean).join(" · ") + away(m) }), true);
      // by its building's name too, as a tag: "craigie" lists Craigie Hall, then its rooms under every building that matches
      for (const f of b.floors) for (const r of f.rooms) add([`${b.id} ${r[0]}`], [`${b.name} ${r[0]}`, ...(r[4] ? TAGS.washroom : [])], r[1], r[2], (m) => {
        const s = ref(b, f, r);
        return s.note ? { ...s, note: s.note + away(m) } : s;
      });
    }
    // a place's sub starts with what it is: "Café", "Bus stop 5408", "Parking", "Public art"
    for (const p of places) add([p.name, p.sub.split(" · ")[0]], TAGS[p.kind] ?? [], p.x, p.z, (m) => ({ ...p, sub: p.sub + away(m) }));
    for (const w of amenities?.water ?? []) add([w.name, "Drinking water"], TAGS.water, w.x, w.z, (m) => {
      const p = waterRef(w, w.floorId ? campus.floor(w.floorId)?.level : undefined);
      return { ...p, sub: p.sub + away(m) };
    });
    return entries;
  }

  /** spotsOnly: rooms and places, no buildings (a route's start), left out before the cut to MAX. */
  function search(q: string, spotsOnly = false): Hit[] {
    if (!q.trim()) return [];
    const [ax, az] = origin(), es = spotsOnly ? pool().filter((e) => !e.building) : pool();
    let hits: [e: Entry, score: number, m: number][] = [];
    const run = (q: string) => {
      for (const e of es) {
        let s = 0;
        for (const k of e.keys) s = Math.max(s, matchScore(q, k));
        for (const k of e.tags) s = Math.max(s, matchScore(q, k) - TAG_PENALTY);
        if (s > 0) hits.push([e, s, Math.hypot(e.x - ax, e.z - az)]);
      }
    };
    run(q);
    // A typo: nothing matches, so try the query less each one letter. A match already skips letters, so this finds a
    // swapped ("criagie"), wrong ("craogie") or extra ("craiggie") letter; from 4 letters, shorter finds anything.
    // shortcut: one pass over everything per letter (~4 ms each on 20k rooms), retry word by word if long misses lag
    if (!hits.length && q.trim().length >= 4) {
      for (let i = 0; i < q.length; i++) if (q[i].trim()) run(q.slice(0, i) + q.slice(i + 1));
      const best = new Map<Entry, (typeof hits)[number]>();
      for (const h of hits) if (h[1] > (best.get(h[0])?.[1] ?? 0)) best.set(h[0], h);
      hits = [...best.values()];
    }
    return hits.sort((a, b) => b[1] - a[1] || a[2] - b[2]).slice(0, MAX).map(([e, , m]) => e.make(m));
  }

  return {
    ref,
    search,
    /** OSM maps some places twice, and the models may add theirs again: one per kind, name and spot. */
    add: (ps: PoiRef[]) => {
      for (const p of ps) {
        const k = `${p.kind}|${p.name}|${Math.round(p.x)},${Math.round(p.z)}`;
        if (!seen.has(k)) seen.add(k), places.push(p);
      }
    },
    /** data/amenities.json; without it washrooms still list, with no gender. */
    setAmenities: (a: Amenities) => void ((amenities = a), (allGender = allGenderSet(a))),
  };
}
