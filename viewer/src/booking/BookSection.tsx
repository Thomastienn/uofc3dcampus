// A bookable room's Book section on its panel: the library's items in it, each linking to its booking page.
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ExternalLink } from "lucide-react";
import { useEffect, useState } from "react";
import type { RoomRef } from "../ui/store";
import { itemsIn, itemUrl, loadBookable, roomAt, type Bookable, type BookableRoom, type Item } from "./bookable";

/** data/bookable_rooms.json once it is in; null until then or when it is missing. */
export function useBookable() {
  const [d, setD] = useState<Bookable | null>(null);
  useEffect(() => void loadBookable().then(setD), []);
  return d;
}

/** Group, capacity, and whether the room it is placed in is our guess. */
export const itemSub = (d: Bookable, i: Item) =>
  [d.groups[i.gid]?.name, i.capacity && `Capacity ${i.capacity}`, i.guess && "Location approximate"].filter(Boolean).join(" · ");

/** Nothing when the room has no bookable items. */
export function BookSection({ room }: { room: RoomRef }) {
  const d = useBookable(), r = d && roomAt(d, room.f, room.room);
  return d && r ? <RoomBooking d={d} room={r} items={itemsIn(d, r)} /> : null;
}

/** The items of a bookable room. */
function RoomBooking({ d, items }: { d: Bookable; room: BookableRoom; items: Item[] }) {
  return (
    <VStack gap={1}>
      <Text weight="semibold">Book</Text>
      <List density="compact">
        {items.map((i) => <ListItem key={i.eid} label={i.name} description={itemSub(d, i)} href={itemUrl(i.eid)} target="_blank" rel="noopener noreferrer"
          endContent={<ExternalLink size={16} aria-label="Opens the library's booking page in a new tab" />} />)}
      </List>
    </VStack>
  );
}
