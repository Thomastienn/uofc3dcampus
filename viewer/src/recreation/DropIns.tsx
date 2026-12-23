// A place card's drop-in section (campus/facts/RoomFacts.tsx): what is on now or next, and folded, who gets in and the times to come by day.
import { HStack } from "@astryxdesign/core/HStack";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { CalendarClock } from "lucide-react";
import { hhmm } from "../booking/slots";
import { Fold } from "../ui/card/Fold";
import { wall, type DropIns } from "./sessions";

const time = (ms: number) => hhmm(wall(ms));

export const DropInTimes = ({ drop }: { drop: DropIns }) => (
  <Fold defaultIsOpen={false} icon={CalendarClock} hue="teal" title={drop.bold} hint={drop.rest.replace(/^· /, "") || undefined}>
    <VStack gap={3}>
      <Text type="supporting">{drop.access}</Text>
      {!!drop.days.length && <Text weight="semibold">{drop.times.replace(/^./, (c) => c.toUpperCase())}</Text>}
      {drop.days.map((d) => (
        <VStack key={d.date} gap={1}>
          <Text type="supporting" weight="semibold">{d.label}</Text>
          {!d.times.length && <Text type="supporting">Closed</Text>}
          {d.times.map((s) => (
            <HStack key={`${s.start}/${s.what}/${s.note}`} gap={2} vAlign="start">
              <StackItem size="fill"><Text type="supporting">{s.note ? `${s.what} · ${s.note}` : s.what}</Text></StackItem>
              <Text type="supporting" hasTabularNumbers>{`${time(s.start)}–${time(s.end)}`}</Text>
            </HStack>
          ))}
        </VStack>
      ))}
    </VStack>
  </Fold>
);
