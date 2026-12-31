// Events, opened from the button of that name: the next seven days as bars, then their events day by day and every later one, a tap opening the event's card. While it is
// open the soonest of those listed are pinned on the map (notes/marks.ts); closed, the map has none.
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { VStack } from "@astryxdesign/core/VStack";
import { Check, Pizza } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { cardQuery } from "../camera/cardLink";
import { Sources } from "../campus/facts/Sources";
import { readOn } from "../campus/facts/sources";
import { DayStrip } from "../dates/strips/DayStrip";
import { useTop } from "../ui/card/kept";
import { Header, size } from "../ui/Header";
import { clock, readWeek } from "./around";
import { Perks } from "./EventHits";
import { dayOf, PERKS, placeText, type Listed } from "./events";
import { FEEDS } from "./feeds";
import { pinsOf } from "./locate";
import { soon } from "./soon";
import { count, dateOf, heading, LATER, partsOf, when, withPerk, type Week } from "./week";
import "./events.css";

/** Later events shown at first and added by each tap on Show more. */
const ROWS = 30;
/** Events that fill a day's bar where no day has more, so that a lone one never looks like a full day. */
const FULL = 5;
/** What App holds of the list, so it is the same after an event's card, as far down too (kept.ts). day: the one picked, or "Later". food: only those with free food. rows: later events shown. */
export interface EventsAt { day?: string | null; food?: boolean; rows?: number }
/** The week as last read, so the list is as long at once as it was left. */
let read: Week | null = null;

/** name: its part's. above: the event before it there. A later event has its date at the left, seen once a day, and its time before its place. */
function EventRow({ e, name, above, now, onOpen }: { e: Listed; name: string; above?: Listed; now: number; onOpen: () => void }) {
  const isLater = name === LATER, time = when(e, now, isLater ? undefined : name), [top, under] = isLater ? dateOf(e, now) : time;
  return (
    <ListItem onClick={onOpen} label={
      <HStack gap={3}>
        <VStack gap={0} className="event-when" data-now={top === "Now" || undefined} data-again={(isLater && above && dayOf(above.start) === dayOf(e.start)) || undefined}>
          <Text weight="semibold" hasTabularNumbers>{top}</Text>
          {under && <Text type="supporting" hasTabularNumbers>{under}</Text>}
        </VStack>
        <HStack gap={3} wrap="wrap" className="event-what">
          <VStack gap={0}><Text maxLines={2}>{e.title}</Text><Text type="supporting">{`${isLater ? `${time.join(" ")} · ` : ""}${placeText(e)}`}</Text></VStack>
          <Perks of={e.perks} />
        </HStack>
      </HStack>
    } />
  );
}

export function EventsPanel({ at, onAt, allFound, onClose, onOpen }: { at: EventsAt; onAt: (a: EventsAt) => void; allFound: boolean; onClose: () => void; onOpen: (e: Listed) => void }) {
  const { day = null, food = false, rows = ROWS } = at, [all, setWeek] = useState<Week | "failed" | null>(read), body = useRef<HTMLDivElement>(null), now = clock();
  const fed = useMemo(() => (all && all !== "failed" ? withPerk(all, "food", clock()) : null), [all]), week = food ? fed : all;
  const parts = week && week !== "failed" ? partsOf(week) : [];
  // the filter may leave the day picked with none
  const picked = parts.some(([name]) => name === day) ? day : null, shown = parts.filter(([name]) => !picked || name === picked);
  useEffect(() => {
    let on = true;
    void readWeek().then((w) => on && setWeek((read = w) ?? "failed"));
    return () => void (on = false);
  }, []);
  useEffect(() => {
    // rooms are found once search has them all
    if (week && week !== "failed" && allFound) soon.set({ pins: pinsOf(picked ? shown[0][1] : week.days.some(([, es]) => es.length) ? week.days.flatMap(([, es]) => es) : week.later, onOpen) });
  }, [week, picked, allFound]);
  useEffect(() => () => soon.set({ pins: null }), []);
  useTop(body, at);
  return (
    <VStack gap={4} className={shown.length ? "event-list" : undefined} ref={body}>
      <VStack gap={3} data-peek className="event-top">
        <Header title="Events" share={cardQuery({ card: "list", id: "events" })} onClose={onClose} />
        {week && week !== "failed" && shown.length > 0 && <DayStrip days={week.days.map(([day, es]) => ({ day, n: es.length }))} later={{ name: LATER, n: week.later.length }} say={count} full={FULL} hue="pink"
          picked={picked} onPick={(name) => onAt({ day: name === picked ? null : name, food })} />}
        {fed && partsOf(fed).length > 0 && <HStack><ToggleButton size={size} className="ui-filter" label={PERKS.food} icon={<Pizza size={16} />} pressedIcon={<Check size={16} />} isPressed={food} onPressedChange={(on) => onAt({ day, food: on })} /></HStack>}
        {shown.length > 0 && <span className="event-low" data-peek="open" />}
      </VStack>
      {!week ? <Text color="secondary" data-peek="open">Loading…</Text>
        : !shown.length ? <Text color="secondary" data-peek="open">{week === "failed" ? "Events could not be loaded. Try again later." : "Nothing is listed yet."}</Text>
        : shown.map(([name, es]) => (
          <VStack gap={2} key={name}>
            <HStack gap={2} vAlign="center"><StackItem size="fill"><Heading level={3}>{heading(name, now)}</Heading></StackItem>{picked && <Text color="secondary" hasTabularNumbers>{count(es.length)}</Text>}</HStack>
            <List density="compact" edge="flush">
              {es.slice(0, name === LATER ? rows : undefined).map((e, i) => <EventRow key={`${e.feed}/${e.start}/${e.title}/${e.place}`} e={e} name={name} above={es[i - 1]} now={now} onOpen={() => onOpen(e)} />)}
            </List>
            {name === LATER && es.length > rows && <Button size={size} label={`Show more (${es.length - rows})`} onClick={() => onAt({ ...at, rows: rows + ROWS })} />}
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
