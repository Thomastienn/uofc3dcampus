// Room and place search: map places (poi.ts) collected as the map and models load, and the loaded floors' rooms.
import type { Room } from "./campus/floors";
import type { Built, BuiltFloor, CampusScene } from "./campus/scene";
import { findPois, norm } from "./map/poi";
import type { PoiRef, RoomRef, Spot } from "./ui/store";

export const ref = (b: Built, f: BuiltFloor, r: Room): RoomRef => ({ b: b.id, bName: b.name, f: f.id, level: f.level, room: r[0] });

export function campusSearch(campus: CampusScene) {
  /** Map places search finds (poi.ts), filled as the map and the models load. */
  const places: PoiRef[] = [];

  /** Rooms matching q (building code plus room, or the room alone), at most 30. */
  function searchRooms(query: string): RoomRef[] {
    const q = norm(query), hits: RoomRef[] = [];
    if (q) for (const b of campus.buildings()) for (const f of b.floors) for (const r of f.rooms) {
      if (hits.length >= 30) return hits;
      if (norm(b.id + r[0]).includes(q) || norm(r[0]).startsWith(q)) hits.push(ref(b, f, r));
    }
    return hits;
  }

  return {
    add: (p: PoiRef[]) => void places.push(...p),
    search: (q: string): Spot[] => [...findPois(places, q), ...searchRooms(q)],
  };
}
