// An event's card: when, where, its own page and its other dates, with Directions where its place is on our map. Every
// public event shows, also online, off campus or with no place given: those have no Directions.
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Clock, ExternalLink, MapPin, Navigation, Ticket, type LucideIcon } from "lucide-react";
import { useMemo, type ReactNode } from "react";
import { Sources } from "../campus/facts/Sources";
import { readOn } from "../campus/facts/sources";
import { words } from "../map/places/query/match";
import { ActionRow } from "../ui/card/ActionRow";
import { Disc } from "../ui/card/Disc";
import { Header } from "../ui/Header";
import { actions, isSpot, spotName, ui, type Building, type Spot } from "../ui/store";
import { dayOf, placeText, timeText, type Listed } from "./events";
import { FEEDS } from "./feeds";
import { findRoom, type Where } from "./place";

const spots = (q: string) => actions.search(q, true).filter(isSpot);
const same = (a: string, b: string) => words(a).join(" ") === words(b).join(" ");

/** The room, building or named place an event is at, as our map has it; null when it does not. noRoom: the room number
 *  given, when only its building is on our plans. */
function locate(w: Where): { to: Spot | Building; noRoom?: string } | null {
  if (w.kind === "building") {
    for (const n of w.rooms) {
      const room = findRoom(spots, w.b, n);
      if (room) return { to: room };
    }
    const b = ui.get().buildings.find((x) => x.id === w.b);
    return b ? { to: { ...b, floors: [] }, noRoom: w.rooms[0] } : null;
  }
  if (w.kind !== "other") return null;
  // one word ("Commonwealth") may be any place's name
  for (const name of w.names) if (words(name).length > 1) {
    const place = spots(name).find((p) => "kind" in p && same(p.name, name));
    if (place) return { to: place };
  }
  return null;
}

/** One of an event's facts, big enough to read at a glance; children: what to know about it. */
const Fact = ({ icon, say, children }: { icon: LucideIcon; say: string; children?: ReactNode }) => (
  <HStack gap={3} vAlign="center">
    <Disc icon={icon} hue="pink" />
    <StackItem size="fill"><VStack gap={0}><Text type="large" weight="semibold" hasTabularNumbers>{say}</Text>{children}</VStack></StackItem>
  </HStack>
);

/** onDirections: none while a route is on, where Show on map offers routing there instead. onOpen: another of its dates. */
export function EventPanel({ event: e, onClose, onOpen, onDirections }: { event: Listed; onClose: () => void; onOpen: (e: Listed) => void; onDirections?: (to: Spot | Building) => void }) {
  const at = useMemo(() => locate(e.where), [e]), feed = FEEDS.find((f) => f.id === e.feed)!, now = Date.now();
  const show = (to: Spot | Building) => ("floors" in to ? actions.selectBuilding(to.id) : actions.pickRoom(to), onClose());
  const offer = e.price && e.price !== "Free" && !(e.where.kind === "other" && e.where.off) ? feed.offer : undefined;
  const onMap = at && ("floors" in at.to ? at.to.name : spotName(at.to));
  return (
    <VStack gap={4}>
      <VStack gap={4} data-peek="open">
        <Header title={e.title} sub={e.host} onClose={onClose} />
        <VStack gap={3}>
          <Fact icon={Clock} say={timeText(e, now)}>
            {e.missing === "time" && <Text color="secondary">Only the dates are given. A run of several days may have days with no show, so check before you go.</Text>}
          </Fact>
          <Fact icon={MapPin} say={at ? e.place : placeText(e)}>
            {onMap && !same(onMap, e.place) && <Text color="secondary">{`On the map: ${onMap}`}</Text>}
            {!at && e.where.kind === "other" && !e.where.off && <Text color="secondary">This place is not on our map.</Text>}
            {at?.noRoom && <Text color="secondary">{`Room ${at.noRoom} is not on our plans, so directions go to the building.`}</Text>}
          </Fact>
          {e.price !== undefined && (
            <Fact icon={Ticket} say={e.price || "Price not given"}>
              {offer && <Text color="secondary">{offer.text} <Link href={offer.url} isExternalLink>{offer.name}</Link></Text>}
            </Fact>
          )}
        </VStack>
        {(at || e.url) && (
          <ActionRow actions={[
            at && onDirections && { label: "Directions", icon: Navigation, onClick: () => onDirections(at.to) },
            at && { label: "Show on map", icon: MapPin, onClick: () => show(at.to) },
            !!e.url && { label: "Event page", icon: ExternalLink, href: e.url },
          ]} />
        )}
      </VStack>
      {e.later.length > 0 && (
        <VStack gap={1}>
          <Heading level={3}>Other dates</Heading>
          <List density="compact" edge="flush">
            {e.later.map((x, i) => (
              <ListItem key={i} label={<Text hasTabularNumbers>{timeText(x, now)}</Text>} description={placeText(x)}
                onClick={() => onOpen({ ...x, later: [{ ...e, later: [] }, ...e.later.filter((y) => y !== x)].sort((a, b) => a.start - b.start) })} />
            ))}
          </List>
        </VStack>
      )}
      <Sources list={[{
        what: e.price === undefined ? "Title, time and place" : "Title, time, place and price", kind: "fact", source: feed.host, url: feed.page, date: readOn(dayOf(e.at)),
        note: at ? "Where it is on the map is worked out from the place as typed." : undefined,
      }, ...(offer ? [{ what: "Free seats for students", kind: "fact" as const, source: offer.name, url: offer.url, date: readOn(offer.read) }] : [])]} />
    </VStack>
  );
}
