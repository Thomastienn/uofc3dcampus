// On a building's card: the classes probably in it (where.ts), today's on now or still to come, else the next day's with any.
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import { useEffect, useState } from "react";
import { loadAcademic } from "../campus/facts/facts";
import type { AcademicDates } from "../campus/facts/hours/academic";
import { campusIso } from "../campus/facts/hours/hours";
import type { FactSource } from "../campus/facts/sources";
import { ui } from "../ui/store";
import { day, loadCourses, mins, type CourseIndex, type CourseRef } from "./courses";
import { loadEnrolment, type Enrolled } from "./pulse";
import { classesIn, KIND, loadWhere, whereSource, type Here, type Where } from "./where";

/** Rows before the fold: a lab building has dozens a day. */
const FIRST = 4;

interface Classes { today: boolean; date: string; list: Here[]; ix: CourseIndex; source: FactSource }
/** The classes probably in building `id`; null while they load, and for a building no course is guessed to meet in. */
export function useClasses(id: string, at: Date): Classes | null {
  const [data, setData] = useState<{ where: Where; ix: CourseIndex; dates: AcademicDates | null; sections: Enrolled[] } | null>(null);
  const [today, time] = campusIso(at).split("T");
  useEffect(() => {
    let live = true;
    void Promise.all([loadWhere(), loadCourses(), loadAcademic()]).then(async ([where, ix, dates]) => {
      // the class list is large, so only a building with a guess fetches it
      if (!where || !ix || !Object.values(where.courses).some((c) => Object.values(c).some((g) => g.in.includes(id)))) return;
      const files = await Promise.all(ix.terms.filter((t) => t.enrolment && t.to >= today).map((t) => loadEnrolment(t.id)));
      if (live) setData({ where, ix, dates, sections: files.flatMap((f) => f?.sections ?? []) });
    });
    return () => void (live = false);
  }, [id, today]);
  const here = data && classesIn(id, data.where, data.sections, data.dates, today, mins(time));
  return here && { ...here, today: here.date === today, ix: data.ix,
    source: whereSource(data.where, "Which classes are here", "Guessed from where each course, or for business lectures the whole school, met in past terms. The university does not publish where classes meet.") };
}

export function ClassesHere({ classes: { today, date, list, ix }, onCourse }: { classes: Classes; onCourse: (c: CourseRef) => void }) {
  const named = (id: string) => ui.get().buildings.find((b) => b.id === id)?.name ?? id;
  // said once when it goes for every class: Scurfield Hall and Mathison Hall share the business lectures
  const or = list.every((x) => x.or === list[0].or) ? list[0].or : undefined;
  const row = (x: Here) => (
    <ListItem key={`${x.s.classNbr} ${x.start}`} label={`${x.s.subject} ${x.s.number} ${(KIND[x.s.component] ?? x.s.component).toLowerCase()}`}
      description={[x.on && "On now", !or && x.or && `Here or in ${named(x.or)}`].filter(Boolean).join(" · ") || undefined}
      endContent={<Text color="secondary" hasTabularNumbers>{`${x.start}–${x.end}`}</Text>}
      onClick={() => onCourse({ subject: x.s.subject, number: x.s.number, title: ix.subjects[x.s.subject]?.find(([n]) => n === x.s.number)?.[1] ?? "" })} />
  );
  return (
    <VStack gap={1}>
      <List density="compact" edge="flush" header={
        <HStack gap={2} vAlign="center" wrap="wrap">
          <Text weight="semibold">{`Classes probably here${or ? ` or in ${named(or)}` : ""} ${today ? "today" : `on ${day(date)}`}`}</Text>
          <Token size="sm" label="Guess" />
        </HStack>}>
        {list.slice(0, FIRST).map(row)}
      </List>
      {list.length > FIRST && (
        <Collapsible defaultIsOpen={false} trigger={<Text color="secondary">{`${list.length - FIRST} more`}</Text>}>
          <List density="compact" edge="flush">{list.slice(FIRST).map(row)}</List>
        </Collapsible>
      )}
      <Text type="supporting">Not the full list: we leave out classes that move between buildings, as most lectures do.</Text>
    </VStack>
  );
}
