// What's on, opened from the Events button: today's events, then the week's and every later one, a tap opening the event's card. While it is open the soonest ones
// are pinned on the map (notes/marks.ts); closed, the map has none.
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { VStack } from "@astryxdesign/core/VStack";
import { Pizza } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { cardQuery } from "../camera/cardLink";
import { Sources } from "../campus/facts/Sources";
import { readOn } from "../campus/facts/sources";
import { Header, size } from "../ui/Header";
import { clock, readWeek } from "./around";
import { Perks } from "./EventHits";
import { dayOf, PERKS, placeText, type Listed } from "./events";
import { FEEDS } from "./feeds";
import { pinsOf } from "./locate";
import { soon } from "./soon";
import { rowTime, withPerk, type Week } from "./week";

/** Later events shown at first and added by each tap on Show more. */
const ROWS = 30;

export function EventsPanel({ allFound, onClose, onOpen }: { allFound: boolean; onClose: () => void; onOpen: (e: Listed) => void }) {
  const [all, setWeek] = useState<Week | "failed" | null>(null), [more, setMore] = useState(ROWS), [food, setFood] = useState(false), now = clock();
  const fed = useMemo(() => (all && all !== "failed" ? withPerk(all, "food", clock()) : null), [all]), week = food ? fed : all;
  useEffect(() => {
    let on = true;
    void readWeek().then((w) => on && setWeek(w ?? "failed"));
    return () => void (on = false);
  }, []);
  useEffect(() => {
    // rooms are found once search has them all
    if (week && week !== "failed" && allFound) soon.set({ pins: pinsOf(week.today.length || week.week.length ? [...week.today, ...week.week] : week.later, onOpen) });
  }, [week, allFound]);
  useEffect(() => () => soon.set({ pins: null }), []);
  const parts: [string, Listed[]][] = week && week !== "failed" ? [["Today", week.today], ["In the next 7 days", week.week], ["Later", week.later], ["Running for a while", week.running]] : [];
  const shown = parts.filter(([, es]) => es.length);
  return (
    <VStack gap={4}>
      <Header title="What’s on" share={cardQuery({ card: "list", id: "events" })} onClose={onClose} />
      {fed && Object.values(fed).some((es) => es.length) && <HStack><ToggleButton size={size} label={PERKS.food} icon={<Pizza size={18} />} isPressed={food} onPressedChange={(on) => (setFood(on), setMore(ROWS))} /></HStack>}
      {!week ? <Text color="secondary" data-peek="open">Loading…</Text>
        : !shown.length ? <Text color="secondary" data-peek="open">{week === "failed" ? "Events could not be loaded. Try again later." : "Nothing is listed yet."}</Text>
        : shown.map(([title, es], i) => (
          <VStack gap={1} key={title}>
            <Heading level={3}>{title}</Heading>
            <List density="compact" edge="flush">
              {es.slice(0, title === "Later" ? more : undefined).map((e, j) => (
                <ListItem key={`${e.feed}/${e.start}/${e.title}/${e.place}`} data-peek={i === 0 && j === Math.min(2, es.length - 1) ? "open" : undefined} label={e.title}
                  description={`${rowTime(e, now)} · ${placeText(e)}`} endContent={<Perks of={e.perks} />} onClick={() => onOpen(e)} />
              ))}
            </List>
            {title === "Later" && es.length > more && <Button size={size} label={`Show more (${es.length - more})`} onClick={() => setMore(more + ROWS)} />}
          </VStack>
        ))}
      <VStack gap={1}>
        <Text type="supporting">To find one, search for its name, club or place.</Text>
        <Sources list={FEEDS.flatMap((f) => {
          const e = parts.flatMap(([, es]) => es).find((x) => x.feed === f.id);
          return e ? [{ what: "Public events", kind: "fact", source: f.host, url: f.page, date: readOn(dayOf(e.at)) }] : [];
        })} />
      </VStack>
    </VStack>
  );
}
