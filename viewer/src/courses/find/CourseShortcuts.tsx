// Above every subject on the Courses card (CoursesPanel.tsx): how many classes are on now, the programs, and the lists of next term's
// courses that do without something, as short buttons. What a list goes by stands over its courses (CourseHits.tsx).
import { Button } from "@astryxdesign/core/Button";
import { Grid } from "@astryxdesign/core/Grid";
import { Popover } from "@astryxdesign/core/Popover";
import { Text } from "@astryxdesign/core/Text";
import { Clock, DoorOpen, FileCheck, ScrollText, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { loadAcademic } from "../../campus/facts/facts";
import { academicDay, offSay, type AcademicDates } from "../../campus/facts/hours/academic";
import { campusClock, campusIso } from "../../campus/facts/hours/hours";
import { sceneDate } from "../../life/clock";
import { size } from "../../ui/Header";
import { classesNow, day, loadCourses, openTerms, type CourseIndex, type Term } from "../courses";
import { PassOffer } from "../pass/PassHits";
import type { Only } from "./find";

/** The lists of what next term's courses do not have (find.ts Only): the words a search asks for one by, and what is said of it. */
export const LISTS: Record<Only, { ask: string; icon: LucideIcon; name: string; courses: string; note: (ix: CourseIndex, term: Term) => string }> = {
  free: { ask: "no prerequisites", icon: DoorOpen, name: "No prerequisites", courses: "courses",
    note: (_, term) => `The calendar lists no prerequisites, and seats were open on ${day(term.fetched)}. Some may be kept for a program's students.` },
  noFinal: { ask: "no final exam", icon: FileCheck, name: "No final exam", courses: "Science courses",
    note: ({ noFinal }) => `No final exam by their outlines: we read those of ${noFinal!.of} courses on ${day(noFinal!.read)}. Only Science courses with a posted outline are covered: others may have no final too.` },
};

/** The buttons are 44 px tall under a finger. */
const touch = size === "lg" ? { minHeight: "2.75rem" } : undefined;
/** The classes scheduled on main campus now: a number, and behind it what it counts. Classes, not people. */
function OnNow({ ix, dates }: { ix: CourseIndex; dates: AcademicDates | null }) {
  const at = sceneDate(location.search), date = campusIso(at).slice(0, 10);
  const c = classesNow(ix.load, dates, date, campusClock(at).min), why = offSay(academicDay(dates, date)), n = (k: number) => `${k.toLocaleString("en-CA")} ${k === 1 ? "class" : "classes"}`;
  return (
    <Popover label="Classes on now" width="17rem" content={<Text hasTabularNumbers>
      {`${c ? `${c.now ? n(c.now) : "No classes"} scheduled now on main campus. Most today: ${n(c.peak)} at ${c.at}. ` : `No classes scheduled today on main campus. ${why ? `${why}. ` : ""}`}Classes, not people. Schedule as of ${day(openTerms(ix.terms, date)[0].fetched)}.`}
    </Text>}>
      <Button size={size} width="100%" style={touch} label={`On now, ${n(c?.now ?? 0)}`} icon={<Clock size={18} />}><>On now <Text hasTabularNumbers>{c?.now ?? 0}</Text></></Button>
    </Popover>
  );
}

/** onSearch: puts a new search in the field. onPrograms: opens every program. */
export function CourseShortcuts({ onSearch, onPrograms }: { onSearch: (q: string) => void; onPrograms: () => void }) {
  const [data, setData] = useState<[CourseIndex | null, AcademicDates | null]>();
  useEffect(() => void Promise.all([loadCourses(), loadAcademic()]).then(setData), []);
  const ix = data?.[0];
  if (!data) return null;
  return (
    <li style={{ paddingBlockEnd: "var(--spacing-2)" }}>
      <Grid gap={2} style={{ gridTemplateColumns: "repeat(auto-fit, minmax(10.5rem, 1fr))" }}>{/* one column where "No prerequisites" would be cut off */}
        {!!ix?.terms.length && <OnNow ix={ix} dates={data[1]} />}
        <Button size={size} width="100%" style={touch} label="Programs" icon={<ScrollText size={18} />} onClick={onPrograms} />
        {/* none in a term whose outlines are not posted yet */}
        {(Object.keys(LISTS) as Only[]).filter((k) => Object.keys(ix?.[k]?.subjects ?? {}).length).map((k) => {
          const { icon: Icon, name, ask } = LISTS[k];
          return <Button key={k} size={size} width="100%" style={touch} label={name} icon={<Icon size={18} />} onClick={() => onSearch(`courses ${ask}`)} />;
        })}
        <PassOffer onOpen={() => onSearch("courses with a study session today")} />
      </Grid>
    </li>
  );
}
