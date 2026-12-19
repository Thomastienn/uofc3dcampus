// On a course's card, one of its folded sections: links to the outlines of the newest term that has some posted
// (data/outlines.json). Only Science posts them in one place, so a course without any says nothing.
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { readOn, type FactSource } from "../campus/facts/sources";
import { termOrder, type CourseIndex, type Outlines } from "./courses";

const title = ({ term, links }: Outlines) => `Course outline${links.length > 1 ? "s" : ""}, ${term}`;

/** term: the name of the term the card shows; undefined when the course is in none. */
export function CourseOutlines({ outlines, term }: { outlines: Outlines | undefined; term: string | undefined }) {
  if (!outlines) return null;
  const note = outlines.term === term ? "For the term shown."
    : !term || termOrder(outlines.term) < termOrder(term) ? "From a past term. Grading, exam dates and the textbook may change."
      : `For a later term than ${term}.`;
  return (
    <Collapsible value="outlines" trigger={<Text weight="semibold">{title(outlines)}</Text>}>
      <VStack gap={1} paddingBlock={2}>
        <Text type="supporting">{note}</Text>
        <List density="compact" edge="flush">
          {outlines.links.map((l) => (
            <ListItem key={l.url} label={<Link href={l.url} isExternalLink>{`Outline${l.sections ? ` for ${l.sections}` : ""} (PDF)`}</Link>} />
          ))}
        </List>
      </VStack>
    </Collapsible>
  );
}

export function outlineSource(ix: CourseIndex, outlines: Outlines | undefined): FactSource[] {
  const c = ix.credits.find((c) => c.what === "Links to course outlines");
  return outlines && c ? [{ what: title(outlines), kind: "fact", source: c.source, url: c.url, date: readOn(c.read!) }] : [];
}
