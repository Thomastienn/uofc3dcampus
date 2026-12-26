// What's on, opened from the Events button: today's events, then the week's, a tap opening the event's card. While it is open the soonest ones
// are pinned on the map (moments/marks.ts); closed, the map has none.
import { Heading } from "@astryxdesign/core/Heading";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { CalendarDays } from "lucide-react";
import { useEffect, useState } from "react";
import { Disc } from "../ui/card/Disc";
import { Header } from "../ui/Header";
import { isSpot } from "../ui/store";
import { clock, readWeek } from "./around";
import { placeText, timeText, type Listed } from "./events";
import { locate } from "./locate";
import { soon, type Pin } from "./soon";
import type { Week } from "./week";

/** Places pinned at most: more would bury the map in names. */
const PINS = 8;

/** The places of the soonest events, one pin each. */
function pinsOf(events: Listed[], open: (e: Listed) => void): Pin[] {
  const pins = new Map<string, Pin>();
  for (const e of events) {
    const at = locate(e.where);
    if (!at) continue;
    const key = isSpot(at.to) ? ("kind" in at.to ? at.to.name : `${at.to.b} ${at.to.room}`) : at.to.id;
    if (!pins.has(key)) pins.set(key, { w: at.to, text: e.title, open: () => open(e) });
    if (pins.size === PINS) break;
  }
  return [...pins.values()];
}

export function EventsPanel({ allFound, onClose, onOpen }: { allFound: boolean; onClose: () => void; onOpen: (e: Listed) => void }) {
  const [week, setWeek] = useState<Week | "failed" | null>(null), now = clock();
  useEffect(() => {
    let on = true;
    void readWeek().then((w) => on && setWeek(w ?? "failed"));
    return () => void (on = false);
  }, []);
  useEffect(() => {
    // rooms are found once search has them all
    if (week && week !== "failed" && allFound) soon.set({ pins: pinsOf([...week.today, ...week.week, ...week.next], onOpen) });
  }, [week, allFound]);
  useEffect(() => () => soon.set({ pins: null }), []);
  const parts: [string, Listed[]][] = week && week !== "failed" ? [["Today", week.today], ["In the next 7 days", week.week], ["Coming up", week.next], ["Running for a while", week.running]] : [];
  const shown = parts.filter(([, es]) => es.length);
  return (
    <VStack gap={4}>
      <Header title="What’s on" sub="Public events by clubs and the university" onClose={onClose} />
      {!week ? <Text color="secondary" data-peek="open">Loading…</Text>
        : !shown.length ? <Text color="secondary" data-peek="open">{week === "failed" ? "Events could not be loaded. Try again later." : "Nothing is listed yet."}</Text>
        : shown.map(([title, es], i) => (
          <VStack gap={1} key={title}>
            <Heading level={3}>{title}</Heading>
            <List density="compact" edge="flush">
              {es.map((e, j) => (
                <ListItem key={`${e.feed}/${e.start}/${e.title}`} data-peek={i === 0 && j === Math.min(2, es.length - 1) ? "open" : undefined} label={e.title}
                  description={`${timeText(e, now)} · ${placeText(e)}`} startContent={<Disc icon={CalendarDays} hue="pink" />} onClick={() => onOpen(e)} />
              ))}
            </List>
          </VStack>
        ))}
      <Text type="supporting">Later ones are in search: type “events”, or a club’s name.</Text>
    </VStack>
  );
}
