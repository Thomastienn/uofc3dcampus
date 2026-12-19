// Furniture hints from public listings for installations without the local Astra export.
// Only named room uses with a seat count. General study areas can be circulation space.
import type { Bookable } from "../../booking/match.ts";
import type { Place } from "../../map/places/places.ts";
import type { RoomUse } from "./recipes.ts";

function studyUse(note: string) {
  if (/\bClassroom$/.test(note)) return "CLAS";
  if (/\bComputer Lab$/.test(note)) return "COMPUTER LAB";
  if (/\b(Breakout|Reading) Room$/.test(note) || note === "Schulich - Workroom (Bookable Online)" ||
      note === "Meeting Room - Science Collaborative Space") return "MEETING ROOM";
}

export function studyFurniture(places: Place[], bookable: Bookable) {
  const rooms = new Map<string, RoomUse>();
  function add(floor: string, label: string, use: string, cap: unknown) {
    if (typeof cap === "number" && Number.isSafeInteger(cap) && cap > 0)
      rooms.set(`${floor} ${label.toUpperCase()}`, { use, cap });
  }
  for (const item of bookable.items) {
    if (item.guess || !item.f || !item.label) continue;
    const group = bookable.groups[item.gid]?.name;
    if (group === "Workrooms" || group === "Meeting rooms") add(item.f, item.label, "MEETING ROOM", item.capacity);
  }
  // after the bookings: this list counts seats, a booking's capacity is how many may book (EEEL 258: 10 seats, capacity 1)
  for (const p of places) {
    if (p.kind !== "study" || p.precision !== "room" || !p.floorId || !p.room) continue;
    const use = studyUse(String(p.attrs?.NOTES ?? "").trim());
    if (use) add(p.floorId, p.room, use, p.attrs?.CAPACITY);
  }
  return (floor: string, label: string) => rooms.get(`${floor} ${label.toUpperCase()}`);
}
