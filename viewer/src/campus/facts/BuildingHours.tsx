import { Collapsible } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Clock } from "lucide-react";
import type { ReactNode } from "react";
import { newHours, rowWeek } from "./hours/changed";
import type { OpenState } from "./hours/closed";
import { openParts } from "./hours/dining";
import { campusClock, printed, type HoursRow } from "./hours/hours";
import { NewHours } from "./hours/NewHours";
import { isOld, LIMIT } from "./sources";

const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Preserve the original wording when the published schedule can't be parsed in full. */
function Week({ row, today }: { row: HoursRow; today: number }) {
  const week = rowWeek(row);
  return week ? <WeekRows week={week} today={today} /> : <Text>{printed(row)}</Text>;
}

/** Join consecutive days with identical hours, Monday through Sunday. week: each day's hours, Sunday first. */
export function WeekRows({ week, today }: { week: string[]; today: number }) {
  const runs: number[][] = [];
  for (const d of [1, 2, 3, 4, 5, 6, 0]) {
    const run = runs.at(-1);
    if (run && week[run[0]] === week[d]) run.push(d);
    else runs.push([d]);
  }
  return runs.map((run) => {
    const first = run[0], last = run[run.length - 1];
    const name = run.length === 7 ? "Daily" : first === last ? days[first] : `${days[first]}–${days[last]}`;
    return (
      <HStack key={first} hAlign="between" gap={2}>
        <Text color="secondary">{name}</Text>
        <Text hasTabularNumbers weight={run.includes(today) ? "semibold" : "normal"}>{week[first].replace("-", "–")}</Text>
      </HStack>
    );
  });
}

/** Keep the next change visible, with the full schedule by entrance a tap away. lib: the library's live hours for the building,
 *  which win over Campus Security's for today: its `line` says today's hours, its `body` goes first in the fold. */
export function BuildingHours({ rows, listed, at, state, lib }: { rows: HoursRow[]; listed?: string; at: Date; state: OpenState; lib?: { state: OpenState & { say?: string }; line: string; body: ReactNode } }) {
  const open = openParts(lib?.state ?? state, at), { day } = campusClock(at);
  const changes = rows.flatMap((r) => {
    const c = r.changed && newHours(r.changed.date, rowWeek(r), rowWeek(r.changed.was));
    return c ? [{ ...c, door: r.door }] : [];
  });
  return (
    <HStack gap={2} vAlign="start">
      <StackItem size="fill">
        <Collapsible defaultIsOpen={false} trigger={
          <HStack gap={2} vAlign="start">
            <Clock aria-hidden size={18} className="ui-fact-icon"
              style={open ? { color: open.open ? "var(--color-icon-success)" : "var(--color-icon-error)" } : undefined} />
            <VStack gap={0.5}>
              <Text hasTabularNumbers>
                <Text weight="semibold">{open?.state ?? "Building hours"}</Text>
                {open?.when && <Text color="secondary">{`${open.open ? " " : " · "}${open.when}`}</Text>}
              </Text>
              <Text type="supporting" hasTabularNumbers>{lib ? lib.line : listed && isOld(listed, LIMIT.hours) ? `Hours from ${listed} · Holidays may differ` : "Holidays may differ"}</Text>
            </VStack>
          </HStack>
        }>
          <VStack gap={3} paddingBlock={2} paddingInlineStart={6}>
            {lib?.body}
            {lib && <Text weight="semibold">Campus Security hours</Text>}
            {rows.map((row, i) => (
              <VStack key={i} gap={1}>
                {(row.door || rows.length > 1) && <Text weight="semibold">{row.door ?? "Building"}</Text>}
                <Week row={row} today={day} />
              </VStack>
            ))}
          </VStack>
        </Collapsible>
      </StackItem>
      <NewHours changes={changes} />
    </HStack>
  );
}
