// Courses as rows of the search list (courses.ts findCourses): a subject row opens its courses, a course row its card.
// Above every subject: how many classes the schedule has on main campus now (courses.ts classesNow). Classes, not people.
import { ListItem } from "@astryxdesign/core/List";
import { BookOpen, Gauge, GraduationCap } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Text } from "@astryxdesign/core/Text";
import { loadAcademic } from "../campus/facts/facts";
import { academicDay, offSay, type AcademicDates } from "../campus/facts/hours/academic";
import { campusClock, campusIso } from "../campus/facts/hours/hours";
import { sceneDate } from "../life/clock";
import { classesNow, day, findCourses, loadCourses, openTerms, type CourseIndex, type CourseRef } from "./courses";

const NONE: ReturnType<typeof findCourses> = { hits: [], first: false };
/** The courses for q; none until the index is in. */
export function useCourses(q: string) {
  const [ix, setIx] = useState<CourseIndex | null>(null);
  useEffect(() => void loadCourses().then(setIx), []);
  return useMemo(() => (ix ? findCourses(ix, q) : NONE), [ix, q]);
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
    <ListItem align="first-line" startContent={<Gauge size={18} />}
      label={c ? `${c.now ? n(c.now) : "No classes"} scheduled now on main campus` : "No classes scheduled today on main campus"}
      description={<Text type="supporting" color="secondary" hasTabularNumbers>
        {`${c ? `Most today: ${n(c.peak)} at ${c.at}. ` : why && `${why}. `}Classes, not people. Schedule as of ${day(openTerms(ix.terms, date)[0].fetched)}.`}
      </Text>} />
  );
}

export function CourseHits({ hits, all, onSubject, onCourse }: { hits: ReturnType<typeof findCourses>["hits"]; all?: boolean; onSubject: (s: string) => void; onCourse: (c: CourseRef) => void }) {
  return (
    <>
      {all && <ClassesNow />}
      {hits.map((h) => "count" in h ? (
        <ListItem key={h.subject} label={`${h.subject} courses`} description={`${h.count} in the calendar`}
          startContent={<GraduationCap size={18} />} onClick={() => onSubject(h.subject)} />
      ) : (
        <ListItem key={h.number} label={`${h.subject} ${h.number}`} description={h.title}
          startContent={<BookOpen size={18} />} onClick={() => onCourse(h)} />
      ))}
    </>
  );
}
