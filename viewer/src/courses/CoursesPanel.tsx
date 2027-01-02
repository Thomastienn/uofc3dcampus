// Every course, opened by the Courses topic or from search: the faculties as a grid of icons, each opening its subjects (courses.ts subjectPages), as for the
// programs. The field takes what search does: a subject, a code or a word of a title (find/find.ts listCourses). A tap on a course opens its card over this, and
// closing that returns to the same place.
import { Button } from "@astryxdesign/core/Button";
import { List } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cardQuery } from "../camera/cardLink";
import { scroller } from "../ui/card/scroller";
import { Header, size } from "../ui/Header";
import { CourseHits } from "./CourseHits";
import { loadCourses, subjectPages, type CourseIndex, type CourseRef } from "./courses";
import { FACULTIES, OTHER } from "./degrees/faculties";
import { FacultyTiles } from "./degrees/FacultyTiles";
import { listCourses } from "./find/find";
import { usePassToday } from "./pass/PassHits";

/** What App holds of the list, so it is the same after a course's card. faculty: whose subjects are open, by its code, or "all" for every subject. back: the list a row or a faculty here was tapped in. */
export interface CoursesAt { q: string; faculty?: string; top?: number; back?: CoursesAt }

export function CoursesPanel({ at, onAt, onCourse, onPrograms, onClose }: { at: CoursesAt; onAt: (a: CoursesAt) => void; onCourse: (c: CourseRef) => void; onPrograms: (from: CoursesAt) => void; onClose: () => void }) {
  const [ix, setIx] = useState<CourseIndex | null>(), body = useRef<HTMLDivElement>(null), q = useDeferredValue(at.q);
  useEffect(() => void loadCourses().then(setIx), []);
  const pages = useMemo(() => (ix ? subjectPages(ix, FACULTIES.map((f) => f.code)) : new Map<string, string[]>()), [ix]);
  const open = q.trim() ? undefined : at.faculty === "all" && ix ? Object.keys(ix.subjects) : pages.get(at.faculty ?? ""), isFirst = !q.trim() && !open && pages.size > 0;
  const pass = usePassToday(ix ?? null, q), found = useMemo(() => (ix && !pass ? listCourses(ix, q) : { hits: [] }), [ix, q, pass]);
  // the tiles stand for the subjects on the first page, under the same shortcuts; a faculty's page is its subjects alone
  const listed = isFirst ? { ...found, hits: [] } : open ? { hits: found.hits.filter((h) => open.includes(h.subject)) } : found;
  useLayoutEffect(() => { if (ix) scroller(body.current)?.scrollTo(0, at.top ?? 0); }, [ix, q, at.faculty]);
  const here = () => ({ ...at, top: scroller(body.current)?.scrollTop }), hits = q.trim() ? found.hits : [];
  // what the list below holds. A course beside its subject's row is one of those the row counts
  const subjects = hits.length ? [...new Set(hits.map((h) => h.subject))] : ix ? open ?? Object.keys(ix.subjects) : [];
  const n = hits.length ? hits.reduce((n, h) => n + ("count" in h ? h.count : hits.some((x) => "count" in x && x.subject === h.subject) ? 0 : 1), 0) : subjects.flatMap((s) => ix!.subjects[s]).length;
  const title = open ? [...FACULTIES, OTHER].find((f) => f.code === at.faculty)?.label ?? "All subjects" : "Courses";
  return (
    <VStack gap={4} ref={body}>
      <VStack gap={3} data-peek={pass ? "open" : true}>
        <Header title={title} sub={ix ? `${n.toLocaleString("en-CA")}${open ? " courses" : ""} in ${subjects.length === 1 ? ix.names[subjects[0]] : `${subjects.length} subjects`}` : ix === null ? "Could not load the courses. Check your connection." : "Loading…"}
          share={cardQuery({ card: "list", id: "courses", q: at.q.trim(), kind: open && at.faculty })} back={open || at.back ? () => onAt(at.back ?? { q: "" }) : undefined} onClose={onClose} />
        {!open && <TextInput size={size} width="100%" label="Search the courses" isLabelHidden type="search" startIcon="search" hasClear placeholder="Subject, title or CPSC 219" value={at.q} onChange={(v) => onAt({ q: v })} />}
      </VStack>
      <List density="balanced" edge="flush">
        <CourseHits {...listed} pass={pass} q={q} onSearch={(to) => onAt({ q: to, back: here() })} onTerm={(to) => onAt({ ...at, q: to, top: 0 })} onCourse={(c) => (onAt(here()), onCourse(c))} onPrograms={() => onPrograms(here())} peek />
      </List>
      {isFirst && (
        <>
          <FacultyTiles codes={[...pages.keys()]} peek={3} onPick={(faculty) => onAt({ q: "", faculty, back: here() })} />
          <Button size={size} label="All subjects, A to Z" onClick={() => onAt({ q: "", faculty: "all", back: here() })} />
        </>
      )}
      {ix && !isFirst && !listed.hits.length && !pass && <Text color="secondary" data-peek="open">{`No course matches “${q.trim()}”.`}</Text>}
    </VStack>
  );
}
