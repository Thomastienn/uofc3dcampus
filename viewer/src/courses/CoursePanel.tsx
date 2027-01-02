// A course's card, in the order a student asks: when its sections meet in the terms not over, with their seats and teachers
// (Sections.tsx); then, a line each, what it needs first, the next deadline, its outlines (outline/), the courses that name it, its PASS
// study sessions (pass/); under More what the calendar says of it, past terms and usual times (where.ts); last the sources.
// Directions go to a study session's room only: no source says which room a class is in (courses.ts).
import { CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Ban, CalendarClock, Clock, History, Info, ListChecks } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { cardQuery } from "../camera/cardLink";
import { loadAcademic } from "../campus/facts/facts";
import type { AcademicDates } from "../campus/facts/hours/academic";
import { campusIso } from "../campus/facts/hours/hours";
import { fit, MORE } from "../campus/facts/hints";
import { lower } from "../campus/facts/roomFacts";
import { Sources } from "../campus/facts/Sources";
import { isOld, LIMIT, readOn, type FactSource } from "../campus/facts/sources";
import { leftText, nearText } from "../dates/list";
import { sceneDate } from "../life/clock";
import { FindingGroups } from "../findings/FindingGroups";
import { foundSources, groupsOf } from "../findings/found";
import { officeSources } from "../findings/OfficeLine";
import { inHand, useFound } from "../findings/useFound";
import { Fold } from "../ui/card/Fold";
import { Guess } from "../ui/card/Guess";
import { Header, size } from "../ui/Header";
import { courseCard, useLooked } from "../ui/search/recent/cards";
import type { Person } from "../staff/staff";
import { ui } from "../ui/store";
import { day, instructors, loadCourses, loadSubject, openTerms, seasons, type CourseIndex, type CourseRef, type Section, type SubjectFile, type Term } from "./courses";
import { deadlineSay } from "./deadlines";
import { LeadsTo } from "./LeadsTo";
import { CourseOutlines, outlineSources, useGrading } from "./outline/CourseOutlines";
import { PassCard, passSource } from "./pass/PassCard";
import { loadPass, passDay, sessionsOf, type Pass } from "./pass/pass";
import { Requirement } from "./Requirement";
import { needsHint, splitDescription } from "./requisites";
import { asOf, loadSeats, seatsRead, withSeats, type SeatsRow } from "./seats";
import { guessed, KINDS, NAMES, Sections } from "./Sections";
import { loadWhere, named, odds, rest, usualTimes, whereSource, why, whyUsual, type Guess as Place, type Where } from "./where";

/** The calendar, the class search for the term shown, and the past lists behind a guessed building.
 *  leads: the card lists courses that name this one. */
function sourcesOf(ix: CourseIndex, term: Term | undefined, leads: boolean, where: Where | null, sections: Section[]): FactSource[] {
  const calendar = ix.credits.find((c) => c.what.startsWith("Course catalog")), search = term && ix.credits.find((c) => c.what.includes(term.name));
  const past = ix.credits.find((c) => c.what.startsWith("Which courses past terms had")), seats = seatsRead(sections);
  return [
    ...(calendar ? [{ what: "Description, units and requirements", kind: "fact" as const, source: calendar.source, url: calendar.url, date: readOn(ix.fetched) }] : []),
    ...(calendar && leads ? [{ what: "Courses that name this one", kind: "fact" as const, source: calendar.source, url: calendar.url, date: readOn(ix.fetched), note: "Found by reading the prerequisites of every course. An unusual wording can hide one, so the list may miss some." }] : []),
    ...(past ? [{ what: "Past terms", kind: "fact" as const, source: past.source, url: past.url, date: `terms since ${ix.since}` }] : []),
    ...(term && search ? [{ what: `Times${sections.every((s) => s.seats) ? "" : ", seats"} and instructors, ${term.name}`, kind: "fact" as const, source: search.source, url: search.url, date: readOn(term.fetched), note: `The university does not publish where classes meet.${sections.some((s) => instructors(s).length) ? ` ${NAMES}` : ""}` }] : []),
    ...(seats && search ? [{ what: `Seats and waitlists, ${term!.name}`, kind: "fact" as const, source: search.source, url: search.url, date: readOn(seats.slice(0, 10)), note: "They may have changed since. Classes taught together share their seats, so only how many wait for each is shown." }] : []),
    ...guessed(where, sections).map(({ k, g }) => whereSource(where!, `Building of the ${KINDS[k].toLowerCase()}`, `${likely(g)} ${why(g, sections[0].subject)} The university does not publish where classes meet.`)),
  ];
}

/** The card says the likeliest building only; here are the others too. */
function likely(g: Place) {
  const all = ui.get().buildings, more = rest(g, all);
  return `${named(g.at[0], all)} ${odds(g.at[0])}${more ? `. ${more.replace(/\.$/, "")}` : ""}.`;
}

/** What it needs before or with it: a line of its own. The other labels (antirequisites, notes) are under the last one. */
const NEEDS = /^(Pre|Coreq)/;
const density = size === "lg" ? "spacious" : "balanced";

/** onBack: to the card or list it was opened from; onOpen: another course, or this one in another term; onPerson: a teacher's staff card, over this one. */
export function CoursePanel({ course, onBack, onClose, onOpen: open, onPerson }: { course: CourseRef; onBack?: () => void; onClose: () => void; onOpen: (c: CourseRef) => void; onPerson: (p: Person) => void }) {
  useLooked(courseCard(course));
  const { subject, number, title, term: termId, from } = course;
  // one opened from the course it came from is the way back to it
  const onOpen = (c: CourseRef) => open(from && c.subject === from.subject && c.number === from.number ? from : { ...c, term: termId, from: course });
  /** undefined: loading; null: the fetch failed. */
  const [file, setFile] = useState<SubjectFile | null>();
  const [ix, setIx] = useState<CourseIndex | null>(null);
  const [where, setWhere] = useState<Where | null>(null);
  const [dates, setDates] = useState<AcademicDates | null>(null);
  const [pass, setPass] = useState<Pass | null>(null);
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
  const today = campusIso(sceneDate(location.search)).slice(0, 10);
  const found = useFound(`courses/${subject}`), grading = useGrading(subject), staff = inHand(found)?.staff, code = `${subject} ${number}`;
  // most teachers' offices are on the card their name opens; another page's stays where it says another room
  const offices = Object.fromEntries(Object.entries(inHand(found)?.offices ?? {}).filter(([n, o]) => !staff?.[n]?.offices?.some((x) => x.building === o.building && x.room === (o.room ?? undefined))));
  const c = file?.courses[number], { min, max } = c?.units ?? { min: 0, max: 0 };
  const leads = file?.leads[number], past = file?.past[number];
  const usual = usualTimes(file?.usual?.[number], ix?.terms ?? []);
  const terms = openTerms(ix?.terms ?? [], today);
  const { about, reqs } = splitDescription(c?.description ?? "");
  const offered = terms.filter((t) => file?.sections[number]?.[t.id]?.length);
  const term = offered.find((t) => t.id === termId) ?? offered[0];
  const sessions = useMemo(() => sessionsOf(pass, subject, number), [pass, subject, number]);
  const study = sessions.length > 0 && <PassCard pass={pass!} sessions={sessions} dates={dates} today={today} />;
  // out of its term it is no answer to anyone, so it goes under More
  const studyNow = study && !["ended", "unknown"].includes(passDay(pass!, dates, today).kind);
  const deadline = term && deadlineSay(dates, term.name, file!.sections[number]![term.id]!, today);
  const missing = terms.filter((t) => !offered.includes(t)).map((t) => t.name).join(" or ");
  const [live, setLive] = useState<SeatsRow[] | null>(null);
  useEffect(() => {
    let on = true; // as above
    setLive(null);
    if (term) void loadSeats(term.id, subject).then((r) => on && setLive(r));
    return () => void (on = false);
  }, [subject, term?.id]);
  const sections = withSeats((term && file!.sections[number]![term.id]) ?? [], live);
  const asked = term && asOf(isOld(term.fetched, LIMIT.sections) ? term.fetched : undefined, seatsRead(sections)).trim();
  const requirement = (r: (typeof reqs)[number], hasLabel = true) => <Requirement key={r.label + r.text} {...r} hasLabel={hasLabel} self={code} ix={ix} onOpen={onOpen} />;
  const needs = reqs.filter((r) => NEEDS.test(r.label)), needTitle = needs.length > 1 ? "Pre- and corequisites" : needs[0]?.label, anti = reqs.filter((r) => r.label === "Antirequisites"), notes = reqs.filter((r) => !needs.includes(r) && !anti.includes(r));
  const before = ix?.since && (past ? `Ran before in ${seasons(past)}.` : `Not seen in a past term since ${ix.since}.`);
  const runs = (
    <VStack gap={2}>
      {before && <Text color="secondary" hasTabularNumbers>{before}</Text>}
      {usual.length > 0 && <Text type="label" color="secondary">Usual times, if it runs again</Text>}
      {usual.map((u) => (
        <VStack key={u.term} gap={1} hAlign="start">
          <Text>{`${u.term}, ${u.kind}`}</Text>
          <Guess icon={Clock} what="The days and times are a guess" why={`${u.term} is not posted yet. This goes by its past terms: guesses like it were right ${odds(u)} of the time.`}>
            <Text weight="semibold" hasTabularNumbers>{u.say}</Text><Text color="secondary" hasTabularNumbers> · <Text type="inherit" textWrap="nowrap">{`${odds(u)} likely`}</Text></Text>
          </Guess>
        </VStack>
      ))}
    </VStack>
  );
  return (
    <VStack gap={4}>
      <VStack gap={0} data-peek><Header title={code} sub={title} share={cardQuery({ card: "course", id: code })} back={onBack} onClose={onClose} /></VStack>
      {file === undefined ? <Spinner size="sm" />
        : !c ? <Text color="secondary">This course could not be loaded. Check your connection, then open it again.</Text>
        : (
          <>
            {!term ? <VStack gap={3} data-peek="open"><Text weight="semibold">{`No sections in ${missing || "the coming terms"}.`}</Text>{runs}</VStack> : (
              <>
                <VStack gap={2} hAlign="stretch">
                  {offered.length > 1 && (
                    <SegmentedControl label="Term" layout="fill" size={size} value={term.id} onChange={(term) => open({ ...course, term })}>
                      {offered.map((t) => <SegmentedControlItem key={t.id} value={t.id} label={t.name} />)}
                    </SegmentedControl>
                  )}
                  {(offered.length < 2 || asked) && (
                    <HStack gap={2} vAlign="center" justify="between" wrap="wrap">
                      {offered.length < 2 && <Text type="label" color="secondary">{term.name}</Text>}
                      {asked && <Text type="supporting" hasTabularNumbers>{asked}</Text>}
                    </HStack>
                  )}
                  {missing && <Text type="supporting">{`Not offered in ${missing}.`}</Text>}
                </VStack>
                {/* keyed so a long list closes on the next pick */}
                <Sections key={code + term.id} sections={sections} where={where} cleared={term.cleared} today={today} offices={offices} staff={staff} onPerson={onPerson} />
              </>
            )}
            {/* keyed by course so the sections close on the next pick */}
            <CollapsibleGroup key={code} hasDividers density={density}>
              {needs.length > 0 && (
                <Fold value="needs" icon={ListChecks} title={needTitle} hint={ix && needs.length === 1 ? needsHint(needTitle, needs[0].text, code, ix) : undefined}>
                  <VStack gap={3} paddingBlock={2}>{needs.map((r) => requirement(r, needs.length > 1))}</VStack>
                </Fold>
              )}
              {deadline && <Fold value="deadline" icon={CalendarClock} title="Next deadline" hint={deadline.hint}>
                <VStack gap={2} paddingBlock={2}>
                  <List density="balanced" edge="flush">
                    {deadline.days.map(({ date, texts }, i) => {
                      const [month, n] = day(date).split(" "), near = i ? nearText(date, today) : leftText({ from: date }, today);
                      return <ListItem key={date} align="start" startContent={<VStack gap={0} hAlign="center" width={36}><Text weight="semibold" hasTabularNumbers>{n}</Text><Text type="supporting">{month}</Text></VStack>}
                        label={<VStack gap={0}>{texts.map((t) => <Text key={t}>{t}</Text>)}{near && <Text type="supporting">{near}</Text>}</VStack>} />;
                    })}
                  </List>
                  {deadline.some && <Text type="supporting">These are for regular term sections.</Text>}
                </VStack>
              </Fold>}
              {/* keyed by term too: which section's outline is picked is that term's */}
              <CourseOutlines key={`outlines ${term?.id}`} outlines={file!.outlines?.[number]} file={grading} subject={subject} number={number} term={term?.name} />
              {leads && <LeadsTo leads={leads} term={terms.at(-1)} onOpen={onOpen} />}
              {studyNow && study}
              <Fold value="more" icon={Info} title={MORE} hint={fit(MORE, [`${min === max ? min : `${min} to ${max}`} units`, ...(anti.length ? ["antirequisites"] : []), ...(term && before ? ["past terms"] : []), ...groupsOf(inHand(found), code).map((g) => lower(g.title))])}>
                <VStack gap={3}>
                  {about.map((p, i) => <Text key={i}>{p}</Text>)}
                  {notes.map((r) => requirement(r))}
                  <Text type="supporting">{[c.components.map((k) => k.name).join(", "), c.career, c.faculty.replace(/^\w+ - /, ""), c.gfcHours && `Hours ${c.gfcHours}`].filter(Boolean).join(". ")}</Text>
                  <CollapsibleGroup hasDividers density={density}>
                    {anti.length > 0 && <Fold value="anti" icon={Ban} title="Antirequisites" hint="No credit for both">
                      <VStack gap={3} paddingBlock={2}><Text type="supporting">Courses you cannot also get credit for.</Text>{anti.map((r) => requirement(r, false))}</VStack>
                    </Fold>}
                    {!studyNow && study}
                    {term && before && <Fold value="past" icon={History} title={usual.length ? "Past and usual times" : "Past terms"} hint={past ? `Last ${past.at(-1)}` : "No past term seen"}><VStack paddingBlock={2}>{runs}</VStack></Fold>}
                    <FindingGroups found={found} place={code} />
                  </CollapsibleGroup>
                </VStack>
              </Fold>
              {ix && <Sources list={[...sourcesOf(ix, term, !!leads, where, sections),
                ...(usual.length ? ix.credits.filter((c) => c.what.startsWith("Days and start times of past")).map((c) => ({ what: "Usual times", kind: "guess" as const, source: c.source, url: c.url, date: readOn(c.read!), note: whyUsual(usual) })) : []),
                ...(deadline ? dates!.credits.map((c) => ({ what: `Deadlines, ${term!.name}`, kind: "fact" as const, source: c.source, url: c.url, date: readOn(dates!.fetched) })) : []), ...(study ? [passSource(pass!)] : []), ...outlineSources(ix, file!.outlines?.[number], grading, number, term?.name), ...foundSources(inHand(found), [code]), ...officeSources(offices, sections)]} />}
            </CollapsibleGroup>
          </>
        )}
    </VStack>
  );
}
