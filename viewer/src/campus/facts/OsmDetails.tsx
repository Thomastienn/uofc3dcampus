// What OpenStreetMap adds to a place's or washroom's card (osmFacts.ts): what it serves, access, how to reach it, and the rest
// folded; its hours are in the card's first line (PlaceHours.tsx). Who says so, and when, is under Sources.
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Accessibility, Baby, Info, Phone, Utensils, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { isLibrary } from "../../libraryhours/map";
import { Fold } from "../../ui/card/Fold";
import { buildingOf, ui, type Spot } from "../../ui/store";
import { hoursOf, outletOf } from "./hours/spotHours";
import { changingTable, contacts, details, factOf, offer, wheelchair } from "./osmFacts";

/** The better sources of a spot's hours there are, for shownHours (osmFacts.ts). */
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
  const t = factOf(ui.get().osm, place)?.tags;
  if (!t) return null;
  const access = wheelchair(t), table = changingTable(t), serves = offer(t), reach = contacts(t);
  if (!access && !table && !serves && !reach.length) return null;
  return (
    <VStack gap={2}>
      {serves && <Row icon={Utensils}><Text>{serves}</Text></Row>}
      {access && <Row icon={Accessibility}><Text>{access}</Text></Row>}
      {table && <Row icon={Baby}><Text>{table}</Text></Row>}
      {!!reach.length && (
        <Row icon={Phone}>
          <HStack gap={3} wrap="wrap">
            {reach.map(([label, href]) => <Link key={href} href={href} isExternalLink={href.startsWith("http")}>{label}</Link>)}
          </HStack>
        </Row>
      )}
    </VStack>
  );
}

/** The rest of its tags worth reading, as one of the card's closed sections. */
export function OsmMore({ place }: { place: Spot }) {
  const f = factOf(ui.get().osm, place), more = f ? details(f.tags) : [];
  if (!more.length) return null;
  return (
    <Fold defaultIsOpen={false} icon={Info} title="More details" hint={more.map(([label], i) => (i ? label.toLowerCase() : label)).join(", ")}>
      <MetadataList label={{ position: "start", width: "44%" }}>
        {more.map(([label, value]) => <MetadataListItem key={label} label={label}>{value}</MetadataListItem>)}
      </MetadataList>
    </Fold>
  );
}
