// What OpenStreetMap adds to a place's or washroom's card (osmFacts.ts): what it serves, access and how to reach it, and its last
// section, the rest that is known; its hours are in the card's first line (PlaceHours.tsx). Who says so, and when, is under Sources.
import { CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Accessibility, Info, Phone, Utensils, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { FindingGroups, Parts } from "../../findings/FindingGroups";
import { groupsOf } from "../../findings/found";
import { foundAt, inHand, useFound } from "../../findings/useFound";
import { Fold } from "../../ui/card/Fold";
import { ui, type Spot } from "../../ui/store";
import { changingTable, contacts, details, factOf, offer, wheelchair } from "./osmFacts";
import { PlaceSources } from "./PlaceSources";

/** Ways to reach a place that its card shows at once: the first are its phone and its website. */
const REACH = 2;

const Row = ({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) => (
  <HStack gap={2} vAlign="start">
    <Icon size={18} aria-hidden className="ui-fact-icon" />
    <StackItem size="fill">{children}</StackItem>
  </HStack>
);

const Links = ({ to }: { to: [label: string, href: string][] }) => (
  <HStack gap={3} wrap="wrap">
    {to.map(([label, href]) => <Link key={href} href={href} isExternalLink={href.startsWith("http")}>{label}</Link>)}
  </HStack>
);

export function OsmDetails({ place }: { place: Spot }) {
  const t = factOf(ui.get().osm, place)?.tags;
  if (!t) return null;
  const access = [wheelchair(t), changingTable(t)].filter(Boolean).join(" · "), serves = offer(t), reach = contacts(t);
  if (!access && !serves && !reach.length) return null;
  return (
    <VStack gap={2}>
      {serves && <Row icon={Utensils}><Text>{serves}</Text></Row>}
      {access && <Row icon={Accessibility}><Text>{access}</Text></Row>}
      {!!reach.length && <Row icon={Phone}><Links to={reach.slice(0, REACH)} /></Row>}
    </VStack>
  );
}

/** The card's last section: the rest of its tags worth reading, what public records say of it, and the sources of all the card
 *  says. A spot whose findings are all its card has shows them at once. */
export function PlaceMore({ place }: { place: Spot }) {
  const t = factOf(ui.get().osm, place)?.tags, tags = t ? details(t) : [], reach = t ? contacts(t).slice(REACH) : [];
  const at = foundAt(place), found = useFound(at?.file ?? null), groups = at ? groupsOf(inHand(found), at.key) : [], bare = at?.file === "spots" && found !== "failed";
  if (bare || !(tags.length || reach.length || groups.length || found === "failed")) return <>
    {bare && !!groups.length && <Parts parts={groups.flatMap((g) => g.parts)} />}
    <PlaceSources place={place} />
  </>;
  return (
    <Fold value="more" icon={Info} title={`More about this ${"kind" in place ? "place" : "room"}`}>
      <VStack gap={3}>
        {!!(tags.length || reach.length) && (
          <MetadataList label={{ position: "start", width: "44%" }}>
            {tags.map(([label, value]) => <MetadataListItem key={label} label={label}>{value}</MetadataListItem>)}
            {!!reach.length && <MetadataListItem label="Also at"><Links to={reach} /></MetadataListItem>}
          </MetadataList>
        )}
        <CollapsibleGroup hasDividers>
          {at && <FindingGroups found={found} place={at.key} />}
          <PlaceSources place={place} />
        </CollapsibleGroup>
      </VStack>
    </Fold>
  );
}
