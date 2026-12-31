// Bookable items as rows of the search list (bookable.ts findItems): one in a room on our plans picks that room, one
// with none opens the library's page for it. "bookable" finds them all, as
// one row that opens their own list (BookPanel.tsx).
import { ListItem } from "@astryxdesign/core/List";
import { CalendarCheck, ExternalLink } from "lucide-react";
import { useMemo } from "react";
import { actions, ui } from "../ui/store";
import { Disc } from "../ui/card/Disc";
import { findItems, itemUrl, type Item } from "./bookable";
import { itemSub, useBookable } from "./BookSection";

/** The items q names; none until the data is in. */
export function useBookHits(q: string) {
  const d = useBookable();
  return useMemo(() => (d ? findItems(d, q) : []), [d, q]);
}

/** hits: from useBookHits. onPick: after a room is picked, e.g. to empty the search field. onAll: opens their own list, a row in place of all of them. peek: the row a phone's sheet opens down to. */
export function BookHits({ hits, onPick, onAll, peek }: { hits: Item[]; onPick?: () => void; onAll?: () => void; peek?: number }) {
  const d = useBookable();
  if (!d) return null;
  if (onAll && hits.length === d.items.length) return <ListItem label="Book a room" description={`All ${hits.length} rooms and spaces to book`} startContent={<Disc icon={CalendarCheck} hue="green" />} onClick={onAll} />;
  return hits.map((i, n) => {
    const sub = itemSub(d, i), open = n === peek ? "open" : undefined;
    if (!i.label) return <ListItem key={i.eid} data-peek={open} label={i.name} description={`${sub} · Not on the map: opens the library's page`}
      startContent={<Disc icon={ExternalLink} hue="green" />} href={itemUrl(i.eid, d.groups[i.gid].site)} target="_blank" rel="noopener noreferrer" />;
    const bName = ui.get().buildings.find((b) => b.id === i.b)?.name ?? i.b!;
    // level is not in the data: picking looks the room up by building, floor and label, and its panel has the level
    const pick = () => {
      actions.pickRoom({ b: i.b!, bName, f: i.f!, level: "", room: i.label! });
      const place = ui.get().place;
      if (place && !("kind" in place)) ui.set({ place: { ...place, eid: i.eid } });
      onPick?.();
    };
    return <ListItem key={i.eid} data-peek={open} label={i.name} description={`${i.b} ${i.label} · ${sub}`} startContent={<Disc icon={CalendarCheck} hue="green" />} onClick={pick} />;
  });
}
