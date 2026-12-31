// The card of the OpenStreetMap layer: the list of all OSM has at the tapped spot, and one element of it with every tag,
// what it belongs to and what it is made of.
import { Button } from "@astryxdesign/core/Button";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { Text } from "@astryxdesign/core/Text";
import { HStack } from "@astryxdesign/core/HStack";
import { VStack } from "@astryxdesign/core/VStack";
import { ExternalLink } from "lucide-react";
import { day } from "../campus/facts/osmFacts";
import { Sources } from "../campus/facts/Sources";
import { readOn, type FactSource } from "../campus/facts/sources";
import { Disc } from "../ui/card/Disc";
import { Header, size } from "../ui/Header";
import type { OsmElement, OsmIndex } from "./elements";
import { osm, type OsmPick } from "./live";
import { look } from "./look";
import { brief, kind, osmUrl, rows, title } from "./words";
import "./osm.css";

/** Elements to open, each with the part it plays (its role) when it has one. */
const Elements = ({ header, list }: { header?: string; list: [e: OsmElement, role?: string][] }) => (
  <List edge="flush" density={size === "lg" ? "balanced" : "compact"} header={header && <Text weight="semibold">{header}</Text>}>
    {list.map(([e, role], i) => {
      const line = [role && `As “${role}”`, brief(e)].filter(Boolean).join(" · ");
      return <ListItem key={i} label={title(e.tags)} description={line && <Text type="supporting" color="secondary" hasTabularNumbers>{line}</Text>} startContent={<Disc {...look(e.tags)} />} onClick={() => osm.open(e)} />;
    })}
  </List>
);

function Element({ e, data }: { e: OsmElement; data: OsmIndex }) {
  const partOf = data.partOf.get(e.osm) ?? [];
  const members = (e.members ?? []).flatMap(([id, role]): [OsmElement, string][] => (data.byId.has(id) ? [[data.byId.get(id)!, role]] : []));
  const rest = (e.members?.length ?? 0) - members.length;
  return <>
    <MetadataList label={{ position: "start", width: "42%" }} className="osm-tags">
      {rows(e.tags).map((r) => (
        <MetadataListItem key={r.key} label={r.label}>{r.href ? <Link href={r.href} isExternalLink>{r.value}</Link> : <Text hasTabularNumbers>{r.value}</Text>}</MetadataListItem>
      ))}
    </MetadataList>
    {partOf.length > 0 && <Elements header="Part of" list={partOf} />}
    {e.members && <VStack gap={1}>
      {members.length > 0 && <Elements header="Made up of" list={members} />}
      {rest > 0 && <Text color="secondary" hasTabularNumbers>{`${members.length ? "And " : "Made up of "}${rest} ${rest > 1 ? "parts" : "part"} off campus or with no tags of ${rest > 1 ? "their" : "its"} own.`}</Text>}
    </VStack>}
    <VStack gap={2}>
      <Text color="secondary" hasTabularNumbers>{`Last edited in OpenStreetMap on ${day(e.edited)}, version ${e.v}`}</Text>
      <HStack><Button size={size} label="Open in OpenStreetMap" icon={<ExternalLink size={16} />} href={osmUrl(e.osm)} target="_blank" rel="noopener noreferrer" /></HStack>
    </VStack>
  </>;
}

export function OsmPanel({ pick, data }: { pick: OsmPick; data: OsmIndex }) {
  const e = pick.open.at(-1), back = pick.open.length > 1 || (e && pick.here.length > 1) ? osm.back : undefined;
  const source: FactSource = { what: "Everything on this card", kind: "fact", source: "© OpenStreetMap contributors (ODbL)", url: "https://www.openstreetmap.org/copyright", date: readOn(data.fetched), note: "Mapped by volunteers. A tag says what was there when it was last edited." };
  return (
    <VStack gap={4}>
      <VStack data-peek="">
        <Header title={e ? title(e.tags) : `${pick.here.length} things here`} sub={e ? (title(e.tags) === kind(e.tags) ? "OpenStreetMap" : `${kind(e.tags)} · OpenStreetMap`) : "OpenStreetMap, the nearest and smallest first"} back={back} onClose={osm.close} />
      </VStack>
      {e ? <Element key={e.osm} e={e} data={data} /> : <Elements list={pick.here.map((x) => [x])} />}
      <Sources list={[source]} />
    </VStack>
  );
}
