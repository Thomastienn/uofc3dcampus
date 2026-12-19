// A bookable room's Book section on its panel: which of its spaces, whether that one is free, then a booking card
// (BookCard.tsx) or its free hours and the library's own page for it, and the bookings made in this browser for the room.
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { Selector, type SelectorOptionType } from "@astryxdesign/core/Selector";
import { Spinner } from "@astryxdesign/core/Spinner";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ExternalLink } from "lucide-react";
import { useEffect, useState } from "react";
import { size } from "../ui/Header";
import type { Spot } from "../ui/store";
import { BookCard } from "./BookCard";
import { itemsIn, itemUrl, loadBookable, roomAt, type Bookable, type Item } from "./bookable";
import { calgaryNow, dayLabel, fetchGrid, freeDays, freeLabel, hhmm, REFRESH, roomState, slotState, soonestFree, type Slot } from "./slots";
import { cancelUrl, loadMine } from "./visitor";

/** data/bookable_rooms.json once it is in; null until then or when it is missing. */
export function useBookable() {
  const [d, setD] = useState<Bookable | null>(null);
  useEffect(() => void loadBookable().then(setD), []);
  return d;
}

/** Capacity, and whether the room it is placed in is our guess. */
const facts = (i: Item) => [i.capacity && `Capacity ${i.capacity}`, i.guess && "Location approximate"].filter(Boolean).join(" · ");
/** The same after its group's name, left out when it is the item's own. */
export const itemSub = (d: Bookable, i: Item) => {
  const group = d.groups[i.gid]?.name;
  return [group !== i.name && group, facts(i)].filter(Boolean).join(" · ");
};

/** Nothing when the room, or the room a place is, has no bookable items. */
export function BookSection({ place }: { place: Spot }) {
  const d = useBookable(), [f, eid] = "kind" in place ? [place.floorId] : [place.f, place.eid];
  const r = d && f && place.room && roomAt(d, f, place.room);
  return d && r ? <RoomBooking key={`${r.f} ${r.label} ${eid}`} d={d} items={itemsIn(d, r)} picked={eid} /> : null;
}

/** This week's slots of each of the items' groups, by gid; null for a group that cannot be read. Null until they are in. */
function useGrids(d: Bookable, items: Item[]) {
  const [grids, setGrids] = useState<Map<number, Slot[] | null> | null>(null);
  const [tick, setTick] = useState(0);
  const gids = [...new Set(items.map((i) => i.gid))];
  useEffect(() => {
    let live = true;
    const today = calgaryNow().slice(0, 10);
    Promise.all(gids.map((gid) => fetchGrid(d.groups[gid].lid, gid, today, 7).then((s) => [gid, s] as const, () => [gid, null] as const)))
      // a failed re-read keeps the times already shown
      .then((all) => live && setGrids((old) => new Map(all.map(([gid, s]) => [gid, s ?? old?.get(gid) ?? null]))));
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

/** A space's state for the rest of today in the colours of the floor's tints (tints.ts; closed is gray here, purple there), and in words. */
const STATE = { free: ["success", ""], booked: ["error", "Booked for the rest of today"], closed: ["neutral", "No hours left today"] } as const;

/** Booking for a room's items: pick one when it holds several (211, 340). */
function RoomBooking({ d, items, picked }: { d: Bookable; items: Item[]; picked?: number }) {
  const grids = useGrids(d, items);
  const [eid, setEid] = useState(picked ?? null);
  const [mine, setMine] = useState(loadMine);
  const now = calgaryNow(), today = now.slice(0, 10), yours = mine.filter((b) => b.end > now && items.some((i) => i.eid === b.eid));
  /** The item's dot, its soonest free hour in words, and its state today; undefined when its group's times are not in. */
  const look = (i: Item) => {
    const slots = grids?.get(i.gid);
    if (!slots) return;
    const s = roomState(slots.map((s) => ({ ...s, free: slotState(s, now, mine) === "free" })), [i.eid], now);
    const soonest = soonestFree(slots, i.eid, now, mine), [dot, words] = STATE[s], next = freeLabel(soonest, now);
    return { free: s === "free", dot, next, words: s === "free" || !soonest ? next : words };
  };
  // until a space is picked, open on one free later today (one booked here first), as the room's tint says
  useEffect(() => {
    const free = (i: Item) => look(i)?.free;
    if (eid === null && grids) setEid((items.find((i) => d.groups[i.gid]?.oneTap && free(i)) ?? items.find(free) ?? items[0]).eid);
  }, [grids]);
  const item = items.find((i) => i.eid === eid) ?? items[0], slots = grids?.get(item.gid), now1 = look(item), locked = d.groups[item.gid].locked;
  const option = (i: Item) => {
    const l = look(i);
    return { value: String(i.eid), label: i.name, description: l?.next, icon: l && <StatusDot variant={l.dot} label={l.words} /> };
  };
  // under its group's name, unless it is the only one of its group here
  const options = [...new Set(items.map((i) => i.gid))].flatMap((gid): SelectorOptionType[] => {
    const of = items.filter((i) => i.gid === gid).map(option);
    return of.length > 1 ? [{ type: "section", title: d.groups[gid].name, options: of }] : of;
  });
  return (
    <VStack gap={4}>
      {items.length > 1
        ? <Selector size={size} label="Book a space" value={String(item.eid)} onChange={(v) => v && setEid(+v)} renderValue={(o) => o.label} options={options} />
        : <Text weight="semibold">Book {item.name}</Text>}
      <VStack gap={1}>
        {!grids ? <HStack gap={2} vAlign="center"><Spinner size="sm" /><Text color="secondary">Loading free times…</Text></HStack>
          : now1 ? <HStack gap={2} vAlign="center"><StatusDot variant={now1.dot} label={now1.words} /><Text type="large" weight="semibold" hasTabularNumbers>{now1.words}</Text></HStack>
          : <Text weight="semibold">Free times could not be loaded</Text>}
        <Text color="secondary">{facts(item)}</Text>
        {locked && <Text color="secondary">Locked during your booking? Call Facilities: <Link href={`tel:+1${locked.phone.replace(/\D/g, "")}`}>{locked.phone}</Link></Text>}
      </VStack>
      {grids && (slots && d.groups[item.gid].oneTap ? (
        <BookCard key={item.eid} d={d} item={item} slots={slots.filter((s) => s.eid === item.eid)} mine={mine} onBooked={setMine} />
      ) : (
        <>
          {slots && soonestFree(slots, item.eid, now, mine) && (
            <MetadataList title="Free this week">
              {freeDays(slots, item.eid, now, mine).map(([day, hours]) => (
                <MetadataListItem key={day} label={dayLabel(day, today)}><Text hasTabularNumbers>{hours.join(", ")}</Text></MetadataListItem>
              ))}
            </MetadataList>
          )}
          <Button size={size} label="Book on the library's site" href={itemUrl(item.eid)} target="_blank" rel="noopener noreferrer" icon={<ExternalLink size={16} />} />
        </>
      ))}
      {yours.length > 0 && (
        <List density="compact" edge="flush" header={<Text weight="semibold">Booked in this browser</Text>}>
          {yours.map((b) => (
            <ListItem key={b.bookId} label={<Text hasTabularNumbers>{dayLabel(b.start.slice(0, 10), today)} {hhmm(b.start)}–{hhmm(b.end)}</Text>}
              description={items.length > 1 ? items.find((i) => i.eid === b.eid)!.name : undefined}
              endContent={<Link href={cancelUrl(b.bookId)} isExternalLink>Cancel</Link>} />
          ))}
        </List>
      )}
    </VStack>
  );
}
