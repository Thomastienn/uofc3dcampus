// Courses as rows of the search list (find/find.ts findCourses): a subject row opens its courses, a course row its card.
// The Courses card (CoursesPanel.tsx) has the same rows.
// Above every subject: how many classes the schedule has on main campus now (courses.ts classesNow). Classes, not people.
import { ListItem } from "@astryxdesign/core/List";
import { BookOpen, DoorOpen, Gauge,GraduationCap, ScrollText } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Text } from "@astryxdesign/core/Text";
import { loadAcademic } from "../campus/facts/facts";
import { academicDay, offSay, type AcademicDates } from "../campus/facts/hours/academic";
import { campusClock, campusIso } from "../campus/facts/hours/hours";
import { sceneDate } from "../life/clock";
import type { Wording } from "../map/places/query/load";
import { Disc } from "../ui/card/Disc";
import { courseMeanings } from "./find/about";
import { findCourses } from "./find/find";
import { PassHits, PassOffer, usePassToday, type PassToday } from "./pass/PassHits";
import { classesNow, day, loadCourses, loadTopics, openTerms, type CourseIndex, type CourseRef, type Topics } from "./courses";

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

/** Above every subject, the way to the courses with no prerequisites listed; above those (no onFree), what the list is. */
function Free({ onFree }: { onFree?: () => void }) {
  const [ix, setIx] = useState<CourseIndex | null>(null);
  useEffect(() => void loadCourses().then(setIx), []);
  const term = ix?.terms.find((t) => t.name === ix.free?.term);
  if (!ix?.free || !term) return null;
  const n = Object.values(ix.free.subjects).flat().length;
  return onFree ? (
    <ListItem label="No prerequisites, seats open" description={`${n} courses in ${term.name}`} startContent={<Disc icon={DoorOpen} hue="blue" />} onClick={onFree} />
  ) : (
    <ListItem align="first-line" startContent={<Disc icon={DoorOpen} hue="blue" />} label={`${n} courses in ${term.name}`}
      description={<Text type="supporting" color="secondary" hasTabularNumbers>
        {`The calendar lists no prerequisites, and seats were open on ${day(term.fetched)}. Some may be kept for students of a program.`}
      </Text>} />
  );
}

/** q: the search they are for. onSearch: puts a new one in the field. onPrograms: opens every program. onCourses: opens the Courses card, a row in place of every subject. peek: a phone's sheet opens down to the first rows. */
export function CourseHits({ q, hits, more, subjects, all, free, pass, onSearch, onCourse, onPrograms, onCourses, peek }: { q: string; hits: ReturnType<typeof findCourses>["hits"]; more?: number; subjects?: number; all?: boolean; free?: boolean; pass?: PassToday; onSearch: (q: string) => void; onCourse: (c: CourseRef) => void; onPrograms: () => void; onCourses?: () => void; peek?: boolean }) {
  if (all && !free && onCourses) return <ListItem label="Courses" description={`${hits.reduce((n, h) => n + ("count" in h ? h.count : 0), 0).toLocaleString("en-CA")} in ${hits.length} subjects`} startContent={<Disc icon={GraduationCap} hue="blue" />} onClick={onCourses} />;
  const last = peek ? (all && !free ? 0 : Math.min(2, hits.length - 1)) : -1, open = (i: number) => (i === last ? "open" : undefined);
  return (
    <>
      {all && (free ? <Free /> : <><ClassesNow />
        <ListItem label="Programs and degrees" description="What each degree takes, year by year" startContent={<Disc icon={ScrollText} hue="blue" />} onClick={onPrograms} />
        <PassOffer onOpen={() => onSearch("courses with a study session today")} /><Free onFree={() => onSearch("courses no prerequisites")} /></>)}
      {pass && <PassHits pass={pass} onCourse={onCourse} />}
      {hits.map((h, i) => "count" in h ? (
        <ListItem key={h.subject} data-peek={open(i)} label={`${h.subject} courses`} description={`${h.name} · ${h.count} ${free ? "with no prerequisites" : "in the calendar"}`}
          startContent={<Disc icon={GraduationCap} hue="blue" />} onClick={() => onSearch(`${h.subject} courses${free ? " no prerequisites" : ""}`)} />
      ) : (
        <ListItem key={h.subject + h.number} data-peek={open(i)} label={`${h.subject} ${h.number}`} description={h.said ? `${h.title} · “${h.said}” is in its description` : h.title}
          startContent={<Disc icon={BookOpen} hue="blue" />} onClick={() => onCourse(h)} />
      ))}
      {subjects && <ListItem label={`All ${subjects} subjects for “${q.trim()}”`} startContent={<Disc icon={GraduationCap} hue="blue" />} onClick={() => onSearch(`${q.trim()} courses`)} />}
      {more && <ListItem label={`All ${more} courses about “${q.trim()}”`} startContent={<Disc icon={GraduationCap} hue="blue" />} onClick={() => onSearch(`courses about ${q.trim()}`)} />}
    </>
  );
}
