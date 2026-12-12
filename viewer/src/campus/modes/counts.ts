// What the counting map modes count in each building: study spots, food outlets and classroom seats. Pure (no DOM).
import { capacity, typeLabel, type RoomFacts } from "../facts/roomFacts.ts";
import type { Place, PlaceKind } from "../../map/places/places.ts";

/** How many, by building code; a building with none is left out. */
export type Counts = Record<string, number>;
const sum = (pairs: [b: string | null, n: number][]): Counts => {
  const by: Counts = {};
  for (const [b, n] of pairs) if (b && n) by[b] = (by[b] ?? 0) + n;
  return by;
};
export const placesBy = (places: Place[], kinds: PlaceKind[]) => sum(places.map((p) => [p.b, +kinds.includes(p.kind)]));
/** Seats in classrooms, lecture theatres and seminar rooms; labs, meeting and department rooms are left out. rooms: by "ST 140". */
export const seatsBy = (rooms: Record<string, RoomFacts>) =>
  sum(Object.entries(rooms).map(([id, f]) => [id.split(" ")[0], /^(classroom|lecture|seminar|theatre)/i.test(typeLabel(f) ?? "") ? (capacity(f) ?? 0) : 0]));
