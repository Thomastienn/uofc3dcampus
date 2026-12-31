// What OpenStreetMap adds to a place's or washroom's card (osmFacts.ts): what it serves, access and how to reach it, and its last
// section, the rest that is known; its hours are in the card's first line (PlaceHours.tsx). Who says so, and when, is under Sources.
import { CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Accessibility, ExternalLink, Info, Mail, Phone, Utensils } from "lucide-react";
import { FindingGroups, Parts, Quote } from "../../findings/FindingGroups";
import { groupsOf, quoteOf } from "../../findings/found";
import { foundAt, inHand, useFound } from "../../findings/useFound";
import { FactRow } from "../../ui/card/FactRow";
import { Fold } from "../../ui/card/Fold";
import { ui, type Spot } from "../../ui/store";
import { fits } from "./hints";
import { changingTable, contacts, details, factOf, offer, wheelchair } from "./osmFacts";
import { PlaceSources } from "./PlaceSources";

/** Ways to reach a place that its card shows at once: the first are its phone and its website. */
const REACH = 2;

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
      {serves && <FactRow icon={Utensils}><Text>{serves}</Text></FactRow>}
      {access && <FactRow icon={Accessibility}><Text>{access}</Text></FactRow>}
      {!!reach.length && <FactRow icon={reach[0][1].startsWith("tel:") ? Phone : reach[0][1].startsWith("mailto:") ? Mail : ExternalLink}><Links to={reach.slice(0, REACH)} /></FactRow>}
    </VStack>
  );
}

/** The card's last section: the rest of its tags worth reading, what public records say of it, and the sources of all the card
 *  says. A spot whose findings are all its card has shows them at once, and findings of one heading, as nearly every room's, need no section of their own. */
export function PlaceMore({ place }: { place: Spot }) {
  const t = factOf(ui.get().osm, place)?.tags, tags = t ? details(t) : [], reach = t ? contacts(t).slice(REACH) : [];
  const at = foundAt(place), found = useFound(at?.file ?? null), groups = at ? groupsOf(inHand(found), at.key) : [], bare = at?.file === "spots" && found !== "failed";
  if (bare || !(tags.length || reach.length || groups.length || found === "failed")) return <>
    {bare && !!groups.length && <Parts parts={groups.flatMap((g) => g.parts)} />}
    <PlaceSources place={place} />
  </>;
  const title = `More about this ${"kind" in place ? "place" : "room"}`, only = groups.length === 1 && !tags.length && !reach.length ? groups[0] : undefined, quote = only && quoteOf(only);
  return (
    <Fold value="more" icon={Info} title={title} hint={quote && fits(title, quote.say) && <Quote {...quote} />}>
      <VStack gap={3}>
        {!!(tags.length || reach.length) && (
          <MetadataList label={{ position: "start", width: "44%" }}>
            {tags.map(([label, value]) => <MetadataListItem key={label} label={label}>{value}</MetadataListItem>)}
            {!!reach.length && <MetadataListItem label="Also at"><Links to={reach} /></MetadataListItem>}
          </MetadataList>
        )}
        {only && <Parts parts={only.parts} />}
        <CollapsibleGroup hasDividers>
          {at && !only && <FindingGroups found={found} place={at.key} />}
          <PlaceSources place={place} />
        </CollapsibleGroup>
      </VStack>
    </Fold>
  );
}
