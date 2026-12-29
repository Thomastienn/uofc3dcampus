// Every course by subject (find/find.ts listCourses), opened by the Courses topic or from search. The field takes what search does: a subject,
// a code or a word of a title. A tap on a course opens its card over this, and closing that returns to the same place.
import { List } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cardQuery } from "../camera/cardLink";
import { scroller } from "../ui/card/scroller";
import { Header, size } from "../ui/Header";
import { CourseHits } from "./CourseHits";
import { loadCourses, type CourseIndex, type CourseRef } from "./courses";
import { listCourses } from "./find/find";
import { usePassToday } from "./pass/PassHits";

/** What App holds of the list, so it is the same after a course's card. back: the list a row here was tapped in. */
export interface CoursesAt { q: string; top?: number; back?: CoursesAt }

export function CoursesPanel({ at, onAt, onCourse, onPrograms, onClose }: { at: CoursesAt; onAt: (a: CoursesAt) => void; onCourse: (c: CourseRef) => void; onPrograms: (from: CoursesAt) => void; onClose: () => void }) {
  const [ix, setIx] = useState<CourseIndex | null>(), body = useRef<HTMLDivElement>(null), q = useDeferredValue(at.q);
  useEffect(() => void loadCourses().then(setIx), []);
  const pass = usePassToday(ix ?? null, q), found = useMemo(() => (ix && !pass ? listCourses(ix, q) : { hits: [] }), [ix, q, pass]);
  useLayoutEffect(() => { if (ix) scroller(body.current)?.scrollTo(0, at.top ?? 0); }, [ix, q]);
  const here = () => ({ ...at, top: scroller(body.current)?.scrollTop }), all = ix ? Object.values(ix.subjects) : [];
  return (
    <VStack gap={4} ref={body}>
      <VStack gap={3} data-peek={pass ? "open" : true}>
        <Header title="Courses" sub={ix ? `${all.flat().length.toLocaleString("en-CA")} in ${all.length} subjects` : ix === null ? "Could not load the courses. Check your connection." : "Loading…"} share={cardQuery({ card: "list", id: "courses", q: at.q.trim() })} back={at.back && (() => onAt(at.back!))} onClose={onClose} />
        <TextInput size={size} width="100%" label="Search the courses" isLabelHidden type="search" startIcon="search" hasClear placeholder="Subject, title or CPSC 219" value={at.q} onChange={(v) => onAt({ q: v })} />
      </VStack>
      <List density="balanced" edge="flush">
        <CourseHits {...found} pass={pass} q={q} onSearch={(to) => onAt({ q: to, back: here() })} onCourse={(c) => (onAt(here()), onCourse(c))} onPrograms={() => onPrograms(here())} peek />
      </List>
      {ix && !found.hits.length && !pass && <Text color="secondary" data-peek="open">{`No course matches “${q.trim()}”.`}</Text>}
    </VStack>
  );
}
