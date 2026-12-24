// A course's published class times, to fill an entry of My day with: its days, start and end. Never its room, which the
// university does not publish (PRODUCT.md).
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Fragment, useEffect, useState } from "react";
import { campusIso } from "../campus/facts/hours/hours";
import { readOn } from "../campus/facts/sources";
import { aside, DAY_NO, findCourses, loadCourses, loadSubject, openTerms, when, type Section, type Term } from "../courses/courses";
import { sceneDate } from "../life/clock";

export interface ClassTime { label: string; days: number[]; start: string; end: string }

/** A section's meetings with set times, each once. */
const meets = (s: Section) => [...new Map(s.meetings.filter((m) => m.days && m.start && m.end).map((m) => [when(m), m])).entries()];

/** Shown once q is a whole course code of a course with classes in a term not over. */
export function ClassTimes({ q, onPick }: { q: string; onPick: (t: ClassTime) => void }) {
  const [found, setFound] = useState<{ course: string; terms: { term: Term; sections: Section[] }[] } | null>(null);
  useEffect(() => {
    let live = true;
    setFound(null);
    if (/^[a-z]+\s*\d{3}/i.test(q.trim())) void (async () => {
      const ix = await loadCourses(), code = q.toUpperCase().replace(/\s/g, "");
      const c = ix && findCourses(ix, q).hits.find((h) => "number" in h && h.subject + h.number === code);
      if (!c || !("number" in c) || !live) return;
      const { sections } = await loadSubject(c.subject), today = campusIso(sceneDate(location.search)).slice(0, 10);
      const terms = openTerms(ix.terms, today).map((term) => ({ term, sections: (sections[c.number]?.[term.id] ?? []).filter((s) => meets(s).length) }));
      if (live) setFound({ course: `${c.subject} ${c.number}`, terms: terms.filter((t) => t.sections.length) });
    })().catch(() => {}); // no network: the times are typed by hand
    return () => void (live = false);
  }, [q]);
  if (!found) return null;
  if (!found.terms.length) return <Text type="supporting" color="secondary">{`No class times are published for ${found.course} now. Set them below.`}</Text>;
  return (
    <VStack gap={1}>
      <Text type="supporting" color="secondary">{`Tap your section to fill in its days and times, or set them below. From the university’s class search, ${readOn(found.terms[0].term.fetched)}.`}</Text>
      <VStack isScrollable className="ui-results">
        {found.terms.map(({ term, sections }) => (
          <List key={term.id} density="compact" edge="flush" header={<Text weight="semibold">{term.name}</Text>}>
            {sections.map((s) => <Fragment key={s.section}>{meets(s).map(([say, m]) => (
              <ListItem key={say} label={<Text hasTabularNumbers>{say}</Text>} description={[`${s.component} ${s.section}`, aside(s)].filter(Boolean).join(" · ")}
                onClick={() => onPick({ label: `${found.course} ${s.component}`, days: m.days!.match(/../g)!.map((d) => DAY_NO[d]), start: m.start!, end: m.end! })} />
            ))}</Fragment>)}
          </List>
        ))}
      </VStack>
    </VStack>
  );
}
