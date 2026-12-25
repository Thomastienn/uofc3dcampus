// How busy campus is through the day (pulse.ts), opened from the How busy? chip under the search field: a bar per half
// hour, the biggest classes on at the picked one, and what the numbers leave out. The search field finds any course, so
// the panel lists no more than those. Tried and dropped, as too much at a glance: a chart of classes starting and ending,
// a list of stretches, day and term pickers, and every class on at a time.
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Gauge, Info } from "lucide-react";
import { useEffect, useState, type CSSProperties } from "react";
import { loadAcademic } from "../../campus/facts/facts";
import { academicDay, offSay, type AcademicDates } from "../../campus/facts/hours/academic";
import { campusClock, campusIso } from "../../campus/facts/hours/hours";
import { sceneDate } from "../../life/clock";
import { Fold } from "../../ui/card/Fold";
import { Guess } from "../../ui/card/Guess";
import { Header } from "../../ui/Header";
import { day, loadCourses, type CourseIndex, type CourseRef, type Section } from "../courses";
import { clock, daySlots, dayToShow, level, LEVELS, loadEnrolment, outlook, termPeak, type Enrolment } from "./pulse";
import "./pulse.css";

const n = (x: number) => x.toLocaleString("en-CA");
const dayName = (d: string) => new Date(d + "T00:00").toLocaleDateString("en-CA", { weekday: "short", month: "short", day: "numeric" });

/** picked: the half hour chosen, counted from midnight; held by App, so it is still there when a course card closes. */
export function PulsePanel({ picked, onPick, onClose, onCourse }: { picked: number | null; onPick: (slot: number) => void; onClose: () => void; onCourse: (c: CourseRef) => void }) {
  const [shown, setShown] = useState<{ file: Enrolment; dates: AcademicDates | null; date: string; top: number } | "none" | "failed" | null>(null);
  const [ix, setIx] = useState<CourseIndex | null>(null);
  const at = sceneDate(location.search), today = campusIso(at).slice(0, 10);
  useEffect(() => {
    let live = true;
    void Promise.all([loadCourses(), loadAcademic()]).then(async ([ix, dates]) => {
      const terms = ix?.terms.filter((t) => t.enrolment && t.to >= today) ?? [];
      const all = (await Promise.all(terms.map((t) => loadEnrolment(t.id)))).filter((f) => f !== null);
      if (!live) return;
      // the term is the one whose classes are on today or come next
      const days = all.flatMap((file) => { const date = dayToShow(file.sections, dates, today, true); return date ? [{ file, date }] : []; });
      const next = days.sort((a, b) => a.date.localeCompare(b.date))[0];
      setIx(ix);
      setShown(!ix || all.length < terms.length ? "failed" : next ? { ...next, dates, top: termPeak(next.file.sections, dates) } : "none");
    });
    return () => void (live = false);
  }, [today]);
  if (!shown || typeof shown === "string")
    return <Header title="How busy is campus?" sub={!shown ? "Loading…" : shown === "failed" ? "Could not load the class numbers. Check your connection." : "No classes coming up in the schedule"} onClose={onClose} />;

  const { file, dates, date, top } = shown, isToday = date === today, why = isToday ? "" : offSay(academicDay(dates, today));
  const slots = daySlots(file.sections, dates, date), peak = Math.max(0, ...slots.map((s) => s.students));
  const now = isToday ? slots.find((x) => x.slot === Math.floor(campusClock(at).min / 30)) : undefined;
  const s = slots.find((x) => x.slot === picked) ?? now ?? slots.find((x) => x.students === peak)!;
  const i = slots.indexOf(s), is = level(s.students, top);
  const unknown = new Set(slots.flatMap((x) => x.on).filter((x) => x.enrolled == null)).size;
  const title = (x: Section) => ix?.subjects[x.subject]?.find(([num]) => num === x.number)?.[1] ?? "";
  return (
    <VStack gap={5}>
      <Header title={s === now ? outlook(slots, now, top) : picked == null ? `Busiest at ${clock(s.slot)}` : `${is} at ${clock(s.slot)}`}
        sub={`${why && `${why}. `}${isToday ? "Today" : "Next weekday classes"}: ${dayName(date)}`} onClose={onClose} />
      <VStack gap={3} data-peek="open">
        <div className="pulse-chart" style={{ "--slots": slots.length, "--at": i } as CSSProperties}>
          <output className="pulse-value" data-side={i < 5 ? "start" : i > slots.length - 6 ? "end" : undefined}>{`${n(s.students)} students`}</output>
          <div className="pulse-bars" aria-hidden>
            {slots.map((x) => <i key={x.slot} data-level={level(x.students, top)} data-picked={x === s || undefined} data-now={x === now || undefined} style={{ "--share": x.students / (top || 1) } as CSSProperties} />)}
          </div>
          {/* one slider over the bars: a tap, a drag and the arrow keys all pick a time */}
          <input type="range" min={0} max={slots.length - 1} value={i} aria-label="Time of day" aria-valuetext={`${clock(s.slot)}, ${n(s.students)} students, ${is}`}
            onChange={(e) => onPick(slots[+e.target.value].slot)} />
          <div className="pulse-hours" aria-hidden>{slots.map((x) => <span key={x.slot} data-now={x === now || undefined}>{x === now ? "Now" : x.slot % 8 || (now && Math.abs(x.slot - now.slot) < 4) ? "" : clock(x.slot)}</span>)}</div>
        </div>
        <HStack>
          <Guess icon={Gauge} what="Quiet, steady and busy are our estimate" why="The student numbers are from the class search. Where quiet ends and busy starts is ours.">
            <span className="pulse-keys">{LEVELS.map((x) => <span key={x}><i className="pulse-key" data-level={x} /><Text type="supporting">{x}</Text></span>)}</span>
          </Guess>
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
      <Fold defaultIsOpen={false} icon={Info} hue="cyan" title="About these numbers" hint="Students enrolled, not people seen">
        <VStack gap={2} paddingBlock={2}>
          <Text type="supporting">{`Students enrolled, not people seen. Read ${day(campusIso(new Date(file.to)).slice(0, 10))}.`}</Text>
          <Text type="supporting">Quiet, steady and busy are our estimate.</Text>
          <Text type="supporting">{`Left out: online classes, classes with no set time${file.gone.length ? `, ${file.gone.length} no longer in the class search` : ""}${unknown ? `, ${unknown} with no number given` : ""}${file.subjects < file.subjectsOf ? `, ${file.subjectsOf - file.subjects} subjects not read yet` : ""}.`}</Text>
          <Text type="supporting">{dates && academicDay(dates, date).kind !== "unknown" ? `Holidays and term breaks are the Registrar’s, read ${day(dates.fetched)}.` : "Holidays and term breaks are not known for this day, so it shows as a normal one."}</Text>
        </VStack>
      </Fold>
    </VStack>
  );
}
