import { HStack } from "@astryxdesign/core/HStack";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Clock, DoorClosed, DoorOpen } from "lucide-react";
import type { ReactNode } from "react";
import { Status } from "../../ui/card/Status";
import { newHours, rowWeek } from "./hours/changed";
import type { OpenState } from "./hours/closed";
import { campusClock, printed, type HoursRow } from "./hours/hours";
import { NewHours } from "./hours/NewHours";
import { openLook } from "./openNow";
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
        <Text hasTabularNumbers weight={run.includes(today) ? "semibold" : "normal"}>{week[first].replaceAll("-", "–")}</Text>
      </HStack>
    );
  });
}

/** The building card's first line: open, closing soon or closed, with the schedule by entrance and its caveats a tap away. lib: the
 *  library's live hours for the building, which win over Campus Security's for today; its `body` goes first in the fold. */
export function BuildingHours({ rows, listed, at, state, lib }: { rows: HoursRow[]; listed?: string; at: Date; state: OpenState; lib?: { state: OpenState & { say?: string }; body: ReactNode } }) {
  const look = openLook(lib?.state ?? state, at) ?? { tone: "neutral" as const, say: "Building hours" }, { day } = campusClock(at);
  const changes = rows.flatMap((r) => {
    const c = r.changed && newHours(r.changed.date, rowWeek(r), rowWeek(r.changed.was));
    return c ? [{ ...c, door: r.door }] : [];
  });
  return (
    <HStack gap={2} vAlign="center">
      <StackItem size="fill">
        <Status {...look} icon={look.tone === "neutral" ? Clock : look.tone === "error" ? DoorClosed : DoorOpen}>
          <VStack gap={3} paddingBlock={2}>
            {lib?.body}
            {lib && <Text weight="semibold">Campus Security hours</Text>}
            {rows.map((row, i) => (
              <VStack key={i} gap={1}>
                {(row.door || rows.length > 1) && <Text weight="semibold">{row.door ?? "Building"}</Text>}
                <Week row={row} today={day} />
              </VStack>
            ))}
            <Text type="supporting" hasTabularNumbers>{listed && isOld(listed, LIMIT.hours) ? `Hours from ${listed} · Holidays may differ` : "Holidays may differ"}</Text>
          </VStack>
        </Status>
      </StackItem>
      <NewHours changes={changes} />
    </HStack>
  );
}
