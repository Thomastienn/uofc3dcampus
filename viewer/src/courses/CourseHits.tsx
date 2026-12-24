// Courses as rows of the search list (courses.ts findCourses): a subject row opens its courses, a course row its card.
// Above every subject: how many classes the schedule has on main campus now (courses.ts classesNow). Classes, not people.
import { ListItem } from "@astryxdesign/core/List";
import { BookOpen, DoorOpen, Gauge,GraduationCap, ScrollText } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Text } from "@astryxdesign/core/Text";
import { loadAcademic } from "../campus/facts/facts";
import { academicDay, offSay, type AcademicDates } from "../campus/facts/hours/academic";
import { campusClock, campusIso } from "../campus/facts/hours/hours";
import { sceneDate } from "../life/clock";
import { Disc } from "../ui/card/Disc";
import { PassHits, PassOffer, usePassToday, type PassToday } from "./pass/PassHits";
import { classesNow, day, findCourses, loadCourses, openTerms, type CourseIndex, type CourseRef } from "./courses";

const NONE: ReturnType<typeof findCourses> = { hits: [], first: false };
/** The courses for q; none until the index is in. pass: q asks for those with a study session today. */
export function useCourses(q: string): ReturnType<typeof findCourses> & { pass?: PassToday } {
  const [ix, setIx] = useState<CourseIndex | null>(null);
  useEffect(() => void loadCourses().then(setIx), []);
  const found = useMemo(() => (ix ? findCourses(ix, q) : NONE), [ix, q]), pass = usePassToday(ix, q);
  return pass ? { ...NONE, first: true, pass } : found;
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

/** onSearch: puts a new search in the field. */
export function CourseHits({ hits, all, free, pass, onSearch, onCourse }: { hits: ReturnType<typeof findCourses>["hits"]; all?: boolean; free?: boolean; pass?: PassToday; onSearch: (q: string) => void; onCourse: (c: CourseRef) => void }) {
  return (
    <>
      {all && (free ? <Free /> : <><ClassesNow />
        <ListItem label="Degree plans, year by year" description="What to take to finish a degree" startContent={<Disc icon={ScrollText} hue="blue" />} onClick={() => onSearch("degree ")} />
        <PassOffer onOpen={() => onSearch("courses with a study session today")} /><Free onFree={() => onSearch("courses no prerequisites")} /></>)}
      {pass && <PassHits pass={pass} onCourse={onCourse} />}
      {hits.map((h) => "count" in h ? (
        <ListItem key={h.subject} label={`${h.subject} courses`} description={`${h.name} · ${h.count} ${free ? "with no prerequisites" : "in the calendar"}`}
          startContent={<Disc icon={GraduationCap} hue="blue" />} onClick={() => onSearch(`${h.subject} courses${free ? " no prerequisites" : ""}`)} />
      ) : (
        <ListItem key={h.number} label={`${h.subject} ${h.number}`} description={h.title}
          startContent={<Disc icon={BookOpen} hue="blue" />} onClick={() => onCourse(h)} />
      ))}
    </>
  );
}
