// A course's card: what the calendar says and when its sections meet in the terms not over. No Directions: a course
// has no room to walk to (courses.ts).
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Spinner } from "@astryxdesign/core/Spinner";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Fragment, useEffect, useState } from "react";
import { Sources } from "../campus/facts/Sources";
import { isOld, LIMIT, readOn, type FactSource } from "../campus/facts/sources";
import { Header, size } from "../ui/Header";
import { day, instructors, loadCourses, loadSubject, openTerms, rateUrl, times, type CourseIndex, type CourseRef, type Section, type SubjectFile, type Term } from "./courses";
import { Requirement } from "./Requirement";
import { splitDescription } from "./requisites";

/** The class search's status words, short beside their dot. */
const STATUS: Record<string, [word: string, dot: "success" | "warning" | "error"]> = { Open: ["Open", "success"], "Wait List": ["Wait list", "warning"], Closed: ["Closed", "error"] };
const KINDS: Record<string, string> = { LEC: "Lectures", LAB: "Labs", TUT: "Tutorials", SEM: "Seminars" };

/** The calendar, and the class search for the term shown. */
function sourcesOf(ix: CourseIndex, term: Term | undefined): FactSource[] {
  const calendar = ix.credits.find((c) => c.what.startsWith("Course catalog")), search = term && ix.credits.find((c) => c.what.includes(term.name));
  return [
    ...(calendar ? [{ what: "Description, units and requirements", kind: "fact" as const, source: calendar.source, url: calendar.url, date: readOn(ix.fetched) }] : []),
    ...(term && search ? [{ what: `Times, seats and instructors, ${term.name}`, kind: "fact" as const, source: search.source, url: search.url, date: readOn(term.fetched) }] : []),
  ];
}

export function CoursePanel({ course: { subject, number, title }, onClose, onOpen }: { course: CourseRef; onClose: () => void; onOpen: (c: CourseRef) => void }) {
  /** undefined: loading; null: the fetch failed. */
  const [file, setFile] = useState<SubjectFile | null>();
  const [ix, setIx] = useState<CourseIndex | null>(null);
  const [termId, setTermId] = useState<string>();
  const [more, setMore] = useState(false);
  useEffect(() => {
    setFile(undefined);
    loadSubject(subject).then(setFile, () => setFile(null));
    loadCourses().then(setIx);
  }, [subject]);
  useEffect(() => setMore(false), [subject, number]);
  const c = file?.courses[number], { min, max } = c?.units ?? { min: 0, max: 0 };
  const terms = openTerms(ix?.terms ?? [], new Date().toISOString().slice(0, 10));
  const { about, reqs } = splitDescription(c?.description ?? "");
  const offered = terms.filter((t) => file?.sections[number]?.[t.id]?.length);
  const term = offered.find((t) => t.id === termId) ?? offered[0];
  const missing = terms.filter((t) => !offered.includes(t)).map((t) => t.name).join(" or ");
  return (
    <VStack gap={4}>
      <Header title={`${subject} ${number}`} sub={title} onClose={onClose} />
      {file === undefined ? <Spinner size="sm" />
        : !c ? <Text color="secondary">This course could not be loaded. Check your connection, then open it again.</Text>
        : (
          <>
            <Text color="secondary" hasTabularNumbers>
              {[`${min === max ? min : `${min} to ${max}`} units`, c.components.map((k) => k.name).join(", ")].filter(Boolean).join(" · ")}
            </Text>
            {about.length > 0 && (
              <VStack gap={1} hAlign="start">
                {more ? <VStack gap={2}>{about.map((p, i) => <Text key={i}>{p}</Text>)}</VStack>
                  : <Text maxLines={3} hasTruncateTooltip={false}>{about.join(" ")}</Text>}
                <Button size="sm" variant="ghost" label={more ? "Show less" : "Show more"} onClick={() => setMore(!more)} />
              </VStack>
            )}
            {reqs.map((r, i) => (
              <Requirement key={i} {...r} self={`${subject} ${number}`} ix={ix} onOpen={onOpen} />
            ))}
            <Divider />
            <VStack gap={3}>
              <Heading level={3}>Schedule</Heading>
              {!term ? <Text color="secondary">{`No sections in ${missing || "the coming terms"}.`}</Text> : (
                <>
                  {offered.length > 1 && (
                    <SegmentedControl label="Term" layout="fill" size={size} value={term.id} onChange={setTermId}>
                      {offered.map((t) => <SegmentedControlItem key={t.id} value={t.id} label={t.name} />)}
                    </SegmentedControl>
                  )}
                  {missing && <Text color="secondary">{`Not offered in ${missing}.`}</Text>}
                  <Sections sections={file!.sections[number]![term.id]!} />
                  <Text type="supporting">{`${isOld(term.fetched, LIMIT.sections) ? `Times and seats from ${day(term.fetched)}; they may have changed. ` : ""}The university does not publish class rooms.${file!.sections[number]![term.id]!.some((s) => instructors(s).length) ? " Instructor names open a search on Rate My Professors." : ""}`}</Text>
                </>
              )}
            </VStack>
            <Text type="supporting">{[c.career, c.faculty.replace(/^\w+ - /, ""), c.gfcHours && `Hours ${c.gfcHours}`].filter(Boolean).join(" · ")}</Text>
            {ix && <Sources list={sourcesOf(ix, term)} />}
          </>
        )}
    </VStack>
  );
}

/** A term's sections, one list per kind (lectures, tutorials...) in the order the class search gives them. */
function Sections({ sections }: { sections: Section[] }) {
  return [...new Set(sections.map((s) => s.component))].map((k) => (
    <List key={k} density="compact" edge="flush" header={<Text type="label" color="secondary">{KINDS[k] ?? k}</Text>}>
      {sections.filter((s) => s.component === k).map((s) => {
        const [word, dot] = STATUS[s.status ?? ""] ?? [s.status, "neutral" as const], who = instructors(s);
        return (
          <ListItem key={s.section} label={<Text hasTabularNumbers>{times(s)}</Text>}
            description={who.length ? who.map((n, i) => <Fragment key={n}>{i > 0 && ", "}<Link href={rateUrl(n)} isExternalLink>{n}</Link></Fragment>) : undefined}
            startContent={<Text weight="semibold" hasTabularNumbers>{s.section}</Text>}
            endContent={word && <HStack gap={1} vAlign="center"><StatusDot variant={dot} label={word} /><Text color="secondary">{word}</Text></HStack>} />
        );
      })}
    </List>
  ));
}
