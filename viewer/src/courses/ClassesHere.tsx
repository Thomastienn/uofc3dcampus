// On a building's card, one of its folded sections: the classes probably or maybe in it, with the odds (where.ts), today's on now or still to come, else the next day's with any.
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
import { loadEnrolment, type Enrolled } from "./pulse/pulse";
import { classesIn, KIND, LIKELY, loadWhere, odds, UNTRIED, whereSource, type Here, type Where } from "./where";

/** Rows before the fold: a lab building has dozens a day. */
const FIRST = 4;

interface Classes { today: boolean; date: string; list: Here[]; ix: CourseIndex; source: FactSource }
/** The classes that may be in building `id`; null while they load, and for a building no course is guessed to meet in. */
export function useClasses(id: string, at: Date): Classes | null {
  const [data, setData] = useState<{ where: Where; ix: CourseIndex; dates: AcademicDates | null; sections: Enrolled[] } | null>(null);
  const [today, time] = campusIso(at).split("T");
  useEffect(() => {
    let live = true;
    void Promise.all([loadWhere(), loadCourses(), loadAcademic()]).then(async ([where, ix, dates]) => {
      // the class list is large, so only a building with a guess fetches it
      if (!where || !ix || !Object.values(where.courses).some((c) => Object.values(c).some((g) => g.at.some((p) => p.in.includes(id))))) return;
      const files = await Promise.all(ix.terms.filter((t) => t.enrolment && t.to >= today).map((t) => loadEnrolment(t.id)));
      if (live) setData({ where, ix, dates, sections: files.flatMap((f) => f?.sections ?? []) });
    });
    return () => void (live = false);
  }, [id, today]);
  const here = data && classesIn(id, data.where, data.sections, data.dates, today, mins(time));
  return here && { ...here, today: here.date === today, ix: data.ix,
    source: whereSource(data.where, "Which classes are here", "Guessed from where each course, or else its subject or school, met in past terms. The university does not publish where classes meet.") };
}

export function ClassesHere({ classes: { today, date, list, ix }, onCourse }: { classes: Classes; onCourse: (c: CourseRef) => void }) {
  const [open, setOpen] = useState(false);
  const named = (id: string) => ui.get().buildings.find((b) => b.id === id)?.name ?? id;
  const likely = list.filter((x) => x.pct >= LIKELY), maybe = list.filter((x) => x.pct < LIKELY), top = likely.length ? likely : maybe;
  const now = maybe.filter((x) => x.on).length, on = list.filter((x) => x.on).length;
  const count = (n: number) => `${n} ${n === 1 ? "class" : "classes"}`;
  // the odds sit beside the time, so a row is one line unless it has more to say
  const row = (x: Here) => (
    <ListItem key={`${x.s.classNbr} ${x.start}`} label={`${x.s.subject} ${x.s.number} ${(KIND[x.s.component] ?? x.s.component).toLowerCase()}`}
      description={[x.on && "On now", x.or && `here or in ${named(x.or)}`].filter(Boolean).join(" · ") || undefined}
      endContent={<Text color="secondary" hasTabularNumbers>{`${odds(x)} · ${x.start}–${x.end}`}</Text>}
      onClick={() => onCourse({ subject: x.s.subject, number: x.s.number, title: ix.subjects[x.s.subject]?.find(([n]) => n === x.s.number)?.[1] ?? "" })} />
  );
  return (
    // closed at first: the card's own facts (hours, address) come before a guess, and the summary says how much is in here
    <Collapsible value="classes" trigger={
      <VStack gap={0}>
        <HStack gap={2} vAlign="center" wrap="wrap">
          <Text weight="semibold">{`Classes ${likely.length ? "probably" : "maybe"} here ${today ? "today" : `on ${day(date)}`}`}</Text>
          <Token size="sm" label="Guess" />
        </HStack>
        <Text type="supporting" hasTabularNumbers>
          {[likely.length ? `${count(likely.length)}${maybe.length ? `, ${maybe.length} more under ${LIKELY}% likely` : ""}` : count(maybe.length), on && `${on} on now`].filter(Boolean).join(" · ")}
        </Text>
      </VStack>}>
      <VStack gap={1} paddingBlock={2}>
        <Text type="supporting">{`The percentage is how often guesses like it were right on past terms.${list.some((x) => x.or) ? ` ${UNTRIED}` : ""}`}</Text>
        <List density="compact" edge="flush">{top.slice(0, FIRST).map(row)}</List>
        {top.length > FIRST && (
          <Collapsible defaultIsOpen={false} trigger={<Text color="secondary">{`${top.length - FIRST} more`}</Text>}>
            <List density="compact" edge="flush">{top.slice(FIRST).map(row)}</List>
          </Collapsible>
        )}
        {likely.length > 0 && maybe.length > 0 && (
          // a lecture building has a hundred of these a day, so they are drawn only once asked for
          <Collapsible isOpen={open} onOpenChange={setOpen} trigger={<Text color="secondary">{`${maybe.length} maybe here${now ? `, ${now} on now` : ""} (under ${LIKELY}% likely)`}</Text>}>
            {open && <List density="compact" edge="flush">{maybe.map(row)}</List>}
          </Collapsible>
        )}
      </VStack>
    </Collapsible>
  );
}
