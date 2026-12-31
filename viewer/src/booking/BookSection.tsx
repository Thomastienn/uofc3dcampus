// A bookable room's Book section on its panel, open: which of its spaces, whether that one is free, then a booking card
// (BookCard.tsx) or its free times, each opening its own booking page with that time picked, and the bookings made in this browser for the room.
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Selector, type SelectorOptionType } from "@astryxdesign/core/Selector";
import { Spinner } from "@astryxdesign/core/Spinner";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Clock, ExternalLink, KeyRound } from "lucide-react";
import { useEffect, useState } from "react";
import { Fold } from "../ui/card/Fold";
import { Guess } from "../ui/card/Guess";
import { Status } from "../ui/card/Status";
import { size } from "../ui/Header";
import type { Spot } from "../ui/store";
import { BookCard, FreeDays } from "./BookCard";
import { itemsIn, itemUrl, loadBookable, people, roomAt, type Bookable, type Item } from "./bookable";
import { calgaryNow, dayLabel, fetchGrid, freeByDay, freeLabel, hhmm, REFRESH, roomState, slotState, soonestFree, type Slot } from "./slots";
import type { Group } from "./match";
import { cancelUrl, loadMine } from "./visitor";

/** data/bookable_rooms.json once it is in; null until then or when it is missing. */
export function useBookable() {
  const [d, setD] = useState<Bookable | null>(null);
  useEffect(() => void loadBookable().then(setD), []);
  return d;
}

/** For how many it is, and whether the room it is placed in is our guess. */
const said = (i: Item) => (i.guess ? <>{i.capacity && `${people(i.capacity)} · `}<Guess>Location approximate</Guess></> : i.capacity && people(i.capacity));

/** Booking on the item's own site, in as few steps as it allows: a tap on a free time opens it there with that time picked. from: the day to open on, where an hour is free then. */
function TimeLinks({ group: g, eid, free, now, from }: { group: Group; eid: number; free: Map<string, Slot[]>; now: string; from?: string }) {
  const [picked, setDay] = useState(from), day = picked && free.has(picked) ? picked : [...free.keys()][0], whose = g.site ? "engineering's" : "the library's";
  const out = { size, target: "_blank", rel: "noopener noreferrer" } as const;
  if (!day) return <Button {...out} label={`Book on ${whose} site`} href={itemUrl(eid, g.site)} icon={<ExternalLink size={16} />} />;
  return (
    <VStack gap={4}>
      <FreeDays free={free} now={now} day={day} isPeek={!!from} onPick={setDay} />
      <VStack gap={2}>
        <HStack gap={2} vAlign="center" hAlign="between" wrap="wrap">
          <Text weight="semibold">Start time</Text>
          <HStack gap={1} vAlign="center"><Text type="supporting" color="secondary">{`On ${whose} site`}</Text><ExternalLink size={14} color="var(--color-icon-secondary)" aria-hidden /></HStack>
        </HStack>
        <HStack gap={2} wrap="wrap">
          {free.get(day)!.map((s) => <Button key={s.start} {...out} variant="secondary" className="ui-filter book-time" label={hhmm(s.start)} href={itemUrl(eid, g.site, s.start)} />)}
        </HStack>
        <Text type="supporting" color="secondary">There: {["Submit Times", g.signIn && "UCalgary sign-in", "confirm"].filter(Boolean).join(" › ")}</Text>
      </VStack>
      {g.site && <Text type="supporting" color="secondary">{`Listed under “${g.name}”. Engineering does not say if other faculties may book.`}</Text>}
    </VStack>
  );
}

/** Nothing when the room, or the room a place is, has no bookable items. */
export function BookSection({ place }: { place: Spot }) {
  const d = useBookable(), [f, eid, day] = "kind" in place ? [place.floorId] : [place.f, place.eid, place.day];
  const r = d && f && place.room && roomAt(d, f, place.room);
  return d && r ? <RoomBooking key={`${r.f} ${r.label} ${eid}`} d={d} items={itemsIn(d, r)} picked={eid} day={day} /> : null;
}

/** This week's slots of each of the items' groups, by gid; null for a group that cannot be read. Null until they are in. */
export function useGrids(d: Bookable, items: Item[]) {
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

/** A space's state for the rest of today in the colours of the floor's tints (tints.ts; closed is gray here, purple there), and in words: the state, then when. */
const STATE = { free: ["success", "Free", "today"], booked: ["error", "Booked", "for the rest of today"], closed: ["neutral", "No hours left", "today"] } as const;

/** Booking for a room's items: pick one when it holds several (211, 340). */
function RoomBooking({ d, items, picked, day }: { d: Bookable; items: Item[]; picked?: number; day?: string }) {
  const grids = useGrids(d, items);
  const [eid, setEid] = useState(picked ?? null);
  const [mine, setMine] = useState(loadMine);
  const now = calgaryNow(), today = now.slice(0, 10), yours = mine.filter((b) => b.end > now && items.some((i) => i.eid === b.eid));
  /** The item's state today in a tone and words, and its soonest free hour in words; undefined when its group's times are not in. */
  const look = (i: Item) => {
    const slots = grids?.get(i.gid);
    if (!slots) return;
    const s = roomState(slots.map((s) => ({ ...s, free: slotState(s, now, mine) === "free" })), [i.eid], now);
    const soonest = soonestFree(slots, i.eid, now, mine), free = s === "free", [tone, word, rest] = STATE[s];
    const [say, when] = !soonest ? ["No free hour", "this week"] : [word, free ? `${rest} ${hhmm(soonest.start)}` : rest];
    return { free, tone, say, when, next: freeLabel(soonest, now) };
  };
  // until a space is picked, open on one free later today (one booked here first), as the room's tint says
  useEffect(() => {
    const free = (i: Item) => look(i)?.free;
    if (eid === null && grids) setEid((items.find((i) => d.groups[i.gid]?.oneTap && free(i)) ?? items.find(free) ?? items[0]).eid);
  }, [grids]);
  const item = items.find((i) => i.eid === eid) ?? items[0], slots = grids?.get(item.gid), now1 = look(item), locked = d.groups[item.gid].locked;
  const option = (i: Item) => {
    const l = look(i);
    return { value: String(i.eid), label: i.name, description: l?.next, icon: l && <StatusDot variant={l.tone} label={`${l.say} ${l.when}`} /> };
  };
  // under its group's name, unless it is the only one of its group here
  const options = [...new Set(items.map((i) => i.gid))].flatMap((gid): SelectorOptionType[] => {
    const of = items.filter((i) => i.gid === gid).map(option);
    return of.length > 1 ? [{ type: "section", title: d.groups[gid].name, options: of }] : of;
  });
  return (
    <Fold icon={KeyRound} title={items.length > 1 ? "Book a space" : `Book ${item.name}`} defaultIsOpen
      hint={items.length > 1 ? `${items.length} spaces here` : said(item)}>
      <VStack gap={4} paddingBlockStart={3}>
        {items.length > 1 && <Selector size={size} label="Space" value={String(item.eid)} onChange={(v) => v && setEid(+v)} renderValue={(o) => o.label} options={options} />}
        <VStack gap={2} data-peek={picked ? "open" : undefined}>
          {!grids ? <HStack gap={2} vAlign="center"><Spinner size="sm" /><Text color="secondary">Loading free times…</Text></HStack>
            : <Status tone={now1?.tone ?? "neutral"} icon={Clock} say={now1?.say ?? "Free times could not be loaded"} when={now1?.when} sub={items.length > 1 && <Text color="secondary">{said(item)}</Text>} />}
          {!grids && items.length > 1 && <Text color="secondary">{said(item)}</Text>}
          {locked && <Text color="secondary">Locked during your booking? Call Facilities: <Link href={`tel:+1${locked.phone.replace(/\D/g, "")}`}>{locked.phone}</Link></Text>}
        </VStack>
        {grids && (slots && d.groups[item.gid].oneTap ? (
          <BookCard key={item.eid} d={d} item={item} slots={slots.filter((s) => s.eid === item.eid)} mine={mine} onBooked={setMine} from={day} />
        ) : (
          <TimeLinks key={item.eid} group={d.groups[item.gid]} eid={item.eid} free={freeByDay(slots ?? [], item.eid, now, mine)} now={now} from={day} />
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
    </Fold>
  );
}
