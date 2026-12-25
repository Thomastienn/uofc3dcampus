import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";
import { Layers, LogOut, Signpost, Toilet, Trees, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { loadRoomFacts, roomFile } from "../../campus/facts/facts";
import { capacity, typeLabel } from "../../campus/facts/roomFacts";
import { FLOOR_ICON } from "../../route/walkthrough/Steps";
import { Disc, type Hue } from "../../ui/card/Disc";
import { size } from "../../ui/Header";
import type { Explorer } from "../explore";
import type { Amenity } from "../../campus/plan/key";
import type { Location } from "../places";
import { accent } from "../indoor/surfaces/palette";

/** What a room is used for, where a source says so. */
function useOf(id: string) {
  const f = roomFile?.rooms[id], type = f && typeLabel(f), seats = f && capacity(f);
  return [type, seats && `${seats} seats`].filter(Boolean).join(" · ");
}

/** The building, the space walked in and what is beside it, kept up to date while walking. */
export function Where({ game, indoor, open }: { game: Explorer; indoor: Location; open(panel: "levels" | "near" | null): void }) {
  const { here } = game, [, loaded] = useState(roomFile), [said, say] = useState("");
  useEffect(() => { void loadRoomFacts().then(loaded); }, []);
  const place = here?.name ?? `Floor ${indoor.level}`;
  // Read out where the walker stops, not every space they pass.
  useEffect(() => {
    const t = setTimeout(say, 1500, `${place}, ${indoor.name}, floor ${indoor.level}`);
    return () => clearTimeout(t);
  }, [place, indoor.floor]);
  return <Card className="explore-title" elevation="med" padding={3}>
    <VStack gap={2}>
      <HStack gap={1.5} vAlign="center">
        <Text className="explore-code" type="supporting" weight="bold" style={{ background: accent(indoor.id) }}>{indoor.id}</Text>
        <Text type="supporting" color="secondary" maxLines={1}>{indoor.name}</Text>
      </HStack>
      <VStack gap={0} className="explore-here">
        <Text weight="bold" type="large">{place}</Text>
        <Text type="supporting" color="secondary" maxLines={1}>
          {[here?.by ?? (here?.room && useOf(`${indoor.id} ${here.room}`)), game.faces && `Facing ${game.faces}`].filter(Boolean).join(" · ")}
        </Text>
      </VStack>
      <HStack vAlign="center" gap={2}>
        <Button label={`Floor ${indoor.level}`} size={size} icon={<Layers size={16} />} onClick={() => open("levels")} />
        <Button label="Nearest" size={size} icon={<Signpost size={16} />} onClick={() => open("near")} />
        <Button label="Outside" size={size} icon={<Trees size={16} />} onClick={() => { open(null); game.outside(); }} />
      </HStack>
    </VStack>
    <VisuallyHidden as="div"><span role="status">{said}</span></VisuallyHidden>
  </Card>;
}

/** As a route's steps show them (route/walkthrough/Steps.tsx), a washroom as search does. */
const LOOK: Record<Amenity, [LucideIcon, Hue]> = { stair: [FLOOR_ICON("stair", false), "cyan"], elevator: [FLOOR_ICON("elevator", false), "cyan"], washroom: [Toilet, "purple"], exit: [LogOut, "purple"] };

/** The nearest way up, washroom and way out, by the walk. A pick stands the walker in front of it. */
export function Nearest({ game, close }: { game: Explorer; close(): void }) {
  const [list] = useState(() => game.nearest());
  if (!list.length) return <Text color="secondary">The plan of this floor marks no stairs, elevators, washrooms or exits.</Text>;
  return <VStack gap={1}>
    <Text weight="bold">Nearest from here</Text>
    <List density="balanced" edge="flush">
      {list.map((n) => {
        const [icon, hue] = LOOK[n.kind], level = game.indoor?.floors.find((f) => f.id === n.floor)?.level;
        return <ListItem key={n.kind} label={n.name} description={n.by && `Floor ${level}, by ${n.by}`} startContent={<Disc icon={icon} hue={hue} />}
          endContent={<Text type="supporting" color="secondary" hasTabularNumbers>{n.metres} m</Text>}
          onClick={() => { close(); game.near(n); }} />;
      })}
    </List>
    <Text type="supporting" color="secondary">{list.some((n) => n.kind === "exit") ? "Pick one to stand in front of it." :
      "Pick one to stand in front of it. No exit is mapped for this building: Outside takes you out."}</Text>
  </VStack>;
}
