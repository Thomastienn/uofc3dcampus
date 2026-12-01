// Buildings and floors as plain data: floor ids, floor heights and room lookups. Kept free of three.js so it tests under node.

import type { RoomRef } from "../ui/store";

/** Labelled space: [label, world x, world z, space id = NavGraph node id, 1 for a washroom]. */
export type Room = [string, number, number, string, 1?];
/** What the lookups need of a floor. */
export interface FloorData {
  id: string;
  /** Metres above the building's ground floor (layout.json), at explode 1. */
  y: number;
  rooms: Room[];
}
/** What the lookups need of a building. */
export interface BuildingData<F extends FloorData = FloorData> {
  id: string;
  /** World y of its ground floor. */
  base: number;
  floors: F[];
}

/** Building code of a floor id ("<building>/<floor>"). */
export const buildingId = (floorId: string) => floorId.split("/")[0];

/** A floor by id, with its building; undefined when either is not loaded. */
export function floorIn<B extends BuildingData>(built: Map<string, B>, floorId: string): [B, B["floors"][number]] | undefined {
  const b = built.get(buildingId(floorId)), f = b?.floors.find((f) => f.id === floorId);
  return b && f ? [b, f] : undefined;
}

/** World y of a floor at floor spacing ex: its building's ground floor plus its height times ex. */
export const floorY = (b: BuildingData, f: FloorData, ex: number) => b.base + f.y * ex;

/** The scene's room for a UI room ref. */
export function resolve<B extends BuildingData>(built: Map<string, B>, r: RoomRef): [B, B["floors"][number], Room] | null {
  const b = built.get(r.b), f = b?.floors.find((x) => x.id === r.f), room = f?.rooms.find((x) => x[0] === r.room);
  return b && f && room ? [b, f, room] : null;
}
