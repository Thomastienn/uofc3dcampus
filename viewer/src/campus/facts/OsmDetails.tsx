// What OpenStreetMap adds to a place's or washroom's card (osmFacts.ts): hours no better source gives, access, what it
// serves, how to reach it, and the rest folded. Who says so, and when, is under Sources.
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Accessibility, Baby, Clock, Phone, Utensils, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { isLibrary } from "../../libraryhours/map";
import { buildingOf, hoursOf, outletOf, routeClock, ui, type Spot } from "../../ui/store";
import { WeekRows } from "./BuildingHours";
import { campusClock } from "./hours/hours";
import { changingTable, contacts, day, details, factOf, offer, osmWeek, shownHours, wheelchair, type OsmFacts } from "./osmFacts";

/** data/osm_facts.json into the store; without it the cards have what the other sources say. */
export const loadOsm = (then: (o: OsmFacts) => void) =>
  fetch("/osm_facts.json").then((r) => r.json()).then((osm: OsmFacts) => (ui.set({ osm }), then(osm))).catch((e) => console.warn("no osm_facts.json", e));

/** The better sources of a spot's hours there are, for shownHours. */
export function betterHours(s: Spot) {
  const b = buildingOf(s);
  return { own: !!outletOf(s) || ("kind" in s && !!s.placeId && isLibrary({ placeId: s.placeId })), building: !!b && !!hoursOf(b)?.length };
}

const Row = ({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) => (
  <HStack gap={2} vAlign="start">
    <Icon size={18} aria-hidden className="ui-fact-icon" />
    <StackItem size="fill">{children}</StackItem>
  </HStack>
);

export function OsmDetails({ place }: { place: Spot }) {
  const f = factOf(ui.get().osm, place);
  if (!f) return null;
  const t = f.tags, hours = shownHours(f, betterHours(place)), week = hours && osmWeek(hours);
  const access = wheelchair(t), table = changingTable(t), serves = offer(t), reach = contacts(t), more = details(t);
  if (!hours && !access && !table && !serves && !reach.length && !more.length) return null;
  return (
    <VStack gap={2}>
      {hours && (
        <Row icon={Clock}>
          <VStack gap={0.5}>
            {week ? <WeekRows week={week.week} today={campusClock(routeClock()).day} /> : <Text>{hours}</Text>}
            {week && week.holidays && <HStack hAlign="between" gap={2}><Text color="secondary">Holidays</Text><Text hasTabularNumbers>{week.holidays}</Text></HStack>}
            <Text type="supporting">{`Hours from OpenStreetMap, last edited ${day(f.edited)}. They may have changed.`}</Text>
          </VStack>
        </Row>
      )}
      {access && <Row icon={Accessibility}><Text>{access}</Text></Row>}
      {table && <Row icon={Baby}><Text>{table}</Text></Row>}
      {serves && <Row icon={Utensils}><Text>{serves}</Text></Row>}
      {!!reach.length && (
        <Row icon={Phone}>
          <HStack gap={3} wrap="wrap">
            {reach.map(([label, href]) => <Link key={href} href={href} isExternalLink={href.startsWith("http")}>{label}</Link>)}
          </HStack>
        </Row>
      )}
      {!!more.length && (
        <Collapsible defaultIsOpen={false} trigger={<Text weight="semibold">More details</Text>}>
          <MetadataList label={{ position: "start", width: "44%" }}>
            {more.map(([label, value]) => <MetadataListItem key={label} label={label}>{value}</MetadataListItem>)}
          </MetadataList>
        </Collapsible>
      )}
    </VStack>
  );
}
