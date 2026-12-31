// An event's card: when, where and its own page, with Directions where its place is on our map; free seats and other dates fold away. Every
// public event shows, also online, off campus or with no place given: those have no Directions.
import { CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { CalendarDays, Clock, ExternalLink, Gift, MapPin, Navigation, Ticket, type LucideIcon } from "lucide-react";
import { useMemo, type ReactNode } from "react";
import { cardQuery } from "../camera/cardLink";
import { fits } from "../campus/facts/hints";
import { Sources } from "../campus/facts/Sources";
import { readOn } from "../campus/facts/sources";
import { ActionRow } from "../ui/card/ActionRow";
import { Disc } from "../ui/card/Disc";
import { Fold } from "../ui/card/Fold";
import { Header, size } from "../ui/Header";
import { eventCard, useLooked } from "../ui/search/recent/cards";
import { actions, spotName, type Building, type Spot } from "../ui/store";
import { dayOf, onDate, PERKS, placeText, timeText, type Listed } from "./events";
import { FEEDS } from "./feeds";
import { locate, same } from "./locate";

/** The one calendar that states perks. */
const portal = FEEDS.find((f) => f.id === "portal")!;

/** One of an event's facts, big enough to read at a glance; children: what to know about it. */
const Fact = ({ icon, say, children }: { icon: LucideIcon; say: string; children?: ReactNode }) => (
  <HStack gap={3} vAlign="center">
    <Disc icon={icon} hue="pink" />
    <StackItem size="fill"><VStack gap={0}><Text type="large" weight="semibold" hasTabularNumbers>{say}</Text>{children}</VStack></StackItem>
  </HStack>
);

/** onDirections: none while a route is on, where Show on map offers routing there instead. onOpen: another of its dates. onBack: to the list it was opened from. allFound: search has every room, so where it is can be told. */
export function EventPanel({ event: e, allFound, onBack, onClose, onOpen, onDirections }: { event: Listed; allFound: boolean; onBack?: () => void; onClose: () => void; onOpen: (e: Listed) => void; onDirections?: (to: Spot | Building) => void }) {
  useLooked(eventCard(e));
  const at = useMemo(() => locate(e.where), [e, allFound]), feed = FEEDS.find((f) => f.id === e.feed)!, now = Date.now();
  const show = (to: Spot | Building) => ("floors" in to ? actions.selectBuilding(to.id) : actions.pickRoom(to));
  const offer = e.price && e.price !== "Free" && !(e.where.kind === "other" && e.where.off) ? feed.offer : undefined;
  const price = e.price || "Price not given", free = `${price}, some free for students`, onMap = at && ("floors" in at.to ? at.to.name : spotName(at.to));
  return (
    <VStack gap={4}>
      <VStack gap={4} data-peek="open">
        <Header title={e.title} sub={e.host} share={cardQuery({ card: "event", id: e.title, at: e.start, by: e.host })} back={onBack} onClose={onClose} />
        <VStack gap={3}>
          <Fact icon={Clock} say={timeText(e, now)}>
            {e.missing === "time" && <Text color="secondary">Check the times before you go.</Text>}
          </Fact>
          <Fact icon={MapPin} say={at ? e.place : placeText(e)}>
            {onMap && !same(onMap, e.place) && <Text color="secondary">{`On the map: ${onMap}`}</Text>}
            {!at && e.where.kind === "other" && !e.where.off && <Text color="secondary">This place is not on our map.</Text>}
            {at?.noRoom && <Text color="secondary">{`Room ${at.noRoom} is not on our plans.`}</Text>}
          </Fact>
          {e.price !== undefined && !offer && <Fact icon={Ticket} say={price} />}
          {e.perks && <Fact icon={Gift} say={e.perks.map((p) => PERKS[p]).join(" · ")} />}
        </VStack>
        {(at || e.url) && (
          <ActionRow actions={[
            at && onDirections && { label: "Directions", icon: Navigation, onClick: () => onDirections(at.to) },
            at && { label: "Show on map", icon: MapPin, onClick: () => show(at.to) },
            !!e.url && { label: "Event page", icon: ExternalLink, href: e.url },
          ]} />
        )}
      </VStack>
      {(offer || e.later.length > 0) && (
        <CollapsibleGroup hasDividers density={size === "lg" ? "spacious" : "balanced"}>
          {offer && (
            <Fold value="tickets" icon={Ticket} title="Tickets" hint={fits("Tickets", free) ? free : price}>
              <VStack paddingBlock={2}><Text>{offer.text} <Link href={offer.url} isExternalLink>{offer.name}</Link></Text></VStack>
            </Fold>
          )}
          {e.later.length > 0 && (
            <Fold value="dates" icon={CalendarDays} title="Other dates" hint={`${e.later.length} more`}>
              <List density="compact" edge="flush">
                {e.later.map((x, i) => (
                  <ListItem key={i} label={<Text hasTabularNumbers>{timeText(x, now)}</Text>} description={placeText(x)}
                    onClick={() => onOpen(onDate(e, x))} />
                ))}
              </List>
            </Fold>
          )}
        </CollapsibleGroup>
      )}
      <Sources list={[{
        what: e.price === undefined ? "Title, time and place" : "Title, time, place and price", kind: "fact", source: feed.host, url: feed.page, date: readOn(dayOf(e.at)),
        note: [at && `Where it is on the map is worked out from the place as typed${at.noRoom ? ", and directions go to the building" : ""}.`, e.missing === "time" && "Only the dates are given: a run of several days may have days with no show."].filter(Boolean).join(" ") || undefined,
      }, ...(e.perks ? [{ what: e.perks.map((p) => PERKS[p]).join(", "), kind: "fact" as const, source: portal.host, url: portal.page, date: readOn(dayOf(e.at)), note: `As its host listed it for this event.${e.perks.includes("credit") ? " It does not say what the credit is for." : ""}` }] : []), ...(offer ? [{ what: "Free seats for students", kind: "fact" as const, source: offer.name, url: offer.url, date: readOn(offer.read) }] : [])]} />
    </VStack>
  );
}
