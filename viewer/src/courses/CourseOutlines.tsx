// On a course's card, one of its folded sections: links to the outlines of the newest term that has some, then of every
// older one (data/outlines.json, data/past_outlines.json). Not every faculty posts them, so a course without any says nothing.
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { FileText } from "lucide-react";
import { readOn, type FactSource } from "../campus/facts/sources";
import { Fold } from "../ui/card/Fold";
import { termOrder, type CourseIndex, type Outlines } from "./courses";

// Science's outlines since Winter 2027 are on bridgeworks.science.ucalgary.ca, listed and credited by science.ucalgary.ca
const host = (url: string) => new URL(url).host.replace("bridgeworks.", "");
const ARCHIVE = "web.archive.org";

/** outlines: newest term first. term: the name of the term the card shows; undefined when the course is in none. */
export function CourseOutlines({ outlines, term }: { outlines: Outlines[] | undefined; term: string | undefined }) {
  if (!outlines) return null;
  const [newest, ...older] = outlines;
  const note = newest.term === term ? "For the term shown."
    : !term || termOrder(newest.term) < termOrder(term) ? "From a past term. Grading, exam dates and the textbook may change."
      : `For a later term than ${term}.`;
  const hint = `${newest.term}${older.length ? ` and ${older.length} older term${older.length > 1 ? "s" : ""}` : ""}`;
  return (
    <Fold value="outlines" icon={FileText} hue="blue" title={`Course outline${newest.links.length > 1 || older.length ? "s" : ""}`} hint={hint}>
      <VStack gap={1} paddingBlock={2}>
        <Text type="supporting">{note}</Text>
        <List density="compact" edge="flush">
          {newest.links.map((l) => (
            <ListItem key={l.url} label={<Link href={l.url} isExternalLink>{`Outline${l.sections ? ` for ${l.sections}` : ""} (PDF)`}</Link>} />
          ))}
        </List>
        {outlines.some((o) => o.links.some((l) => host(l.url) === ARCHIVE)) && (
          <Text type="supporting">Outlines from closed university sites open as copies the Internet Archive kept. An old one can be of another course that had this number.</Text>
        )}
        {older.length > 0 && (
          <List density="compact" edge="flush" header={<Text type="label" color="secondary">Older terms</Text>}>
            {older.map((o) => (
              <ListItem key={o.term} label={o.term} description={
                <HStack gap={3} wrap="wrap">
                  {o.links.map((l, i) => <Link key={l.url} href={l.url} isExternalLink>{l.sections ?? (o.links.length > 1 ? `Outline ${i + 1}` : "Outline")}</Link>)}
                </HStack>} />
            ))}
          </List>
        )}
      </VStack>
    </Fold>
  );
}

/** A row per site the links go to: each has its own credit in the index. */
export function outlineSource(ix: CourseIndex, outlines: Outlines[] | undefined): FactSource[] {
  const hosts = new Set((outlines ?? []).flatMap((o) => o.links.map((l) => host(l.url))));
  return ix.credits.filter((c) => c.what === "Links to course outlines" && hosts.delete(host(c.url)))
    .map((c) => ({ what: host(c.url) === ARCHIVE ? "Course outlines, archived" : "Course outlines", kind: "fact", source: c.source, url: c.url, date: readOn(c.read!) }));
}
