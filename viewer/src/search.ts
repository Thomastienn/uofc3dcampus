// Room and place search: map places (poi.ts) and campus places (map/places.ts) collected as the map, models and data load,
// the loaded floors' rooms, and the nearest washrooms, water points and microwaves for an amenity word (map/amenities.ts).
import type { Room } from "./campus/floors";
import type { Built, BuiltFloor, CampusScene } from "./campus/scene";
import { allGenderSet, amenityOf, away, nearest, washroomNote, waterRef, type Amenities, type Amenity } from "./map/amenities";
import { position } from "./map/gps";
import { findPlaces, isPlace } from "./map/places";
import { findPois, norm } from "./map/poi";
import { ui, type PoiRef, type RoomRef, type Spot } from "./ui/store";

/** target: the view's centre on the ground, where "nearest" measures from when nothing else says. */
export function campusSearch(campus: CampusScene, target: () => { x: number; z: number }) {
  /** Map places search finds (poi.ts), filled as the map and the models load. */
  const places: PoiRef[] = [];
  let amenities: Amenities | null = null, allGender = new Set<string>();

  const ref = (b: Built, f: BuiltFloor, r: Room): RoomRef =>
    ({ b: b.id, bName: b.name, f: f.id, level: f.level, room: r[0], ...(r[4] && { note: washroomNote(allGender, b.id, r[0]) }) });

  /** Rooms matching q (building code plus room, or the room alone), at most 30. */
  function searchRooms(query: string): RoomRef[] {
    const q = norm(query), hits: RoomRef[] = [];
    if (q) for (const b of campus.buildings()) for (const f of b.floors) for (const r of f.rooms) {
      if (hits.length >= 30) return hits;
      if (norm(b.id + r[0]).includes(q) || norm(r[0]).startsWith(q)) hits.push(ref(b, f, r));
    }
    return hits;
  }

  /** Where "nearest" measures from: the GPS fix on campus, else the picked place, the selected building, the view's centre. */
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

  /** Nearest washrooms or water points, with their distance. */
  function searchAmenity(kind: Amenity): Spot[] {
    const at = origin();
    if (kind === "water")
      return nearest(amenities?.water ?? [], at, (w) => [w.x, w.z]).map(([w, m]) => {
        const p = waterRef(w, w.floorId ? campus.floor(w.floorId)?.level : undefined);
        return { ...p, sub: p.sub + away(m) };
      });
    if (kind !== "washroom") return [];
    const all = [...campus.buildings()].flatMap((b) => b.floors.flatMap((f) => f.rooms.filter((r) => r[4]).map((r) => [b, f, r] as const)));
    return nearest(all, at, ([, , r]) => [r[1], r[2]]).map(([[b, f, r], m]) => {
      const s = ref(b, f, r);
      return { ...s, note: s.note + away(m) };
    });
  }

  return {
    ref,
    add: (p: PoiRef[]) => void places.push(...p),
    /** data/amenities.json; without it washrooms still list, with no gender. */
    setAmenities: (a: Amenities) => void ((amenities = a), (allGender = allGenderSet(a))),
    search(q: string): Spot[] {
      const a = amenityOf(q);
      const others = places.filter((p) => !isPlace(p));
      return [...(a ? searchAmenity(a) : []), ...findPlaces(places, q, origin()), ...findPois(others, q), ...searchRooms(q)];
    },
    buildings(q: string) {
      if (amenityOf(q) !== "microwave" || !amenities) return [];
      const bs = amenities.microwave.flatMap((m) => { const b = campus.buildingOf(m.b); return b ? [{ b, note: m.note }] : []; });
      return nearest(bs, origin(), (x) => x.b.entry.center).map(([{ b, note }, m]) => ({ id: b.id, name: b.name, sub: `Microwaves · ${note}${away(m)}` }));
    },
  };
}
