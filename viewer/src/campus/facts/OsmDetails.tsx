// What OpenStreetMap adds to a place's or washroom's card (osmFacts.ts): what it serves, access and how to reach it, and its last
// lines, the rest that is known and the sources; its hours are in the card's first line (PlaceHours.tsx).
import { CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { VStack } from "@astryxdesign/core/VStack";
import { Accessibility, ExternalLink, Info, Mail, Phone, Utensils } from "lucide-react";
import { FindingGroups, Parts, Quote } from "../../findings/FindingGroups";
import { groupsOf, quoteOf } from "../../findings/found";
import { foundAt, inHand, useFound } from "../../findings/useFound";
import { Fact, Fold } from "../../ui/card/Fold";
import { ui, type Spot } from "../../ui/store";
import { fit, fits } from "./hints";
import { changingTable, contacts, details, factOf, offer, wheelchair } from "./osmFacts";
import { PlaceSources } from "./PlaceSources";
import { lower } from "./roomFacts";

/** Ways to reach a place that its card shows at once: the first are its phone and its website. */
const REACH = 2;
/** A card's section for the rest: its hint names what is in it. */
export const MORE = "More";

const Links = ({ to }: { to: [label: string, href: string][] }) => (
  <HStack gap={3} wrap="wrap">
    {to.map(([label, href]) => <Link key={href} href={href} isExternalLink={href.startsWith("http")}>{label}</Link>)}
  </HStack>
);

/** What it serves, who can get in and how to reach it, a line each among the card's closed sections. */
export function OsmLines({ place }: { place: Spot }) {
  const t = factOf(ui.get().osm, place)?.tags;
  if (!t) return null;
  const access = [wheelchair(t), changingTable(t)].filter(Boolean).join(" · "), [serves, ...how] = offer(t).split(" · "), reach = contacts(t);
  return <>
    {serves && <Fact icon={Utensils} title={serves} hint={how.join(" · ")} />}
    {access && <Fact icon={Accessibility} title={access} />}
    {!!reach.length && <Fact icon={reach[0][1].startsWith("tel:") ? Phone : reach[0][1].startsWith("mailto:") ? Mail : ExternalLink} title="Contact" hint={<Links to={reach.slice(0, REACH)} />} />}
  </>;
}

/** The card's last lines: the rest of its tags worth reading and what public records say of it, closed, then the sources of all the card says.
 *  A spot whose findings are all its card has shows them at once, and findings of one heading, as nearly every room's, need no section of their own. */
export function PlaceMore({ place }: { place: Spot }) {
  const t = factOf(ui.get().osm, place)?.tags, tags = t ? details(t) : [], reach = t ? contacts(t).slice(REACH) : [];
  const at = foundAt(place), found = useFound(at?.file ?? null), groups = at ? groupsOf(inHand(found), at.key) : [], bare = at?.file === "spots" && found !== "failed";
  const only = groups.length === 1 && !tags.length && !reach.length ? groups[0] : undefined, quote = only && quoteOf(only);
  return <>
    {bare ? !!groups.length && <Parts parts={groups.flatMap((g) => g.parts)} /> : !!(tags.length || reach.length || groups.length || found === "failed") && (
      <Fold value="more" icon={Info} title={MORE} hint={quote ? fits(MORE, quote.say) && <Quote {...quote} /> : fit(MORE, [...tags.map(([label]) => lower(label)), ...groups.map((g) => lower(g.title))])}>
        <VStack gap={3}>
          {!!(tags.length || reach.length) && (
            <MetadataList label={{ position: "start", width: "44%" }}>
              {tags.map(([label, value]) => <MetadataListItem key={label} label={label}>{value}</MetadataListItem>)}
              {!!reach.length && <MetadataListItem label="Also at"><Links to={reach} /></MetadataListItem>}
            </MetadataList>
          )}
          {only ? <Parts parts={only.parts} /> : at && <CollapsibleGroup hasDividers><FindingGroups found={found} place={at.key} /></CollapsibleGroup>}
        </VStack>
      </Fold>
    )}
    <PlaceSources place={place} />
  </>;
}
