// Public events as rows of the search list (events.ts findEvents): a tap opens the event's card. "events" lists the first
// of them, then a row that opens the Events card (EventsPanel.tsx), which has them all.
import { ListItem } from "@astryxdesign/core/List";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import { CalendarDays } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { addCredits } from "../ui/store";
import { Disc } from "../ui/card/Disc";
import { findEvents, joinFeeds, loadEvents, PERKS, placeText, timeText, type Listed } from "./events";
import { FEEDS, type FeedStore } from "./feeds";

const none = (s: FeedStore) => !Object.keys(s).length;
let credited = false;

/** The small labels at the end of an event's row; nothing when its feed states no perks. */
export const Perks = ({ of }: { of: Listed["perks"] }) => of && <VStack gap={1} hAlign="end">{of.map((p) => <Token key={p} size="sm" label={PERKS[p]} />)}</VStack>;

/** The events for q, read once something is typed. note: said in place of rows when q asks for events and none list. */
export function useEventHits(q: string, buildings: { id: string; name: string }[]) {
  const [store, setStore] = useState<FeedStore | null>(null);
  const typed = !!q.trim();
  useEffect(() => {
    if (!typed) return;
    void loadEvents().then((s) => {
      setStore(s);
      if (credited || none(s)) return;
      credited = true;
      addCredits(FEEDS.map((f) => ({ what: "Public events", source: f.host, url: f.page })));
    });
  }, [typed]);
  const events = useMemo(() => (store && typed ? joinFeeds(store, buildings, Date.now()) : []), [store, buildings, typed]);
  return useMemo(() => {
    const r = findEvents(events, q, Date.now());
    const note = !r.asked || r.hits.length ? "" : !store ? "Loading events…" : none(store) ? "Events could not be loaded. Try again later." : "No events found";
    return { ...r, note, loaded: !!store && !none(store) };
  }, [events, q, store]);
}

/** onMore: lists every event q finds. onAll: opens the Events card. */
export function EventHits({ hits, more, asked, note, onMore, onAll, onEvent }: ReturnType<typeof useEventHits> & { onMore: () => void; onAll: () => void; onEvent: (e: Listed) => void }) {
  const now = Date.now();
  return (
    <>
      {note && <ListItem label={note} startContent={<Disc icon={CalendarDays} hue="pink" />} />}
      {hits.map((e) => (
        <ListItem key={`${e.feed}/${e.start}/${e.title}/${e.place}`} label={e.title} description={`${timeText(e, now)} · ${placeText(e)}${e.price ? ` · ${e.price}` : ""}`}
          startContent={<Disc icon={CalendarDays} hue="pink" />} endContent={<Perks of={e.perks} />} onClick={() => onEvent(e)} />
      ))}
      {more > 0 && <ListItem label={`${more} more ${more === 1 ? "event" : "events"}`} startContent={<Disc icon={CalendarDays} hue="pink" />} onClick={asked ? onAll : onMore} />}
    </>
  );
}
