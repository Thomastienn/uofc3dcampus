// Under a place card's drop-in line (campus/facts/RoomFacts.tsx): who gets in, and the times to come by day, folded.
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { hhmm } from "../booking/slots";
import { wall, type DropIns } from "./sessions";

const time = (ms: number) => hhmm(wall(ms));

export function DropInTimes({ drop }: { drop: DropIns }) {
  return (
    <VStack gap={1}>
      <Text type="supporting">{drop.access}</Text>
      {!!drop.days.length && (
        <Collapsible defaultIsOpen={false} trigger={<Text type="supporting">{drop.times.replace(/^./, (c) => c.toUpperCase())}</Text>}>
          <VStack gap={3} paddingBlock={1}>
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
        </Collapsible>
      )}
    </VStack>
  );
}
