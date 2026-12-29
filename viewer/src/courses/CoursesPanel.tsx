// Every course by subject (find/find.ts findCourses), opened by the Courses topic or from search. The field takes what search does: a subject,
// a code or a word of a title. A tap on a course opens its card over this, and closing that returns to the same place.
import { List } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { useDeferredValue, useEffect, useLayoutEffect, useRef, useState } from "react";
import { scroller } from "../ui/card/scroller";
import { Header, size } from "../ui/Header";
import { CourseHits, useCourses } from "./CourseHits";
import { loadCourses, type CourseIndex, type CourseRef } from "./courses";

/** What App holds of the list, so it is the same after a course's card. back: the list a row here was tapped in. */
export interface CoursesAt { q: string; top?: number; back?: CoursesAt }

export function CoursesPanel({ at, onAt, onCourse, onPrograms, onClose }: { at: CoursesAt; onAt: (a: CoursesAt) => void; onCourse: (c: CourseRef) => void; onPrograms: () => void; onClose: () => void }) {
  const [ix, setIx] = useState<CourseIndex | null>(), body = useRef<HTMLDivElement>(null), q = useDeferredValue(at.q);
  useEffect(() => void loadCourses().then(setIx), []);
  const found = useCourses(/\bcourses?\b/i.test(q) ? q : `${q} courses`, true, null);
  useLayoutEffect(() => { if (found.loaded) scroller(body.current)?.scrollTo(0, at.top ?? 0); }, [found.loaded, q]);
  const here = () => ({ ...at, top: scroller(body.current)?.scrollTop }), all = ix ? Object.values(ix.subjects) : [];
  return (
    <VStack gap={4} ref={body}>
      <VStack gap={3} data-peek={found.pass ? "open" : true}>
        <Header title="Courses" sub={ix ? `${all.flat().length.toLocaleString("en-CA")} in ${all.length} subjects` : ix === null ? "Could not load the courses. Check your connection." : "Loading…"} back={at.back && (() => onAt(at.back!))} onClose={onClose} />
        <TextInput size={size} width="100%" label="Search the courses" isLabelHidden type="search" startIcon="search" hasClear placeholder="Subject, code or title" value={at.q} onChange={(v) => onAt({ q: v })} />
      </VStack>
      <List density="balanced" edge="flush">
        <CourseHits {...found} q={q} onSearch={(to) => onAt({ q: to, back: here() })} onCourse={(c) => (onAt(here()), onCourse(c))} onPrograms={onPrograms} peek />
      </List>
      {found.loaded && !found.hits.length && !found.pass && <Text color="secondary" data-peek="open">{`No course matches “${q.trim()}”.`}</Text>}
    </VStack>
  );
}
