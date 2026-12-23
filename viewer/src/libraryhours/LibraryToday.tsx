// The library's own hours in a card's hours fold: its week, and the units under it (service desks, cafe, galleries) today,
// folded. Shown only once the hours are in (live.ts), so a card without them reads as before.
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { useSyncExternalStore } from "react";
import { dayLabel } from "../booking/slots";
import { campusIso } from "../campus/facts/hours/hours";
import { libraryHours } from "./live";
import { libraryOf } from "./place";
import type { Day, LibraryHours, Unit } from "./read";
import { unitName } from "./map";
import { unitAt } from "./state";

const off = () => () => {};
/** The hours as the app holds them, read while the card is up (`on`: it is a library's). null until they are in, or when they cannot be had. */
export const useLibraryHours = (on: boolean): LibraryHours | null => useSyncExternalStore(on ? libraryHours.subscribe : off, libraryHours.get);

/** The library's words for a day, with a dash for its hyphen. */
const said = (d: Day) => d.rendered.replace(" - ", " – ");
const dateOf = (at: Date) => campusIso(at).slice(0, 10);
const day = (u: Unit, at: Date) => u.days.find((d) => d.date === dateOf(at));

/** Each unit under a library with its hours today, one row each; a unit with no hours set has none. */
function Units({ kids, at }: { kids: Unit[]; at: Date }) {
  const rows = kids.flatMap((u) => { const d = day(u, at); return d && d.status !== "not-set" ? [[unitName(u), said(d)]] : []; });
  if (!rows.length) return null;
  return (
    <Collapsible defaultIsOpen={false} trigger={<Text type="supporting">Services today</Text>}>
      <VStack gap={1} paddingBlock={1}>
        {rows.map(([name, hours]) => (
          <HStack key={name} gap={2} vAlign="start">
            <StackItem size="fill"><Text type="supporting">{name}</Text></StackItem>
            <Text type="supporting" hasTabularNumbers>{hours}</Text>
          </HStack>
        ))}
      </VStack>
    </Collapsible>
  );
}

/** The days the library gave for a unit from today on, one row each ("Today", "Tomorrow", "Thu, Dec 17"). */
export function LibraryWeek({ unit, at }: { unit: Unit; at: Date }) {
  const today = dateOf(at), days = unit.days.filter((d) => d.date >= today).slice(0, 7);
  return (
    <VStack gap={1}>
      <Text weight="semibold">Library hours</Text>
      {days.map((d) => (
        <HStack key={d.date} gap={2} hAlign="between">
          <Text color="secondary">{dayLabel(d.date, today)}</Text>
          <Text hasTabularNumbers weight={d.date === today ? "semibold" : "normal"}>{d.rendered ? said(d) : "Not set"}</Text>
        </HStack>
      ))}
    </VStack>
  );
}

/** The folded part of a building's or place's hours: the week, then the units under the library today. */
export function LibraryBody({ to, at }: { to: { building?: string; placeId?: string }; at: Date }) {
  const l = libraryOf(useLibraryHours(true), to);
  return l && <VStack gap={3}><LibraryWeek unit={l.unit} at={at} /><Units kids={l.kids} at={at} /></VStack>;
}

/** Today's hours of a place as the library words them; undefined on a closed day, which its state already says. */
export function saidOn(h: LibraryHours, to: { placeId: string }, at: Date): string | undefined {
  const l = libraryOf(h, to), d = l && day(l.unit, at);
  return d && d.status !== "closed" && !unitAt(l.unit, at).say && d.rendered ? said(d) : undefined;
}
