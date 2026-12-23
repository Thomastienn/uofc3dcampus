// What the findings say of a place on its card: a closed section per heading (found.ts), each value with its mark, its date and its years as a chart.
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import { History, Info, Leaf, Presentation, ShieldCheck, Users, type LucideIcon } from "lucide-react";
import type { Finding } from "../../../schema/findings.ts";
import type { Hue } from "../ui/card/Disc";
import { Fold } from "../ui/card/Fold";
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
          <Text type={long ? "body" : "large"} weight={long ? undefined : "semibold"} color={f.value === null ? "secondary" : undefined} hasTabularNumbers>{said(f)}</Text>
          {mark && <Token size="sm" label={mark} />}
          {f.asOf && f.asOf !== f.value && <Text type="supporting" hasTabularNumbers>{f.asOf}</Text>}
        </HStack>
        {f.note && <Text type="supporting">{f.note}</Text>}
      </VStack>
      {charts(f.series ?? [], f.unit).map((c, i) => <SeriesChart key={i} label={f.label} {...c} />)}
    </VStack>
  );
}

/** How each heading (found.ts GROUPS) looks. */
const LOOK: Record<string, [LucideIcon, Hue]> = {
  "Rooms and classes": [Presentation, "blue"], "People and research": [Users, "teal"], "Access and safety": [ShieldCheck, "red"],
  "Past and planned": [History, "purple"], "Energy and nature": [Leaf, "green"],
};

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
  return groupsOf(found, place).map((g) => {
    const [icon, hue] = LOOK[g.title] ?? [Info, "gray"], [first] = g.parts[0].findings;
    // several topics: their names; one alone is its heading over again, so its first figure
    const hint = g.parts.length > 1 ? g.parts.map((p, i) => (i ? p.title.toLowerCase() : p.title)).join(", ") : `${first.label}: ${said(first)}`;
    return <Fold key={g.title} defaultIsOpen={false} icon={icon} hue={hue} title={g.title} hint={hint}><Parts parts={g.parts} /></Fold>;
  });
}

/** The same on a room's or spot's card. */
export function PlaceFindings({ place }: { place: Spot }) {
  const at = foundAt(place), found = useFound(at?.file ?? null);
  if (!at) return null;
  if (at.file === "spots" && found !== "failed") { // all its card has: shown at once
    const parts = groupsOf(inHand(found), at.key).flatMap((g) => g.parts);
    return parts.length ? <Parts parts={parts} /> : null;
  }
  return <FindingGroups found={found} place={at.key} />;
}
