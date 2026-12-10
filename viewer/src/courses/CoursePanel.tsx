// A course's card: what the calendar says and when its sections meet in the terms not over. No Directions: a course
// has no room to walk to (courses.ts).
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { Divider } from "@astryxdesign/core/Divider";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { useEffect, useState } from "react";
import { Header } from "../ui/Header";
import { day, loadCourses, loadSubject, openTerms, times, type CourseRef, type SubjectFile, type Term } from "./courses";

/** The class search's status words, said plainly. */
const STATUS: Record<string, string> = { Open: "Seats open", "Wait List": "Full, wait list", Closed: "Closed" };

export function CoursePanel({ course: { subject, number, title }, onClose }: { course: CourseRef; onClose: () => void }) {
  /** undefined: loading; null: the fetch failed. */
  const [file, setFile] = useState<SubjectFile | null>();
  const [terms, setTerms] = useState<Term[]>([]);
  useEffect(() => {
    setFile(undefined);
    loadSubject(subject).then(setFile, () => setFile(null));
    loadCourses().then((ix) => setTerms(openTerms(ix?.terms ?? [], new Date().toISOString().slice(0, 10))));
  }, [subject]);
  const c = file?.courses[number], { min, max } = c?.units ?? { min: 0, max: 0 };
  return (
    <VStack gap={4}>
      <Header title={`${subject} ${number}`} sub={title} onClose={onClose} />
      {file === undefined ? <Spinner size="sm" />
        : !c ? <Text color="secondary">This course could not be loaded. Check your connection, then open it again.</Text>
        : (
          <>
            <Text color="secondary" hasTabularNumbers>
              {[`${min === max ? min : `${min} to ${max}`} units`, c.gfcHours, c.components.map((k) => k.name).join(", ")].filter(Boolean).join(" · ")}
            </Text>
            <VStack gap={2}>{c.description.split(/\n+/).filter(Boolean).map((p, i) => <Text key={i}>{p}</Text>)}</VStack>
            <Text color="secondary">{[c.career, c.faculty.replace(/^\w+ - /, "")].filter(Boolean).join(" · ")}</Text>
            <Divider />
            {terms.map((t) => {
              const sections = file!.sections[number]?.[t.id] ?? [];
              return sections.length ? (
                <Collapsible key={t.id} defaultIsOpen={false} trigger={<Text weight="semibold">{t.name}<Text color="secondary" hasTabularNumbers>{` · ${sections.length} ${sections.length > 1 ? "sections" : "section"}`}</Text></Text>}>
                  <VStack gap={1} paddingBlock={2}>
                    {sections.map((s, i) => <Text key={i} hasTabularNumbers><Text color="secondary">{`${s.component} ${s.section}: `}</Text>{times(s)}{s.status && <Text color="secondary">{` · ${STATUS[s.status] ?? s.status}`}</Text>}</Text>)}
                    <Text type="supporting">{`Times and seats as of ${day(t.fetched)}. They change through the term.`}</Text>
                  </VStack>
                </Collapsible>
              ) : <Text key={t.id} color="secondary">{`No sections in ${t.name}.`}</Text>;
            })}
            <Text color="secondary">The university does not publish class rooms, so the map cannot show where a section meets.</Text>
          </>
        )}
    </VStack>
  );
}
