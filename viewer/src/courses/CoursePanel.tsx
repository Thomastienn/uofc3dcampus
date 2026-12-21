// A course's card: what the calendar says, when its sections meet in the terms not over, and the building each kind of
// class is probably in and when it usually meets (where.ts), and its PASS study sessions (pass/); then, folded, the courses that name it, its outlines
// and the sources. Directions go to a study session's room only: no source says which room a class is in (courses.ts).
import { Button } from "@astryxdesign/core/Button";
import { CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { Divider } from "@astryxdesign/core/Divider";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Spinner } from "@astryxdesign/core/Spinner";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import { Fragment, useEffect, useMemo, useState } from "react";
import { loadAcademic } from "../campus/facts/facts";
import type { AcademicDates } from "../campus/facts/hours/academic";
import { campusIso } from "../campus/facts/hours/hours";
import { Sources } from "../campus/facts/Sources";
import { isOld, LIMIT, readOn, type FactSource } from "../campus/facts/sources";
import { sceneDate } from "../life/clock";
import { FindingGroups } from "../findings/FindingGroups";
import { foundSources, type Office } from "../findings/found";
import { inHand, useFound } from "../findings/useFound";
import { OfficeLine, officeSources } from "../findings/OfficeLine";
import { Header, size } from "../ui/Header";
import { ui, type RoomRef } from "../ui/store";
import { CourseOutlines, outlineSource } from "./CourseOutlines";
import { instructors, loadCourses, loadSubject, MAIN, openTerms, rateUrl, seasons, times, type CourseIndex, type CourseRef, type Section, type SubjectFile, type Term } from "./courses";
import { deadlineSay } from "./deadlines";
import { LeadsTo } from "./LeadsTo";
import { PassCard, passSource } from "./pass/PassCard";
import { loadPass, sessionsOf, type Pass } from "./pass/pass";
import { Requirement } from "./Requirement";
import { splitDescription } from "./requisites";
import { asOf, seatLines, seatsRead } from "./seats";
import { guessOf, LIKELY, loadWhere, named, odds, rest, usualTimes, whereSource, why, whyUsual, type Guess, type Where } from "./where";

/** The class search's status words, short beside their dot. */
const STATUS: Record<string, [word: string, dot: "success" | "warning" | "error"]> = { Open: ["Open", "success"], "Wait List": ["Wait list", "warning"], Closed: ["Closed", "error"] };
const KINDS: Record<string, string> = { LEC: "Lectures", LAB: "Labs", TUT: "Tutorials", SEM: "Seminars" };

/** The calendar, the class search for the term shown, and the past lists behind a guessed building.
 *  leads: the card lists courses that name this one. */
function sourcesOf(ix: CourseIndex, term: Term | undefined, leads: boolean, where: Where | null, sections: Section[]): FactSource[] {
  const calendar = ix.credits.find((c) => c.what.startsWith("Course catalog")), search = term && ix.credits.find((c) => c.what.includes(term.name));
  const past = ix.credits.find((c) => c.what.startsWith("Which courses past terms had")), seats = seatsRead(sections);
  return [
    ...(calendar ? [{ what: "Description, units and requirements", kind: "fact" as const, source: calendar.source, url: calendar.url, date: readOn(ix.fetched) }] : []),
    ...(calendar && leads ? [{ what: "Courses that name this one", kind: "fact" as const, source: calendar.source, url: calendar.url, date: readOn(ix.fetched), note: "Found by reading the prerequisites of every course. An unusual wording can hide one, so the list may miss some." }] : []),
    ...(past ? [{ what: "Past terms", kind: "fact" as const, source: past.source, url: past.url, date: `terms since ${ix.since}` }] : []),
    ...(term && search ? [{ what: `Times${sections.every((s) => s.seats) ? "" : ", seats"} and instructors, ${term.name}`, kind: "fact" as const, source: search.source, url: search.url, date: readOn(term.fetched) }] : []),
    ...(seats && search ? [{ what: `Seats and waitlists, ${term!.name}`, kind: "fact" as const, source: search.source, url: search.url, date: readOn(seats), note: "Classes taught together share their seats, so only how many wait for each is shown." }] : []),
    ...guessed(where, sections).map(({ k, g }) => whereSource(where!, `Building of the ${KINDS[k].toLowerCase()}`, `${why(g, sections[0].subject)} The university does not publish where classes meet.`)),
  ];
}

/** The kinds of class among the sections whose building is guessed. */
const guessed = (where: Where | null, sections: Section[]) => [...new Map(sections.map((s) => [s.component, s])).values()].flatMap((s) => {
  const g = KINDS[s.component] && s.location === MAIN && guessOf(where, s);
  return g ? [{ k: s.component, g }] : [];
});
/** Whether some class has no building to show: none is guessed, or a kind that meets on main campus has no guess. */
const unplaced = (where: Where | null, sections: Section[]) => {
  const kinds = guessed(where, sections).map(({ k }) => k);
  return !kinds.length || sections.some((s) => s.location === MAIN && !kinds.includes(s.component));
};

/** onRoom: directions to a study session's room. */
export function CoursePanel({ course: { subject, number, title }, onClose, onOpen, onRoom }: { course: CourseRef; onClose: () => void; onOpen: (c: CourseRef) => void; onRoom: (r: RoomRef) => void }) {
  /** undefined: loading; null: the fetch failed. */
  const [file, setFile] = useState<SubjectFile | null>();
  const [ix, setIx] = useState<CourseIndex | null>(null);
  const [where, setWhere] = useState<Where | null>(null);
  const [dates, setDates] = useState<AcademicDates | null>(null);
  const [pass, setPass] = useState<Pass | null>(null);
  const [termId, setTermId] = useState<string>();
  const [more, setMore] = useState(false);
  useEffect(() => {
    let live = true; // a slow subject must not land on the course opened after it
    setFile(undefined);
    loadSubject(subject).then((f) => live && setFile(f), () => live && setFile(null));
    loadCourses().then(setIx);
    loadWhere().then(setWhere);
    // together: without the dates the schedule's term would show as unknown for a moment
    Promise.all([loadPass(), loadAcademic()]).then(([p, d]) => (setDates(d), setPass(p)));
    return () => void (live = false);
  }, [subject]);
  useEffect(() => setMore(false), [subject, number]);
  const today = campusIso(sceneDate(location.search)).slice(0, 10);
  const found = useFound(`courses/${subject}`), offices = inHand(found)?.offices, code = `${subject} ${number}`;
  const c = file?.courses[number], { min, max } = c?.units ?? { min: 0, max: 0 };
  const leads = file?.leads[number], past = file?.past[number];
  const usual = usualTimes(file?.usual?.[number], ix?.terms ?? []);
  const terms = openTerms(ix?.terms ?? [], today);
  const { about, reqs } = splitDescription(c?.description ?? "");
  const offered = terms.filter((t) => file?.sections[number]?.[t.id]?.length);
  const term = offered.find((t) => t.id === termId) ?? offered[0];
  const study = useMemo(() => sessionsOf(pass, subject, number), [pass, subject, number]);
  const deadline = term && deadlineSay(dates, term.name, file!.sections[number]![term.id]!, today);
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
                  {deadline && <Text hasTabularNumbers>{deadline}</Text>}
                  {missing && <Text color="secondary">{`Not offered in ${missing}.`}</Text>}
                  <Sections sections={file!.sections[number]![term.id]!} where={where} cleared={term.cleared} offices={offices} onRoom={onRoom} />
                  {/* a guessed building has its Guess tag, and its source says why it is a guess */}
                  <Text type="supporting">{[asOf(isOld(term.fetched, LIMIT.sections) ? term.fetched : undefined, seatsRead(file!.sections[number]![term.id]!)).trim(),
                    unplaced(where, file!.sections[number]![term.id]!) && "The university does not publish where classes meet.",
                    file!.sections[number]![term.id]!.some((s) => instructors(s).length) && "Instructor names open a search on Rate My Professors."].filter(Boolean).join(" ")}</Text>
                </>
              )}
              {ix?.since && <Text color="secondary" hasTabularNumbers>{past ? `Ran before in ${seasons(past)}.` : `Not seen in a past term since ${ix.since}.`}</Text>}
              {usual.length > 0 && (
                <VStack gap={2}>
                  <Text type="label" color="secondary">Usual times, if it runs again</Text>
                  {usual.map((u) => (
                    <HStack key={u.say} gap={2} vAlign="center" wrap="wrap">
                      <Text hasTabularNumbers>{u.say}</Text>
                      <Token size="sm" label={`Guess, ${odds(u)} likely`} />
                    </HStack>
                  ))}
                </VStack>
              )}
            </VStack>
            {study.length > 0 && <PassCard key={`${subject} ${number} PASS`} pass={pass!} sessions={study} dates={dates} today={today} onRoom={onRoom} />}
            <Text type="supporting">{[c.career, c.faculty.replace(/^\w+ - /, ""), c.gfcHours && `Hours ${c.gfcHours}`].filter(Boolean).join(" · ")}</Text>
            <Divider />
            {/* keyed by course so the sections close on the next pick */}
            <CollapsibleGroup key={`${subject} ${number}`} hasDividers density={size === "lg" ? "spacious" : "balanced"}>
              {leads && <LeadsTo leads={leads} term={terms.at(-1)} onOpen={onOpen} />}
              <CourseOutlines outlines={file!.outlines?.[number]} term={term?.name} />
              <FindingGroups found={found} place={code} />
              {ix && <Sources list={[...sourcesOf(ix, term, !!leads, where, (term && file!.sections[number]![term.id]) ?? []),
              ...(usual.length ? ix.credits.filter((c) => c.what.startsWith("Days and start times of past")).map((c) => ({ what: "Usual times", kind: "guess" as const, source: c.source, url: c.url, date: readOn(c.read!), note: whyUsual(usual) })) : []),
              ...(deadline ? dates!.credits.map((c) => ({ what: `Deadlines, ${term!.name}`, kind: "fact" as const, source: c.source, url: c.url, date: readOn(dates!.fetched) })) : []), ...(study.length ? [passSource(pass!)] : []), ...outlineSource(ix, file!.outlines?.[number]), ...foundSources(inHand(found), [code]), ...officeSources(offices, (term && file!.sections[number]![term.id]) ?? [])]} />}
            </CollapsibleGroup>
          </>
        )}
    </VStack>
  );
}

/** The building a kind of class is likeliest in, its odds, and the next likeliest. */
function Place({ g }: { g: Guess }) {
  const all = ui.get().buildings, [best] = g.at, more = rest(g, all);
  return (
    <>
      <HStack gap={2} vAlign="center" wrap="wrap">
        <Text>{`${best.pct >= LIKELY ? "Probably" : "Maybe"} in ${named(best, all)}`}</Text>
        <Token size="sm" label={`Guess, ${odds(best)} likely`} />
      </HStack>
      {more && <Text type="supporting">{more}</Text>}
    </>
  );
}

/** A term's sections, one list per kind (lectures, tutorials...) in the order the class search gives them. */
function Sections({ sections, where, cleared, offices, onRoom }: { sections: Section[]; where: Where | null; cleared: string | undefined; offices: Record<string, Office> | undefined; onRoom: (r: RoomRef) => void }) {
  const at = new Map(guessed(where, sections).map(({ k, g }) => [k, g])), today = campusIso(sceneDate(location.search)).slice(0, 10);
  return [...new Set(sections.map((s) => s.component))].map((k) => (
    <List key={k} density="compact" edge="flush" header={
      <VStack gap={1}>
        <Text type="label" color="secondary">{KINDS[k] ?? k}</Text>
        {at.has(k) && <Place g={at.get(k)!} />}
      </VStack>}>
      {sections.filter((s) => s.component === k).map((s) => {
        const status = s.seats?.status ?? s.status, [word, dot] = STATUS[status ?? ""] ?? [status, "neutral" as const], who = instructors(s);
        const lines = s.seats ? seatLines(s.seats, cleared, today) : [];
        return (
          <ListItem key={s.section} label={<Text hasTabularNumbers>{times(s)}</Text>}
            description={lines.length || who.length ? (
              <VStack>
                {lines.map((l, i) => <Text key={i} color="secondary" hasTabularNumbers>{l}</Text>)}
                {who.length > 0 && <Text color="secondary">{who.map((n, i) => <Fragment key={n}>{i > 0 && ", "}<Link href={rateUrl(n)} isExternalLink>{n}</Link></Fragment>)}</Text>}
                {who.map((n) => offices?.[n] && <OfficeLine key={n} office={offices[n]} who={who.length > 1 ? n : undefined} onRoom={onRoom} />)}
              </VStack>) : undefined}
            startContent={<Text weight="semibold" hasTabularNumbers>{s.section}</Text>}
            endContent={word && <HStack gap={1} vAlign="center"><StatusDot variant={dot} label={word} /><Text color="secondary">{word}</Text></HStack>} />
        );
      })}
    </List>
  ));
}
