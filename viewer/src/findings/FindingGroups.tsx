// What the findings say of a place on its card: a closed section per heading (found.ts), each value with its mark, its date and its years as a chart.
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { History, Info, Leaf, Presentation, ShieldCheck, Users, type LucideIcon } from "lucide-react";
import { Fold } from "../ui/card/Fold";
import { Guess } from "../ui/card/Guess";
import { Alike, Aside, Single } from "./figures/Figures";
import { alike } from "./figures/alike";
import { amount, groupsOf, hintGuess, hintOf, markOf, type Found, type Group } from "./found";

/** Each heading's (found.ts GROUPS). */
const ICONS: Record<string, LucideIcon> = {
  "Rooms and classes": Presentation, "People and research": Users, "Access and safety": ShieldCheck, "Past and planned": History, "Energy and nature": Leaf,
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

/** The sections, for a card's CollapsibleGroup. say: by heading, the finding (its key) its line quotes and what that counts, in place of its topics' names. */
export function FindingGroups({ found, place, say = {} }: { found: Found | null | undefined | "failed"; place: string; say?: Record<string, [key: string, of: string]> }) {
  if (found === "failed") return <Text type="supporting">What public records say of it did not load. Open the card again to retry.</Text>;
  return groupsOf(found, place).map((g) => {
    const cut = hintGuess(g), [key, of] = say[g.title] ?? [], quoted = g.parts.flatMap((p) => p.findings).find((f) => f.key === key && f.value !== null && markOf(f) !== "Guess");
    return <Fold key={g.title} defaultIsOpen={false} icon={ICONS[g.title] ?? Info} title={g.title} hint={quoted ? amount(quoted.value!, of) : cut ? <>{cut[0]}<Guess>{cut[1]}</Guess></> : hintOf(g)}><Parts parts={g.parts} /></Fold>;
  });
}
