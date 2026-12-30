// On a course's card, one of its folded sections: what the outline of its term says (OutlineSaid.tsx), what all of its outlines say
// together (OutlinesTogether.tsx), then the links to them, those of older terms too (data/outlines.json, data/past_outlines.json). Only
// Science's are read; of the rest there are links alone, and a course without any says nothing.
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { FileText } from "lucide-react";
import { useEffect, useState } from "react";
import { firstOf } from "../../campus/facts/hints";
import { dayIn, readOn, type FactSource } from "../../campus/facts/sources";
import { Fold } from "../../ui/card/Fold";
import { size } from "../../ui/Header";
import type { CourseIndex, Outlines } from "../courses";
import { forSections, hintOf, loadGrading, mixOf, pick, termSay, unsure, type GradingFile } from "./grading";
import { OutlineSaid } from "./OutlineSaid";
import { OutlinesTogether } from "./OutlinesTogether";

// Science's outlines since Winter 2027 are on bridgeworks.science.ucalgary.ca, listed and credited by science.ucalgary.ca
const host = (url: string) => new URL(url).host.replace("bridgeworks.", "");
const ARCHIVE = "web.archive.org";
/** Up to so many outlines of a term are picked from a row of buttons, more from a list. */
const ROW = 3;

/** What a subject's outlines say; undefined while it loads, null when that failed. */
export function useGrading(subject: string) {
  const [got, setGot] = useState<{ subject: string; file: GradingFile | null }>();
  useEffect(() => {
    let live = true;
    loadGrading(subject).then((file) => live && setGot({ subject, file }));
    return () => void (live = false);
  }, [subject]);
  return got?.subject === subject ? got.file : undefined;
}

function PickOutline({ labels, value, onPick }: { labels: string[]; value: number; onPick: (i: number) => void }) {
  return (
    <VStack gap={1} hAlign="stretch">
      <Text type="supporting">The sections have different outlines.</Text>
      {labels.length > ROW
        ? <Selector label="Outline for" isLabelHidden size={size} width="100%" options={labels.map((label, i) => ({ value: `${i}`, label }))} value={`${value}`} onChange={(v) => onPick(+(v ?? 0))} />
        : <SegmentedControl label="Outline for" layout="fill" size={size} value={`${value}`} onChange={(v) => onPick(+v)}>{labels.map((l, i) => <SegmentedControlItem key={i} value={`${i}`} label={l} />)}</SegmentedControl>}
    </VStack>
  );
}

/** The outlines of one term as links, then every other term's. */
function Links({ links, others }: { links: Outlines; others: Outlines[] }) {
  return (
    <VStack gap={1}>
      <List density="compact" edge="flush" header={<Text type="label" color="secondary">{`The outline itself, ${links.term}`}</Text>}>
        {links.links.map((l) => (
          <ListItem key={l.url} label={<Link href={l.url} isExternalLink>{`Outline${l.sections ? ` for ${l.sections}` : ""} (PDF)`}</Link>} />
        ))}
      </List>
      {[links, ...others].some((o) => o.links.some((l) => host(l.url) === ARCHIVE)) && (
        <Text type="supporting">Outlines from closed university sites open as copies the Internet Archive kept. An old one can be of another course that had this number.</Text>
      )}
      {others.length > 0 && (
        <List density="compact" edge="flush" header={<Text type="label" color="secondary">Other terms</Text>}>
          {others.map((o) => (
            <ListItem key={o.term} label={o.term} description={
              <HStack gap={3} wrap="wrap">
                {o.links.map((l, i) => <Link key={l.url} href={l.url} isExternalLink>{l.sections ?? (o.links.length > 1 ? `Outline ${i + 1}` : "Outline")}</Link>)}
              </HStack>} />
          ))}
        </List>
      )}
    </VStack>
  );
}

/** outlines: newest term first. file: what those of the subject say (useGrading). term: the name of the term the card shows; undefined when the course is in none. */
export function CourseOutlines({ outlines, file, subject, number, term }: { outlines: Outlines[] | undefined; file: GradingFile | null | undefined; subject: string; number: string; term: string | undefined }) {
  const [at, setAt] = useState(0);
  if (!outlines) return null;
  const graded = file?.courses[number], { links, others, read } = pick(outlines, graded, term), shown = read[at] ?? read[0], said = shown?.said;
  const note = termSay(links.term, term), title = `Course outline${links.links.length > 1 || others.length ? "s" : ""}`;
  return (
    <Fold value="outlines" icon={FileText} title={title} hint={hintOf(title, read, links.term, term) ?? firstOf(title, [links, ...others].map((o) => o.term))}>
      <VStack gap={4} paddingBlock={2} hAlign="stretch">
        <VStack gap={2} hAlign="stretch">
          {note ? <Text weight={said ? "semibold" : undefined}>{note}</Text> : <Text type="supporting">{`For ${links.term}${said?.approved ? `, approved ${dayIn(said.approved)}` : ""}.`}</Text>}
          {said?.of && <Text weight="semibold">{`The file posted for ${links.term} is the one of ${said.of}. Its dates are of then.`}</Text>}
          {read.length > 1 && <PickOutline labels={forSections(read)} value={read.indexOf(shown)} onPick={setAt} />}
          {shown && !said && <Text color="secondary">We could not read what this grade is made of. The outline below has it.</Text>}
          {file === null && <Text color="secondary">What the outline says could not be loaded. Check your connection, then open the course again.</Text>}
        </VStack>
        {said && <OutlineSaid said={said} term={said.of || links.term !== term ? undefined : term} />}
        {said && <OutlinesTogether graded={graded!} usual={file!.usual[graded!.level]} subject={subject} number={number} term={said.of ?? links.term} final={unsure(said) ? undefined : mixOf(said.parts).final ?? 0} />}
        <Links links={links} others={others} />
      </VStack>
    </Fold>
  );
}

/** Where what it shows is from: the outlines whose words are on the card, then a row per site the links go to, each with its own credit in the index. */
export function outlineSources(ix: CourseIndex, outlines: Outlines[] | undefined, file: GradingFile | null | undefined, number: string, term: string | undefined): FactSource[] {
  if (!outlines) return [];
  const graded = file?.courses[number], { links, read } = pick(outlines, graded, term), labels = forSections(read);
  const hosts = new Set(outlines.flatMap((o) => o.links.map((l) => host(l.url)))), by = ix.credits.find((c) => c.what === "What the course outlines say");
  return [
    ...read.flatMap((o, i): FactSource[] => (o.said && by ? [{ what: `Grading, ${links.term}${read.length > 1 ? `, ${labels[i]}` : ""}`, kind: "fact", source: by.source, url: o.url, date: readOn(o.read), note: "Read from the file by a program, with rooms and emails left out. The outline itself is what counts." }] : [])),
    ...ix.credits.filter((c) => c.what === "Links to course outlines" && hosts.delete(host(c.url)))
      .map((c): FactSource => ({ what: host(c.url) === ARCHIVE ? "Course outlines, archived" : "Course outlines", kind: "fact", source: c.source, url: c.url, date: readOn(c.read!) })),
  ];
}
