// Above every subject on the Courses card (CoursesPanel.tsx): how many classes are on now, the programs, and the lists of a term's
// courses that do without something, as short buttons. What a list goes by stands over its courses (CourseHits.tsx).
import { Button } from "@astryxdesign/core/Button";
import { Grid } from "@astryxdesign/core/Grid";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Clock, DoorOpen, FileCheck, ScrollText, type LucideIcon } from "lucide-react";
import { useEffect, useState, type CSSProperties } from "react";
import { loadAcademic } from "../../campus/facts/facts";
import { academicDay, offSay, type AcademicDates } from "../../campus/facts/hours/academic";
import { campusClock, campusIso } from "../../campus/facts/hours/hours";
import { sceneDate } from "../../life/clock";
import { size } from "../../ui/Header";
import { classesOn, day, loadCourses, openTerms, type CourseIndex, type Term } from "../courses";
import { PassOffer } from "../pass/PassHits";
import { DayChart } from "../pulse/DayChart";
import { clock, HALVES, OPENS } from "../pulse/pulse";
import { listTerms, type Only } from "./find";

/** The lists of what a term's courses do not have (find.ts Only): the words a search asks for one by, and what is said of it. */
export const LISTS: Record<Only, { ask: string; icon: LucideIcon; name: string; courses: string; note: (ix: CourseIndex, term: Term) => string }> = {
  free: { ask: "no prerequisites", icon: DoorOpen, name: "No prerequisites", courses: "courses",
    note: (_, term) => `The calendar lists no prerequisites, and seats were open on ${day(term.fetched)}. Some may be kept for a program's students.` },
  noFinal: { ask: "no final exam", icon: FileCheck, name: "No final exam", courses: "Science courses",
    note: ({ noFinal }, { id }) => `No final exam by their outlines: we read those of ${noFinal![id]!.of} courses on ${day(noFinal![id]!.read)}. Only Science courses with a posted outline are covered: others may have no final too.` },
};

/** The buttons are 44 px tall under a finger. */
const touch = size === "lg" ? { minHeight: "2.75rem" } : undefined;
const classes = (k: number) => `${k} ${k === 1 ? "class" : "classes"}`;
/** The classes scheduled on main campus through the day, from the half hour it is now or, outside the chart, the fullest one. */
function Day({ load, half, read }: { load: number[]; half: number; read: string }) {
  const bars = load.slice(OPENS, OPENS + HALVES), top = Math.max(...bars), now = bars[half - OPENS] === undefined ? -1 : half - OPENS;
  const [i, pick] = useState(now < 0 ? bars.indexOf(top) : now), at = i === now ? "now" : `at ${clock(i + OPENS)}`;
  return (
    <VStack gap={2} style={{ "--level": "var(--color-background-blue)" } as CSSProperties}>
      <DayChart bars={bars.map((n, k) => ({ share: n / top, level: k === i ? "picked" : "" }))} i={i} now={now} value={`${bars[i]} ${at}`} text={`${classes(bars[i])} ${at}`} onPick={(slot) => pick(slot - OPENS)} />
      <Text type="supporting">{`Classes on main campus, not people. Read ${read}.`}</Text>
    </VStack>
  );
}
const ROW = { gridColumn: "1 / -1" };
/** The classes on now: a number, which opens the day's under it. On a day without classes, why. */
function OnNow({ ix, dates }: { ix: CourseIndex; dates: AcademicDates | null }) {
  const [open, setOpen] = useState(false), at = sceneDate(location.search), date = campusIso(at).slice(0, 10), load = classesOn(ix.load, dates, date), half = Math.floor(campusClock(at).min / 30);
  if (!load) return <Text type="supporting" color="secondary" style={ROW}>{offSay(academicDay(dates, date)) || "No classes today"}</Text>;
  return <>
    <Button size={size} width="100%" style={touch} label={`On now, ${classes(load[half])}`} icon={<Clock size={18} />} aria-expanded={open} onClick={() => setOpen(!open)}><>On now <Text hasTabularNumbers>{load[half]}</Text></></Button>
    {open && <div style={ROW}><Day load={load} half={half} read={day(openTerms(ix.terms, date)[0].fetched)} /></div>}
  </>;
}

/** onSearch: puts a new search in the field. onPrograms: opens every program. */
export function CourseShortcuts({ onSearch, onPrograms }: { onSearch: (q: string) => void; onPrograms: () => void }) {
  const [data, setData] = useState<[CourseIndex | null, AcademicDates | null]>();
  useEffect(() => void Promise.all([loadCourses(), loadAcademic()]).then(setData), []);
  const ix = data?.[0];
  if (!data) return null;
  return (
    <li style={{ paddingBlockEnd: "var(--spacing-2)" }}>
      <Grid gap={2} style={{ gridTemplateColumns: "repeat(auto-fit, minmax(10.5rem, 1fr))", gridAutoFlow: "dense" }}>{/* one column where "No prerequisites" would be cut off */}
        {!!ix?.terms.length && <OnNow ix={ix} dates={data[1]} />}
        <Button size={size} width="100%" style={touch} label="Programs" icon={<ScrollText size={18} />} onClick={onPrograms} />
        {/* none while no term's outlines are posted */}
        {(Object.keys(LISTS) as Only[]).filter((k) => ix && listTerms(ix, [k]).length).map((k) => {
          const { icon: Icon, name, ask } = LISTS[k];
          return <Button key={k} size={size} width="100%" style={touch} label={name} icon={<Icon size={18} />} onClick={() => onSearch(`courses ${ask}`)} />;
        })}
        <PassOffer onOpen={() => onSearch("courses with a study session today")} />
      </Grid>
    </li>
  );
}
