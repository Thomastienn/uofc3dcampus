// A room's facts on its panel, from data/room_facts.json (bake.ts): its type and seats, and for a general-assignment
// classroom the Classroom Search Tool's fields under Details. Nothing when the room has none.
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { Divider } from "@astryxdesign/core/Divider";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { useEffect, useState } from "react";
import { addCredits, type RoomRef } from "../../ui/store";
import type { Credit } from "../../map/places/amenities";
import { capacity, classroomRows, typeLabel, type RoomFacts as Facts } from "./roomFacts";

interface File { credits: Credit[]; rooms: Record<string, Facts> }

let loading: Promise<File | null> | undefined;
const load = () =>
  (loading ??= fetch("/room_facts.json").then((r) => r.json() as Promise<File>)
    .then((f) => (addCredits(f.credits), f)).catch(() => null));

export function RoomFacts({ room }: { room: RoomRef }) {
  const [file, setFile] = useState<File | null>(null);
  useEffect(() => void load().then(setFile), []);
  const f = file?.rooms[`${room.b} ${room.room.toUpperCase()}`];
  if (!f) return null;
  const type = typeLabel(f), seats = capacity(f), c = f.classroom;
  return (
    <VStack gap={3}>
      {(type || seats) && (
        <Text>{type}{seats ? <Text color="secondary" hasTabularNumbers>{`${type ? " · " : ""}Capacity ${seats}`}</Text> : null}</Text>
      )}
      {c && (
        <>
          <Divider />
          <Collapsible defaultIsOpen={false} trigger={<Text weight="semibold">Details</Text>}>
            <VStack gap={3} paddingBlock={2}>
              {classroomRows(c).map(([group, rows]) => (
                <VStack key={group} gap={1}>
                  <Text weight="semibold">{group}</Text>
                  {rows.map(([label, value]) => <Text key={label}><Text color="secondary">{`${label}: `}</Text>{value}</Text>)}
                </VStack>
              ))}
              {c.url && <Link href={c.url} isExternalLink>Photos on the Classroom Search Tool</Link>}
            </VStack>
          </Collapsible>
        </>
      )}
    </VStack>
  );
}
