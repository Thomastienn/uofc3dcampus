// What the findings say of a place on its card: a closed section per heading (found.ts), each value with its mark, its date and its years as a chart.
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { History, Info, Leaf, Presentation, ShieldCheck, Users, type LucideIcon } from "lucide-react";
import type { Hue } from "../ui/card/Disc";
import { Fold } from "../ui/card/Fold";
import { Guess } from "../ui/card/Guess";
import type { Spot } from "../ui/store";
import { Alike, Aside, Single } from "./figures/Figures";
import { alike } from "./figures/alike";
import { groupsOf, hintOf, markOf, type Found, type Group } from "./found";
import { foundAt, inHand, useFound } from "./useFound";

/** How each heading (found.ts GROUPS) looks. */
const LOOK: Record<string, [LucideIcon, Hue]> = {
  "Rooms and classes": [Presentation, "blue"], "People and research": [Users, "teal"], "Access and safety": [ShieldCheck, "red"],
  "Past and planned": [History, "purple"], "Energy and nature": [Leaf, "green"],
};

/** A heading's findings; each topic is named where there are several or its name carries a tag, and what all of a topic's figures share stands by its name. */
export const Parts = ({ parts }: Pick<Group, "parts">) => (
  <VStack gap={6} paddingBlock={2}>
    {parts.map((p) => {
      const { blocks, ...aside } = alike(p.findings), named = parts.length > 1 || aside.mark === "Signal" || aside.asOf;
      return (
        <VStack key={p.topic} gap={4}>
          <Aside name={named ? <Text weight="semibold">{p.title}</Text> : undefined} {...aside} />
          {blocks.map((b, i) => ("figures" in b ? <Alike key={i} run={b} /> : <Single key={i} figure={b} />))}
        </VStack>
      );
    })}
  </VStack>
);

/** A closed heading's line, the figure it quotes dashed if that is a guess. */
function Hint({ g }: { g: Group }) {
  const say = hintOf(g), [first] = g.parts[0].findings, name = `${first.label}: `;
  return g.parts.length === 1 && markOf(first) === "Guess" && say?.startsWith(name) ? <>{name}<Guess>{say.slice(name.length)}</Guess></> : say;
}

/** The sections, for a card's CollapsibleGroup. */
export function FindingGroups({ found, place }: { found: Found | null | undefined | "failed"; place: string }) {
  if (found === "failed") return <Text type="supporting">What public records say of it did not load. Open the card again to retry.</Text>;
  return groupsOf(found, place).map((g) => {
    const [icon, hue] = LOOK[g.title] ?? [Info, "gray"];
    return <Fold key={g.title} defaultIsOpen={false} icon={icon} hue={hue} title={g.title} hint={hintOf(g) && <Hint g={g} />}><Parts parts={g.parts} /></Fold>;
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
