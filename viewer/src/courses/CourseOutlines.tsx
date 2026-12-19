// On a course's card: links to the outlines of the newest term that has some, then the older terms, closed
// (data/outlines.json, data/past_outlines.json). Not every faculty posts them, so a course without any says nothing.
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { useState } from "react";
import { readOn, type FactSource } from "../campus/facts/sources";
import { termOrder, type CourseIndex, type Outlines } from "./courses";

const title = ({ term, links }: Outlines) => `Course outline${links.length > 1 ? "s" : ""}, ${term}`;
const host = (url: string) => new URL(url).host;
const ARCHIVE = "web.archive.org";

/** outlines: newest term first. term: the name of the term the card shows; undefined when the course is in none. */
export function CourseOutlines({ outlines, term }: { outlines: Outlines[] | undefined; term: string | undefined }) {
  const [open, setOpen] = useState(false);
  if (!outlines) return null;
  const [newest, ...older] = outlines;
  const note = newest.term === term ? "For the term shown."
    : !term || termOrder(newest.term) < termOrder(term) ? "From a past term. Grading, exam dates and the textbook may change."
      : `For a later term than ${term}.`;
  return (
    <VStack gap={2}>
      <List density="compact" edge="flush" header={
        <VStack gap={1}>
          <Text type="label" color="secondary">{title(newest)}</Text>
          <Text type="supporting">{note}</Text>
        </VStack>}>
        {newest.links.map((l) => (
          <ListItem key={l.url} label={<Link href={l.url} isExternalLink>{`Outline${l.sections ? ` for ${l.sections}` : ""} (PDF)`}</Link>} />
        ))}
      </List>
      {older.length > 0 && (
        <Collapsible isOpen={open} onOpenChange={setOpen} trigger={<Text color="secondary" hasTabularNumbers>{`Older outlines, ${older.length} term${older.length > 1 ? "s" : ""} back to ${older.at(-1)!.term}`}</Text>}>
          {open && (
            <List density="compact" edge="flush">
              {older.map((o) => (
                <ListItem key={o.term} label={o.term} description={
                  <HStack gap={3} wrap="wrap">
                    {o.links.map((l, i) => <Link key={l.url} href={l.url} isExternalLink>{l.sections ?? (o.links.length > 1 ? `Outline ${i + 1}` : "Outline")}</Link>)}
                  </HStack>} />
              ))}
            </List>
          )}
        </Collapsible>
      )}
      {outlines.some((o) => o.links.some((l) => host(l.url) === ARCHIVE)) && (
        <Text type="supporting">Outlines from closed university sites open as copies the Internet Archive kept. An old one can be of another course that had this number.</Text>
      )}
    </VStack>
  );
}

/** A row per site the links go to: each has its own credit in the index. */
export function outlineSource(ix: CourseIndex, outlines: Outlines[] | undefined): FactSource[] {
  const hosts = new Set((outlines ?? []).flatMap((o) => o.links.map((l) => host(l.url))));
  return ix.credits.filter((c) => c.what === "Links to course outlines" && hosts.delete(host(c.url)))
    .map((c) => ({ what: host(c.url) === ARCHIVE ? "Course outlines, archived" : "Course outlines", kind: "fact", source: c.source, url: c.url, date: readOn(c.read!) }));
}
