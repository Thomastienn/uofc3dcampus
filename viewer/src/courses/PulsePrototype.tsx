// PROTOTYPE, throwaway (issue #6): how busy campus is through the day, opened from the How busy? chip under the search field.
// Reads prototypes/class-pulse/enrolment-<term>.json (fetch.py): real enrolment of main campus sections.
// Fact: a section's enrolment on the day read. Signal: those added up per half hour. Guess: quiet / busy, always marked estimated.
// Tried and dropped: a chart of classes starting and ending, a list of stretches, day and term pickers, and every class on
// at a time (the search field finds any course); too much at a glance.
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import { useEffect, useState, type CSSProperties } from "react";
import { campusClock, campusIso } from "../campus/facts/hours";
import { Header } from "../ui/Header";
import { day, loadCourses, termStart, type CourseIndex, type CourseRef, type Section } from "./courses";
import "./pulse-prototype.css";

interface Enrolled extends Section { classNbr: string; enrolled: number | null; capacity: number | null }
/** from, to: when the first and the last subject were read. subjects, subjectsOf: how many are in, of how many the term has.
 *  gone: classes our course list has but the class search no longer shows. A combined class has no capacity: its seats are shared. */
interface File { term: string; from: string; to: string; subjects: number; subjectsOf: number; gone: string[]; sections: Enrolled[] }
const files = import.meta.glob<{ default: File }>("../../../prototypes/class-pulse/enrolment-*.json");

const CODES = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const mins = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3);
const clock = (slot: number) => `${Math.floor(slot / 2)}:${slot % 2 ? "30" : "00"}`;
const n = (x: number) => x.toLocaleString("en-CA");
const plusDay = (d: string) => new Date(Date.parse(d + "T00:00Z") + 864e5).toISOString().slice(0, 10);
const dayName = (d: string) => new Date(d + "T00:00").toLocaleDateString("en-CA", { weekday: "short", month: "short", day: "numeric" });

/** The sections that meet on `date`, each with its times that day. */
const meeting = (sections: Enrolled[], date: string) => {
  const code = CODES[new Date(date + "T00:00Z").getUTCDay()];
  return sections.flatMap((s) => {
    const times = s.meetings.filter((m) => m.days?.match(/../g)!.includes(code) && m.start && m.end && m.from! <= date && date <= m.to!);
    return times.length ? [{ s, times }] : [];
  });
};

/** Today when it has classes, else the next day that does, from the term's first regular day on; null when none is left. */
function dayToShow(sections: Enrolled[], today: string) {
  if (meeting(sections, today).length) return today;
  const start = termStart(sections), end = sections.flatMap((s) => s.meetings.map((m) => m.to ?? "")).sort().at(-1) ?? "";
  for (let d = today > start ? today : start; d <= end; d = plusDay(d)) if (meeting(sections, d).length) return d;
  return null;
}

/** Each half hour from 8:00 to 22:00: the classes on, once per section, and the students enrolled in them. */
function daySlots(sections: Enrolled[], date: string) {
  const met = meeting(sections, date);
  return Array.from({ length: 28 }, (_, i) => {
    const slot = i + 16, t = slot * 30;
    const on = met.filter((x) => x.times.some((m) => mins(m.start!) < t + 30 && mins(m.end!) > t)).map((x) => x.s);
    return { slot, on: on.sort((x, y) => (y.enrolled ?? 0) - (x.enrolled ?? 0)), students: on.reduce((sum, s) => sum + (s.enrolled ?? 0), 0) };
  });
}

/** The most students enrolled in classes on at once, over every day of the term: what a day is compared with. */
function termPeak(sections: Enrolled[]) {
  const dates = sections.flatMap((s) => s.meetings.flatMap((m) => (m.from && m.to ? [m.from, m.to] : []))).sort();
  let peak = 0;
  for (let d = dates[0], end = dates.at(-1)!; d <= end; d = plusDay(d)) peak = Math.max(peak, ...daySlots(sections, d).map((x) => x.students));
  return peak;
}

/** shortcut: thirds of the term's peak are made-up cut-offs; replace them once someone has checked real crowds on campus. */
const LEVELS = ["Quiet", "Steady", "Busy"];
const level = (x: number, top: number) => (x === 0 ? "No classes" : LEVELS[x < top / 3 ? 0 : x < (top * 2) / 3 ? 1 : 2]);

/** picked: the half hour chosen, counted from midnight; held by App, so it is still there when a course card closes. */
export function PulsePrototype({ picked, onPick, onClose, onCourse }: { picked: number | null; onPick: (slot: number) => void; onClose: () => void; onCourse: (c: CourseRef) => void }) {
  const [shown, setShown] = useState<{ file: File; date: string; top: number } | "none" | null>(null);
  const [ix, setIx] = useState<CourseIndex | null>(null);
  useEffect(() => void loadCourses().then(setIx), []);
  const today = campusIso(new Date()).slice(0, 10);
  useEffect(() => {
    let live = true;
    // the term is the one whose classes are on today or come next
    void Promise.all(Object.values(files).map((f) => f())).then((all) => {
      const days = all.flatMap(({ default: file }) => { const date = dayToShow(file.sections, today); return date ? [{ file, date }] : []; });
      const next = days.sort((a, b) => a.date.localeCompare(b.date))[0];
      if (live) setShown(next ? { ...next, top: termPeak(next.file.sections) } : "none");
    });
    return () => void (live = false);
  }, [today]);
  if (!shown || shown === "none") return <Header title="How busy is campus?" sub={shown ? "No classes coming up in the schedule" : "Loading…"} onClose={onClose} />;

  const { file, date, top } = shown, isToday = date === today;
  const slots = daySlots(file.sections, date), peak = Math.max(0, ...slots.map((s) => s.students));
  const now = isToday ? slots.find((x) => x.slot === Math.floor(campusClock().min / 30)) : undefined;
  const s = slots.find((x) => x.slot === picked) ?? now ?? slots.find((x) => x.students === peak)!;
  const i = slots.indexOf(s), is = level(s.students, top);
  const unknown = new Set(slots.flatMap((x) => x.on).filter((x) => x.enrolled == null)).size;
  const title = (x: Section) => ix?.subjects[x.subject]?.find(([num]) => num === x.number)?.[1] ?? "";
  return (
    <VStack gap={5}>
      <Header title={s === now ? `${is} now` : picked == null ? `Busiest at ${clock(s.slot)}` : `${is} at ${clock(s.slot)}`}
        sub={`${isToday ? "Today" : "Next classes"}: ${dayName(date)}`} onClose={onClose} />
      <VStack gap={3}>
        <div className="pulse-chart" style={{ "--slots": slots.length, "--at": i } as CSSProperties}>
          <output className="pulse-value" data-side={i < 5 ? "start" : i > slots.length - 6 ? "end" : undefined}>{`${n(s.students)} students`}</output>
          <div className="pulse-bars" aria-hidden>
            {slots.map((x) => <i key={x.slot} data-level={level(x.students, top)} data-picked={x === s || undefined} style={{ "--share": x.students / (top || 1) } as CSSProperties} />)}
          </div>
          {/* one slider over the bars: a tap, a drag and the arrow keys all pick a time */}
          <input type="range" min={0} max={slots.length - 1} value={i} aria-label="Time of day" aria-valuetext={`${clock(s.slot)}, ${n(s.students)} students, ${is}`}
            onChange={(e) => onPick(slots[+e.target.value].slot)} />
          <div className="pulse-hours" aria-hidden>{slots.map((x) => <span key={x.slot}>{x.slot % 8 ? "" : clock(x.slot)}</span>)}</div>
        </div>
        <HStack gap={3} vAlign="center">
          {LEVELS.map((x) => <HStack key={x} gap={1} vAlign="center"><i className="pulse-key" data-level={x} /><Text type="supporting">{x}</Text></HStack>)}
          <Token size="sm" label="Estimated" />
        </HStack>
      </VStack>
      {s.on.length > 0 && (
        <List edge="flush" header={<Text weight="semibold">{`Biggest classes at ${clock(s.slot)}`}</Text>}>
          {s.on.slice(0, 3).map((x) => (
            <ListItem key={x.classNbr} label={`${x.subject} ${x.number}`} endContent={<Text color="secondary" hasTabularNumbers>{x.enrolled == null ? "Not given" : `${n(x.enrolled)} students`}</Text>}
              onClick={() => onCourse({ subject: x.subject, number: x.number, title: title(x) })} />
          ))}
        </List>
      )}
      <Collapsible defaultIsOpen={false} trigger={<Text color="secondary">About these numbers</Text>}>
        <VStack gap={2} paddingBlock={2}>
          <Text type="supporting">{`Students enrolled, not people seen. Read ${day(campusIso(new Date(file.to)).slice(0, 10))}.`}</Text>
          <Text type="supporting">Quiet, steady and busy are our estimate.</Text>
          <Text type="supporting">{`Left out: online classes, classes with no set time${file.gone.length ? `, ${file.gone.length} no longer in the class search` : ""}${unknown ? `, ${unknown} with no number given` : ""}${file.subjects < file.subjectsOf ? `, ${file.subjectsOf - file.subjects} subjects not read yet` : ""}.`}</Text>
          {/* shortcut: the class search lists no days off; a holiday list would fix that */}
          <Text type="supporting">Holidays and reading week show as normal days.</Text>
        </VStack>
      </Collapsible>
    </VStack>
  );
}
