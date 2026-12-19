// On a course's card: links to the outlines of the newest term that has some posted (data/outlines.json). Only Science
// posts them in one place, so a course without any says nothing.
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
    <List density="compact" edge="flush" header={
      <VStack gap={1}>
        <Text type="label" color="secondary">{title(outlines)}</Text>
        <Text type="supporting">{note}</Text>
      </VStack>}>
      {outlines.links.map((l) => (
        <ListItem key={l.url} label={<Link href={l.url} isExternalLink>{`Outline${l.sections ? ` for ${l.sections}` : ""} (PDF)`}</Link>} />
      ))}
    </List>
  );
}

export function outlineSource(ix: CourseIndex, outlines: Outlines | undefined): FactSource[] {
  const c = ix.credits.find((c) => c.what === "Links to course outlines");
  return outlines && c ? [{ what: title(outlines), kind: "fact", source: c.source, url: c.url, date: readOn(c.read!) }] : [];
}
