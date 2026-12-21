// What the findings say of a place on its card: a closed section per heading (found.ts), each value with its mark, its date and its years as a chart.
import { Collapsible, CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { Divider } from "@astryxdesign/core/Divider";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import type { Finding } from "../../../schema/findings.ts";
import { size } from "../ui/Header";
import type { Spot } from "../ui/store";
import { groupsOf, markOf, said, type Found, type Group } from "./found";
import { foundAt, inHand, useFound } from "./useFound";
import { SeriesChart } from "./SeriesChart";
import { charts } from "./series";

function Row({ f }: { f: Finding }) {
  const mark = markOf(f), long = typeof f.value === "string" && f.value.length > 60;
  return (
    <VStack gap={1}>
      <VStack gap={0}>
        <Text type="supporting">{f.label}</Text>
        <HStack gap={2} vAlign="center" wrap="wrap">
          <Text weight={long ? undefined : "semibold"} color={f.value === null ? "secondary" : undefined} hasTabularNumbers>{said(f)}</Text>
          {mark && <Token size="sm" label={mark} />}
          {f.asOf && f.asOf !== f.value && <Text type="supporting" hasTabularNumbers>{f.asOf}</Text>}
        </HStack>
        {f.note && <Text type="supporting">{f.note}</Text>}
      </VStack>
      {charts(f.series ?? [], f.unit).map((c, i) => <SeriesChart key={i} label={f.label} {...c} />)}
    </VStack>
  );
}

/** A heading's findings; each topic is named where there are several. */
export const Parts = ({ parts }: Pick<Group, "parts">) => (
  <VStack gap={5} paddingBlock={2}>
    {parts.map((p) => (
      <VStack key={p.topic} gap={3}>
        {parts.length > 1 && <Text type="label">{p.title}</Text>}
        {p.findings.map((f, i) => <Row key={i} f={f} />)}
      </VStack>
    ))}
  </VStack>
);

/** The sections, for a card's CollapsibleGroup. */
export function FindingGroups({ found, place }: { found: Found | null | undefined | "failed"; place: string }) {
  if (found === "failed") return <Text type="supporting">What public records say of it did not load. Open the card again to retry.</Text>;
  return groupsOf(found, place).map((g) => (
    <Collapsible key={g.title} defaultIsOpen={false} trigger={<Text weight="semibold">{g.title}</Text>}><Parts parts={g.parts} /></Collapsible>
  ));
}

/** The same on a room's or spot's card, which has no such group of its own. */
export function PlaceFindings({ place }: { place: Spot }) {
  const at = foundAt(place), found = useFound(at?.file ?? null), groups = at ? groupsOf(inHand(found), at.key) : [];
  if (!at || (found !== "failed" && !groups.length)) return null;
  if (at.file === "spots" && found !== "failed") return <><Divider /><Parts parts={groups.flatMap((g) => g.parts)} /></>; // all its card has: shown at once
  return (
    <>
      <Divider />
      <CollapsibleGroup key={at.key} hasDividers density={size === "lg" ? "spacious" : "balanced"}><FindingGroups found={found} place={at.key} /></CollapsibleGroup>
    </>
  );
}
