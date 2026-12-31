// On a building's card, one of its folded sections: the classes probably or maybe in it, with the odds (where.ts), today's on now or still to come. With none left today it says so, and the next day's with any are inside.
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { GraduationCap } from "lucide-react";
import { useEffect, useState } from "react";
import { loadAcademic } from "../campus/facts/facts";
import type { AcademicDates } from "../campus/facts/hours/academic";
import { campusIso } from "../campus/facts/hours/hours";
import type { FactSource } from "../campus/facts/sources";
import { Fold } from "../ui/card/Fold";
import { Guess } from "../ui/card/Guess";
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
  const now = maybe.filter((x) => x.on).length, on = top.filter((x) => x.on).length;
  // the sum of the odds is how many of these guesses come true
  const about = Math.round(list.reduce((n, x) => n + x.pct, 0) / 100);
  // the odds are the place's, so the dashes are on them and not on the time, which is a fact
  const row = (x: Here) => (
    <ListItem key={`${x.s.classNbr} ${x.start}`} label={`${x.s.subject} ${x.s.number} ${(KIND[x.s.component] ?? x.s.component).toLowerCase()}`}
      description={[x.on && "On now", x.or && `here or in ${named(x.or)}`].filter(Boolean).join(" · ") || undefined}
      endContent={<HStack gap={2} vAlign="center"><Text hasTabularNumbers>{`${x.start}–${x.end}`}</Text><Guess><Text color="secondary" hasTabularNumbers>{odds(x)}</Text></Guess></HStack>}
      onClick={() => onCourse({ subject: x.s.subject, number: x.s.number, title: ix.subjects[x.s.subject]?.find(([n]) => n === x.s.number)?.[1] ?? "" })} />
  );
  return (
    // closed at first: the card's own facts (hours, what's inside) come before a guess, and the hint says how much is in here
    <Fold value="classes" icon={GraduationCap} title={today ? "Classes today" : "Classes here"}
      hint={!today ? "None now" : <Guess>{about ? `About ${about}` : "Maybe"}</Guess>}>
      <VStack gap={1} paddingBlock={2}>
        {!today && <Text>{`Next in the schedule: ${day(date)}`}</Text>}
        {on > 0 && <Text>{`${on} on now`}</Text>}
        <Text type="supporting">The times are from the schedule, <Guess what="Only the building is a guess" why={`The schedule does not say where classes meet. % is how often guesses like it were right in past terms.${list.some((x) => x.or) ? ` ${UNTRIED}` : ""}`}>the building is guessed</Guess>.</Text>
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
    </Fold>
  );
}
