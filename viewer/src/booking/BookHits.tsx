// Bookable items as rows of the search list (bookable.ts findItems): one in a room on our plans picks that room, one
// with none opens the library's page for it. "bookable" (the Book a room chip) lists them all.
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

/** hits: from useBookHits. onPick: after a room is picked, e.g. to empty the search field. */
export function BookHits({ hits, onPick }: { hits: Item[]; onPick: () => void }) {
  const d = useBookable();
  if (!d) return null;
  return hits.map((i) => {
    const sub = itemSub(d, i);
    if (!i.label) return <ListItem key={i.eid} label={i.name} description={`${sub} · Not on the map: opens the library's page`}
      startContent={<Disc icon={ExternalLink} hue="green" />} href={itemUrl(i.eid)} target="_blank" rel="noopener noreferrer" />;
    const bName = ui.get().buildings.find((b) => b.id === i.b)?.name ?? i.b!;
    // level is not in the data: picking looks the room up by building, floor and label, and its panel has the level
    const pick = () => {
      actions.pickRoom({ b: i.b!, bName, f: i.f!, level: "", room: i.label! });
      const place = ui.get().place;
      if (place && !("kind" in place)) ui.set({ place: { ...place, eid: i.eid } });
      onPick();
    };
    return <ListItem key={i.eid} label={i.name} description={`${i.b} ${i.label} · ${sub}`} startContent={<Disc icon={CalendarCheck} hue="green" />} onClick={pick} />;
  });
}
