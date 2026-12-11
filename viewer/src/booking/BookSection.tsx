// A bookable room's Book section on its panel: a booking card (BookCard.tsx) for the library's items in it, the
// bookings made in this browser for the room, and the library's own pages when its times cannot be read.
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Selector } from "@astryxdesign/core/Selector";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ExternalLink } from "lucide-react";
import { useEffect, useState } from "react";
import { size } from "../ui/Header";
import type { RoomRef } from "../ui/store";
import { BookCard } from "./BookCard";
import { itemsIn, itemUrl, loadBookable, roomAt, type Bookable, type Item } from "./bookable";
import { calgaryNow, dayLabel, fetchGrid, freeLabel, hhmm, REFRESH, soonestFree, type Slot } from "./slots";
import { cancelUrl, loadMine } from "./visitor";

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
  return d && r ? <RoomBooking key={`${r.f} ${r.label} ${room.eid}`} d={d} items={itemsIn(d, r)} picked={room.eid} /> : null;
}

/** This week's slots of each of the items' groups, by gid; "error" when a group that books in-app (oneTap) cannot be read,
 *  null for another group that cannot (its times only label its spaces). */
function useGrids(d: Bookable, items: Item[]) {
  const [grids, setGrids] = useState<Map<number, Slot[] | null> | "error" | null>(null);
  const [tick, setTick] = useState(0);
  const gids = [...new Set(items.map((i) => i.gid))];
  useEffect(() => {
    let live = true;
    const today = calgaryNow().slice(0, 10);
    Promise.all(gids.map((gid) => fetchGrid(d.groups[gid].lid, gid, today, 7).then((s) => [gid, s] as const, (e) => {
      if (d.groups[gid]?.oneTap) throw e;
      return [gid, null] as const;
    })))
      // a failed re-read keeps the times already shown
      .then((all) => live && setGrids(new Map(all)), () => live && setGrids((g) => (g instanceof Map ? g : "error")));
    return () => void (live = false);
  }, [d, gids.join(), tick]); // the gids, not the array made anew each render
  // read again while the panel is open, as booking/tints.ts does: every REFRESH in view, at once on coming back after one was skipped
  useEffect(() => {
    let readAt = Date.now();
    const read = () => ((readAt = Date.now()), setTick((t) => t + 1));
    const timer = window.setInterval(() => document.hidden || read(), REFRESH);
    const back = () => !document.hidden && Date.now() - readAt >= REFRESH && read();
    document.addEventListener("visibilitychange", back);
    return () => (clearInterval(timer), document.removeEventListener("visibilitychange", back));
  }, []);
  return grids;
}

/** The items' pages on the library's booking site. */
const LibraryLinks = ({ d, items }: { d: Bookable; items: Item[] }) => (
  <List density="compact">
    {items.map((i) => <ListItem key={i.eid} label={i.name} description={itemSub(d, i)} href={itemUrl(i.eid)} target="_blank" rel="noopener noreferrer"
      endContent={<ExternalLink size={16} aria-label="Opens the library's booking page in a new tab" />} />)}
  </List>
);

/** Booking for a room's items: pick one when it holds several (211, 340). */
function RoomBooking({ d, items, picked }: { d: Bookable; items: Item[]; picked?: number }) {
  const grids = useGrids(d, items);
  const [eid, setEid] = useState(picked ?? null);
  const [mine, setMine] = useState(loadMine);
  const now = calgaryNow(), yours = mine.filter((b) => b.end > now && items.some((i) => i.eid === b.eid));
  /** The item's state this week, as "Free today 18:00"; undefined until its group's times are in. */
  const state = (i: Item) => {
    const s = grids instanceof Map && grids.get(i.gid);
    return s ? freeLabel(soonestFree(s, i.eid, now, mine), now) : undefined;
  };
  // until a space is picked, open on one free later today (one booked here first), as the room's tint says
  useEffect(() => {
    const today = (i: Item) => state(i)?.startsWith("Free today");
    if (eid === null && grids instanceof Map) setEid((items.find((i) => d.groups[i.gid]?.oneTap && today(i)) ?? items.find(today) ?? items[0]).eid);
  }, [grids]);
  const item = items.find((i) => i.eid === eid) ?? items[0], g = d.groups[item.gid];
  if (grids === "error") return <VStack gap={1}><Text weight="semibold">Book</Text><LibraryLinks d={d} items={items} /></VStack>;
  return (
    <VStack gap={3}>
      <Text weight="semibold">Book</Text>
      {items.length > 1 && <Selector size={size} label="Space" value={String(item.eid)} onChange={(v) => v && setEid(+v)}
        options={items.map((i) => ({ value: String(i.eid), label: i.name, description: [state(i), itemSub(d, i)].filter(Boolean).join(" · ") }))} />}
      {!grids ? (
        <HStack gap={2} vAlign="center"><Spinner size="sm" /><Text color="secondary">Loading free times…</Text></HStack>
      ) : !g?.oneTap ? (
        <VStack gap={1}>
          <Text color="secondary">{state(item) && `${state(item)}. `}The library asks more than a name and email for {item.name}: book it on its page.</Text>
          <LibraryLinks d={d} items={[item]} />
        </VStack>
      ) : (
        <BookCard key={item.eid} d={d} item={item} slots={grids.get(item.gid)!.filter((s) => s.eid === item.eid)} mine={mine} onBooked={setMine} />
      )}
      {yours.length > 0 && (
        <VStack gap={1}>
          <Text weight="semibold">Your bookings</Text>
          <List density="compact">
            {yours.map((b) => (
              <ListItem key={b.bookId} label={`${items.find((i) => i.eid === b.eid)!.name} · ${dayLabel(b.start.slice(0, 10), now.slice(0, 10))} ${hhmm(b.start)}–${hhmm(b.end)}`}
                description="Made in this browser" endContent={<Link href={cancelUrl(b.bookId)} isExternalLink>Cancel</Link>} />
            ))}
          </List>
        </VStack>
      )}
    </VStack>
  );
}
