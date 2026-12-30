// Courses as rows of the search list (find/find.ts findCourses): a subject row opens its courses, a course row its card.
// The Courses card (CoursesPanel.tsx) has the same rows.
// Above every subject: how many classes the schedule has on main campus now (courses.ts classesNow). Classes, not people.
import { ListItem } from "@astryxdesign/core/List";
import { BookOpen, DoorOpen, FileCheck, Gauge,GraduationCap, ScrollText, type LucideIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Text } from "@astryxdesign/core/Text";
import { loadAcademic } from "../campus/facts/facts";
import { academicDay, offSay, type AcademicDates } from "../campus/facts/hours/academic";
import { campusClock, campusIso } from "../campus/facts/hours/hours";
import { sceneDate } from "../life/clock";
import type { Wording } from "../map/places/query/load";
import { Disc } from "../ui/card/Disc";
import { courseMeanings } from "./find/about";
import { findCourses, type Only } from "./find/find";
import { PassHits, PassOffer, usePassToday, type PassToday } from "./pass/PassHits";
import { classesNow, day, loadCourses, loadTopics, openTerms, type CourseIndex, type CourseRef, type Term, type Topics } from "./courses";

const NONE: ReturnType<typeof findCourses> = { hits: [], first: false };
let meanings: ReturnType<typeof courseMeanings> | undefined;
/** What the courses are about, made once, by the first search that needs it: 6,000 titles take a moment. */
const about = (ix: CourseIndex, { phrases, vectors }: Wording) => (vectors ? (meanings ??= courseMeanings(ix, phrases?.subjects ?? {}, vectors)) : undefined);
/** The courses for q; none until the index is in. alone: no place matches q and it asks for nothing else. pass: q asks for those with a study session today.
 *  loaded: every file they could be found by is in. */
export function useCourses(q: string, alone: boolean, wording: Wording | null): ReturnType<typeof findCourses> & { pass?: PassToday; loaded: boolean } {
  const [ix, setIx] = useState<CourseIndex | null>(null), [topics, setTopics] = useState<Topics | null>(null);
  useEffect(() => void loadCourses().then(setIx), []);
  const found = useMemo(() => (ix ? findCourses(ix, q, alone, topics, alone && wording ? about(ix, wording) : undefined) : NONE), [ix, q, alone, topics, wording]), pass = usePassToday(ix, q);
  const miss = !!ix && !!wording && alone && !found.hits.length && q.trim().length > 2;
  useEffect(() => { if (miss) void loadTopics().then(setTopics); }, [miss]);
  const loaded = !!ix && (!miss || !!topics);
  return pass ? { ...NONE, first: true, pass, loaded } : { ...found, loaded };
}

/** The classes scheduled on main campus now, as a row that picks nothing. */
function ClassesNow() {
  const [data, setData] = useState<[CourseIndex | null, AcademicDates | null] | null>(null);
  useEffect(() => void Promise.all([loadCourses(), loadAcademic()]).then(setData), []);
  const [ix, dates] = data ?? [];
  if (!ix?.terms.length || dates === undefined) return null;
  const at = sceneDate(location.search), date = campusIso(at).slice(0, 10);
  const c = classesNow(ix.load, dates, date, campusClock(at).min), why = offSay(academicDay(dates, date)), n = (k: number) => `${k.toLocaleString("en-CA")} ${k === 1 ? "class" : "classes"}`;
  return (
    <ListItem align="first-line" startContent={<Disc icon={Gauge} hue="cyan" />}
      label={c ? `${c.now ? n(c.now) : "No classes"} scheduled now on main campus` : "No classes scheduled today on main campus"}
      description={<Text type="supporting" color="secondary" hasTabularNumbers>
        {`${c ? `Most today: ${n(c.peak)} at ${c.at}. ` : why && `${why}. `}Classes, not people. Schedule as of ${day(openTerms(ix.terms, date)[0].fetched)}.`}
      </Text>} />
  );
}

/** The lists of what next term's courses do not have (find.ts Only): the words a search asks for one by, and what is said of it. */
const LISTS: Record<Only, { ask: string; icon: LucideIcon; name: string; courses: string; note: (ix: CourseIndex, term: Term) => string }> = {
  free: { ask: "no prerequisites", icon: DoorOpen, name: "No prerequisites, seats open", courses: "courses",
    note: (_, term) => `The calendar lists no prerequisites, and seats were open on ${day(term.fetched)}. Some may be kept for students of a program.` },
  noFinal: { ask: "no final exam", icon: FileCheck, name: "No final exam", courses: "Science courses",
    note: ({ noFinal }) => `No final exam, by their posted outlines. We could read those of ${noFinal!.of} courses on ${day(noFinal!.read)}. Only Science courses with a posted outline are covered: any other course may have no final too.` },
};
/** Above every subject, the way to one of those lists; above its courses (no onOpen), what it is. together: with another list, so its own count is not theirs. */
function Without({ list, together, onOpen }: { list: Only; together?: boolean; onOpen?: () => void }) {
  const [ix, setIx] = useState<CourseIndex | null>(null), { icon, name, courses, note } = LISTS[list];
  useEffect(() => void loadCourses().then(setIx), []);
  const term = ix?.terms.find((t) => t.name === ix[list]?.term);
  if (!ix?.[list] || !term) return null;
  const n = Object.values(ix[list].subjects).flat().length, count = `${n} ${courses} in ${term.name}`, disc = <Disc icon={icon} hue="blue" />;
  if (onOpen && !n) return null; // a term whose outlines are not posted yet
  return onOpen ? <ListItem label={name} description={count} startContent={disc} onClick={onOpen} /> : (
    <ListItem align="first-line" startContent={disc} label={together ? name : count}
      description={<Text type="supporting" color="secondary" hasTabularNumbers>{note(ix, term)}</Text>} />
  );
}

/** q: the search they are for. onSearch: puts a new one in the field. onPrograms: opens every program. onCourses: opens the Courses card, a row in place of every subject. peek: a phone's sheet opens down to the first rows. */
export function CourseHits({ q, hits, more, subjects, all, only, pass, onSearch, onCourse, onPrograms, onCourses, peek }: { q: string; hits: ReturnType<typeof findCourses>["hits"]; more?: number; subjects?: number; all?: boolean; only?: Only[]; pass?: PassToday; onSearch: (q: string) => void; onCourse: (c: CourseRef) => void; onPrograms: () => void; onCourses?: () => void; peek?: boolean }) {
  if (all && !only && onCourses) return <ListItem label="Courses" description={`${hits.reduce((n, h) => n + ("count" in h ? h.count : 0), 0).toLocaleString("en-CA")} in ${hits.length} subjects`} startContent={<Disc icon={GraduationCap} hue="blue" />} onClick={onCourses} />;
  const last = peek ? (all && !only ? 0 : Math.min(2, hits.length - 1)) : -1, open = (i: number) => (i === last ? "open" : undefined);
  const asked = (only ?? []).map((k) => LISTS[k].ask);
  return (
    <>
      {only?.map((k) => (all || k === "noFinal") && <Without key={k} list={k} together={only.length > 1} />)}
      {all && !only && <><ClassesNow />
        <ListItem label="Programs and degrees" description="What each degree takes, year by year" startContent={<Disc icon={ScrollText} hue="blue" />} onClick={onPrograms} />
        <PassOffer onOpen={() => onSearch("courses with a study session today")} />{(Object.keys(LISTS) as Only[]).map((k) => <Without key={k} list={k} onOpen={() => onSearch(`courses ${LISTS[k].ask}`)} />)}</>}
      {pass && <PassHits pass={pass} onCourse={onCourse} />}
      {hits.map((h, i) => "count" in h ? (
        <ListItem key={h.subject} data-peek={open(i)} label={`${h.subject} courses`} description={`${h.name} · ${h.count} ${only ? `with ${asked.join(" and ")}` : "in the calendar"}`}
          startContent={<Disc icon={GraduationCap} hue="blue" />} onClick={() => onSearch(`${h.subject} courses ${asked.join(" ")}`.trim())} />
      ) : (
        <ListItem key={h.subject + h.number} data-peek={open(i)} label={`${h.subject} ${h.number}`} description={h.said ? `${h.title} · “${h.said}” is in its description` : h.title}
          startContent={<Disc icon={BookOpen} hue="blue" />} onClick={() => onCourse(h)} />
      ))}
      {subjects && <ListItem label={`All ${subjects} subjects for “${q.trim()}”`} startContent={<Disc icon={GraduationCap} hue="blue" />} onClick={() => onSearch(`${q.trim()} courses`)} />}
      {more && <ListItem label={`All ${more} courses about “${q.trim()}”`} startContent={<Disc icon={GraduationCap} hue="blue" />} onClick={() => onSearch(`courses about ${q.trim()}`)} />}
    </>
  );
}
