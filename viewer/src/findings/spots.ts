// The findings' spots (AEDs, help phones, street counts, busy spots) as places search and the map know. Pure.
import type { Spot } from "../../../schema/findings.ts";
import { latLonToWorld } from "../campus/model.ts";
import type { PoiRef } from "../ui/store.ts";
import { amount, type Found, type FoundSpot } from "./found.ts";

/** A loaded building, as far as a spot needs it: its middle, and its floors' rooms by label, x and z. */
export interface Home { id: string; center: readonly number[]; floors: { id: string; level: string; rooms: readonly (readonly [string, number, number, ...unknown[]])[] }[] }

export const isCount = (s: Pick<Spot, "kind">) => /count|traffic|busy/i.test(s.kind);
/** What a spot is, in the words people search by; undefined for a kind the app has no place for. */
const what = (kind: string) => (/aed|defib/i.test(kind) ? "AED defibrillator" : /phone/i.test(kind) ? "Help phone" : /busy/i.test(kind) ? "Busy spot (guess)" : isCount({ kind }) ? "Street count" : undefined);

/** A spot as a map place; undefined for an unknown kind, or where nothing says where it is. A spot known only by building, or by
 *  floor, says so and stands at the building's middle: a walk there ends at a way in. */
export function spotRef(s: FoundSpot, home?: Home): PoiRef | undefined {
  const kind = what(s.kind), floor = home?.floors.find((f) => f.id === s.floor), room = floor?.rooms.find(([label]) => label.toUpperCase() === s.room?.toUpperCase());
  const at = room ? [room[1], room[2]] : s.at ? latLonToWorld(...s.at) : home?.center;
  if (!kind || !at) return;
  const exact = !!(room || s.at);
  const sub = [kind, s.building && [s.building, floor && `floor ${floor.level}`, room && `room ${room[0]}`].filter(Boolean).join(" "), s.where,
    !exact && (s.where ? "the pin is the middle of the building" : floor ? "exact place not known" : "floor and exact place not known")].filter(Boolean).join(" · ");
  return { kind: isCount(s) ? "count" : "emergency", name: s.name, sub, x: at[0], z: at[1], floorId: floor?.id, within: exact ? undefined : s.building, spotId: s.id };
}

/** Each street count and busy spot, and the number on its tag: its first finding with one. */
export const countTags = (found: Found): [PoiRef, string][] => (found.spots ?? []).filter(isCount).flatMap((s) => {
  const p = spotRef(s), v = found.topics.flatMap((t) => t.by[s.id] ?? []).find((f) => typeof f.value === "number");
  return p ? [[p, v ? (v.mark === "guess" ? "~" : "") + amount(v.value!, v.unit === "%" ? "%" : undefined) : s.name] as [PoiRef, string]] : [];
});
