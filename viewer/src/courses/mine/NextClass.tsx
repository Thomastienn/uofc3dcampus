// The rows that open My classes: the next one with where and when, over Recent in the empty search field once some are saved, and the one search finds.
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { CalendarHeart } from "lucide-react";
import { Disc } from "../../ui/card/Disc";
import { nameOf } from "./ics";
import { placeSay, whenSay } from "./mine";
import { useMine } from "./useMine";

export const MineHit = ({ onMine }: { onMine: () => void }) => (
  <ListItem label="My classes" description="When and where your next class is, saved on this device" startContent={<Disc icon={CalendarHeart} hue="blue" />} onClick={onMine} />
);

export function NextClass({ onMine }: { onMine: () => void }) {
  const { list, file, day, today, min } = useMine(), x = day?.list[day.next];
  if (!list.length) return null;
  // its height is the same while it loads, so the topics under it stay put
  return (
    <List density="compact">
      <ListItem label={x ? `${nameOf(x)}${placeSay(x.m) && `, ${placeSay(x.m)}`}` : "My classes"} startContent={<Disc icon={CalendarHeart} hue="blue" />} onClick={onMine}
        description={<Text type="supporting" color="secondary" maxLines={1} hasTabularNumbers>{x ? whenSay(x, day!.date, today, min) : file ? "No more classes this term" : file === null ? "Could not load the schedule" : "Loading…"}</Text>} />
    </List>
  );
}
