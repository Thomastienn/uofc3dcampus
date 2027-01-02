// Courses as rows of the search list (find/find.ts findCourses): a subject row opens its courses, a course row its card.
// The Courses card (CoursesPanel.tsx) has them too, its subjects as one line each under some shortcuts (find/CourseShortcuts.tsx).
import { HStack } from "@astryxdesign/core/HStack";
import { ListItem } from "@astryxdesign/core/List";
import { BookOpen, GraduationCap } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";
import type { Wording } from "../map/places/query/load";
import { Disc } from "../ui/card/Disc";
import { size } from "../ui/Header";
import { courseMeanings } from "./find/about";
import { CourseShortcuts, LISTS } from "./find/CourseShortcuts";
import { findCourses, inTerm, listTerms, termSaid, type Only } from "./find/find";
import { PassHits, usePassToday, type PassToday } from "./pass/PassHits";
import { TermPick } from "./TermPick";
import { loadCourses, loadTopics, type CourseIndex, type CourseRef, type Term, type Topics } from "./courses";

const NONE: ReturnType<typeof findCourses> = { hits: [], first: false };
let meanings: ReturnType<typeof courseMeanings> | undefined;
/** What the courses are about, made once, by the first search that needs it: 6,000 titles take a moment. */
const about = (ix: CourseIndex, { phrases, vectors }: Wording) => (vectors ? (meanings ??= courseMeanings(ix, phrases?.subjects ?? {}, vectors)) : undefined);
/** The courses for q; none until the index is in. alone: no place matches q and it asks for nothing else. pass: q asks for those with a study session today. */
export function useCourses(q: string, alone: boolean, wording: Wording | null): ReturnType<typeof findCourses> & { pass?: PassToday } {
  const [ix, setIx] = useState<CourseIndex | null>(null), [topics, setTopics] = useState<Topics | null>(null);
  useEffect(() => void loadCourses().then(setIx), []);
  const found = useMemo(() => (ix ? findCourses(ix, q, alone, topics, alone && wording ? about(ix, wording) : undefined) : NONE), [ix, q, alone, topics, wording]), pass = usePassToday(ix, q);
  const miss = !!ix && !!wording && alone && !found.hits.length && q.trim().length > 2;
  useEffect(() => { if (miss) void loadTopics().then(setTopics); }, [miss]);
  return pass ? { ...NONE, first: true, pass } : found;
}

/** Above the courses that do without something, the term they are of, picked from those with such a list, and what each list is. term: none when q names one without.
 *  together: with another list or over one subject's courses, so its own count is not theirs. */
function Without({ only, term, together, q, onTerm }: { only: Only[]; term?: Term; together: boolean; q: string; onTerm: (q: string) => void }) {
  const [ix, setIx] = useState<CourseIndex | null>(null);
  useEffect(() => void loadCourses().then(setIx), []);
  const terms = ix ? listTerms(ix, only) : [];
  if (!ix || !terms.length) return null;
  return (
    <>
      {terms.length > 1 && <li style={{ paddingBlockEnd: "var(--spacing-2)" }}><TermPick terms={terms} value={term?.id ?? ""} onChange={(id) => onTerm(inTerm(ix, only, q, id))} /></li>}
      {only.map((k) => {
        const { icon, name, courses, note } = LISTS[k];
        return <ListItem key={k} align="first-line" startContent={<Disc icon={icon} hue="blue" />}
          label={!term ? `No ${courses} listed for ${termSaid(q)}` : together ? `${name}, ${term.name}` : `${Object.values(ix[k]![term.id]!.subjects).flat().length} ${courses} in ${term.name}`}
          description={term && <Text type="supporting" color="secondary" hasTabularNumbers>{note(ix, term)}</Text>} />;
      })}
    </>
  );
}

/** q: the search they are for. onSearch: puts a new one in the field; onTerm: one for another term of the same list, by itself the same. onPrograms: opens every program. onCourses: opens the Courses card, a row in place of every subject. peek: on the Courses card, where a phone's sheet opens down to the first rows and no row needs an icon, as all are courses. */
export function CourseHits({ q, hits, more, subjects, all, only, term, pass, onSearch, onTerm = onSearch, onCourse, onPrograms, onCourses, peek }: { q: string; hits: ReturnType<typeof findCourses>["hits"]; more?: number; subjects?: number; all?: boolean; only?: Only[]; term?: Term; pass?: PassToday; onSearch: (q: string) => void; onTerm?: (q: string) => void; onCourse: (c: CourseRef) => void; onPrograms: () => void; onCourses?: () => void; peek?: boolean }) {
  if (all && !only && onCourses) return <ListItem label="Courses" description={`${hits.reduce((n, h) => n + ("count" in h ? h.count : 0), 0).toLocaleString("en-CA")} in ${hits.length} subjects`} startContent={<Disc icon={GraduationCap} hue="blue" />} onClick={onCourses} />;
  const last = peek ? (all && !only ? 0 : Math.min(2, hits.length - 1)) : -1, open = (i: number) => (i === last ? "open" : undefined);
  const asked = (only ?? []).map((k) => LISTS[k].ask), within = (s: string) => onSearch(`${s} courses ${asked.join(" ")} ${only ? termSaid(q) : ""}`.trim());
  return (
    <>
      {only && <Without only={only} term={term} together={only.length > 1 || !all} q={q} onTerm={onTerm} />}
      {all && !only && <CourseShortcuts onSearch={onSearch} onPrograms={onPrograms} />}
      {pass && <PassHits pass={pass} onCourse={onCourse} />}
      {hits.map((h, i) => "count" in h && peek ? (
        <ListItem key={h.subject} data-peek={open(i)} label={<HStack gap={2} paddingBlock={size === "lg" ? 0.5 : 0}><VStack width="3.5rem"><Text weight="semibold">{h.subject}</Text></VStack><Text>{h.name}<VisuallyHidden>, courses:</VisuallyHidden></Text></HStack>}
          endContent={<Text color="secondary" hasTabularNumbers>{h.count}</Text>} onClick={() => within(h.subject)} />
      ) : "count" in h ? (
        <ListItem key={h.subject} data-peek={open(i)} label={`${h.subject} courses`} description={`${h.name} · ${h.count} ${only ? `with ${asked.join(" and ")}` : "in the calendar"}`}
          startContent={<Disc icon={GraduationCap} hue="blue" />} onClick={() => within(h.subject)} />
      ) : (
        <ListItem key={h.subject + h.number} data-peek={open(i)} label={`${h.subject} ${h.number}`} description={<Text type="supporting" color="secondary">{h.said ? `${h.title} · “${h.said}” is in its description` : h.title}</Text>}
          startContent={peek ? undefined : <Disc icon={BookOpen} hue="blue" />} onClick={() => onCourse(h)} />
      ))}
      {subjects && <ListItem label={`All ${subjects} subjects for “${q.trim()}”`} startContent={<Disc icon={GraduationCap} hue="blue" />} onClick={() => onSearch(`${q.trim()} courses`)} />}
      {more && <ListItem label={`All ${more} courses about “${q.trim()}”`} startContent={<Disc icon={GraduationCap} hue="blue" />} onClick={() => onSearch(`courses about ${q.trim()}`)} />}
    </>
  );
}
