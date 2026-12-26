import { HStack } from "@astryxdesign/core/HStack";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Clock, DoorClosed, DoorOpen } from "lucide-react";
import type { ReactNode } from "react";
import { Status } from "../../ui/card/Status";
import { ui } from "../../ui/store";
import { newHours, rowWeek } from "./hours/changed";
import type { OpenState } from "./hours/closed";
import { dayOff, holidayAhead, holidayRows } from "./hours/dated";
import { campusClock, campusIso, printed, type HoursRow } from "./hours/hours";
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

/** What the hours list says of a day out of the ordinary, under the state (hours/dated.ts dayOff). */
export const OwnWords = ({ words }: { words: string[] }) => words.map((x) => <Text key={x} type="supporting" weight="semibold" hasTabularNumbers>{x}</Text>);

/** The building card's first line: open, closing soon or closed, with the schedule by entrance and its caveats a tap away. lib: the
 *  library's live hours for the building, which win over Campus Security's for today; its `body` goes first in the fold. */
export function BuildingHours({ rows, listed, at, state, lib }: { rows: HoursRow[]; listed?: string; at: Date; state: OpenState; lib?: { state: OpenState & { say?: string }; body: ReactNode } }) {
  const today = campusIso(at).slice(0, 10), { unlisted, words } = dayOff(rows, today, ui.get().academic, state), { day } = campusClock(at);
  const look = openLook(lib?.state ?? state, at) ?? { tone: "neutral" as const, say: unlisted ? "Hours not listed today" : "Building hours" };
  // the holiday column is read and still says something of the days to come
  const holidays = rows.every((r) => r.said) && rows.some((r) => holidayAhead(r, today));
  const caveats = [listed && isOld(listed, LIMIT.hours) && `Hours from ${listed}`, !holidays && "Holidays may differ"].filter(Boolean).join(" · ");
  const changes = rows.flatMap((r) => {
    const c = r.changed && newHours(r.changed.date, rowWeek(r), rowWeek(r.changed.was));
    return c ? [{ ...c, door: r.door }] : [];
  });
  return (
    <HStack gap={2} vAlign="center">
      <StackItem size="fill">
        <Status {...look} icon={look.tone === "neutral" ? Clock : look.tone === "error" ? DoorClosed : DoorOpen} sub={!lib && <OwnWords words={words} />}>
          <VStack gap={3} paddingBlock={2}>
            {lib?.body}
            {lib && <Text weight="semibold">Campus Security hours</Text>}
            {rows.map((row, i) => (
              <VStack key={i} gap={1}>
                {(row.door || rows.length > 1) && <Text weight="semibold">{row.door ?? "Building"}</Text>}
                {/* a dated day does not go by its week day */}
                <Week row={row} today={row.dates?.[today] ? -1 : day} />
                {holidayAhead(row, today) && (row.said ? holidayRows(row.said, today) : [{ days: "Holidays", hours: row.holiday! }]).map(({ days, hours }) => (
                  <HStack key={days} hAlign="between" gap={2}>
                    <Text color="secondary" hasTabularNumbers>{days}</Text>
                    <Text hasTabularNumbers>{hours}</Text>
                  </HStack>
                ))}
              </VStack>
            ))}
            {caveats && <Text type="supporting" hasTabularNumbers>{caveats}</Text>}
          </VStack>
        </Status>
      </StackItem>
      <NewHours changes={changes} />
    </HStack>
  );
}
