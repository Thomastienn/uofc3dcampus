// Courses as rows of the search list (courses.ts findCourses): a subject row opens its courses, a course row its card.
import { ListItem } from "@astryxdesign/core/List";
import { BookOpen, GraduationCap } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { findCourses, loadCourses, type CourseIndex, type CourseRef } from "./courses";

const NONE: ReturnType<typeof findCourses> = { hits: [], first: false };
/** The courses for q; none until the index is in. */
export function useCourses(q: string) {
  const [ix, setIx] = useState<CourseIndex | null>(null);
  useEffect(() => void loadCourses().then(setIx), []);
  return useMemo(() => (ix ? findCourses(ix, q) : NONE), [ix, q]);
}

export function CourseHits({ hits, onSubject, onCourse }: { hits: ReturnType<typeof findCourses>["hits"]; onSubject: (s: string) => void; onCourse: (c: CourseRef) => void }) {
  return (
    <>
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
