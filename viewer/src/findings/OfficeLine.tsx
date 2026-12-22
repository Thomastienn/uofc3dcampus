// Where a section's teacher has their office, under their name on the course card, and its sources. The staff directory in search is staff/, which this is not joined to.
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { Fragment } from "react";
import { readOn, type FactSource } from "../campus/facts/sources";
import { instructors, type Section } from "../courses/courses";
import { actions, isSpot, type RoomRef } from "../ui/store";
import type { Office } from "./found";

/** The room as our plans have it; undefined where they do not, so the line is plain text. */
export function roomOf({ building, room }: Pick<Office, "building" | "room">): RoomRef | undefined {
  const hit = building && room ? actions.search(`${building} ${room}`, true)[0] : undefined;
  return hit && isSpot(hit) && !("kind" in hit) && hit.b === building && hit.room.toUpperCase() === room!.toUpperCase() ? hit : undefined;
}
const officesOf = (o: Office | undefined) => (o ? [o, ...(o.also ?? [])].filter((x) => x.building) : []);
/** who: their name, where the section has several teachers. */
export function OfficeLine({ office, who, onRoom }: { office: Office; who?: string; onRoom: (r: RoomRef) => void }) {
  const all = officesOf(office);
  if (!all.length) return null;
  return (
    <Text color="secondary">
      {who ? `${who}: office ` : "Office "}
      {all.map((o, i) => {
        const at = [o.building, o.room].filter(Boolean).join(" "), to = roomOf(o);
        return <Fragment key={i}>{i > 0 && " or "}{to ? <Link href={`?${new URLSearchParams({ place: at })}`} onClick={(e) => (e.preventDefault(), onRoom(to))}>{at}</Link> : at}</Fragment>;
      })}
    </Text>
  );
}

/** One row per page the offices shown were read from. */
export const officeSources = (offices: Record<string, Office> | undefined, sections: Section[]): FactSource[] =>
  [...new Map(sections.flatMap(instructors).flatMap((n) => officesOf(offices?.[n]).map((o) => [o.url, o] as const))).values()].map((o) => (
    { what: "Office", kind: "fact", source: o.unit ?? "University of Calgary directory", url: o.url, date: readOn(o.read) }));
