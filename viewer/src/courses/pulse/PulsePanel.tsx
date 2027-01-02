// How busy campus is through the day (pulse.ts), opened from the How busy? chip under the search field: a bar per half
// hour, the biggest classes on at the picked one, and what the numbers leave out. The map shows each building and hall at that
// time meanwhile (live.ts, busyLayer.ts). The search field finds any course, so
// the panel lists no more than those. Tried and dropped, as too much at a glance: a chart of classes starting and ending,
// a list of stretches, day and term pickers, and every class on at a time.
import { CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Gauge, Info, Presentation } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { cardQuery } from "../../camera/cardLink";
import { loadAcademic } from "../../campus/facts/facts";
import { academicDay, offSay, type AcademicDates } from "../../campus/facts/hours/academic";
import { campusClock, campusIso } from "../../campus/facts/hours/hours";
import { sceneDate } from "../../life/clock";
import { Fold } from "../../ui/card/Fold";
import { Guess } from "../../ui/card/Guess";
import { Header, size } from "../../ui/Header";
import { day, loadCourses, type CourseIndex, type CourseRef, type Section } from "../courses";
import { guessWhy, lastBusy, loadBusy, otherTerm, shows, type Busy } from "./busy";
import { COLORS, DayChart, OtherDay, useMinute } from "./DayChart";
import { busy, timeText, type Time } from "./live";
import { clock, dayName, daySlots, dayToShow, level, LEVELS, loadEnrolment, OPENS, outlook, termPeak, termsNear, type Enrolment } from "./pulse";

const n = (x: number) => x.toLocaleString("en-CA");

export function PulsePanel({ onClose, onCourse }: { onClose: () => void; onCourse: (c: CourseRef) => void }) {
  const [shown, setShown] = useState<{ file: Enrolment; dates: AcademicDates | null; next: Time; top: number } | "none" | "failed" | null>(null);
  const [ix, setIx] = useState<CourseIndex | null>(null), [guess, setGuess] = useState<Busy | null>(null);
  const [other, setOther] = useState<{ id: string; file: Enrolment | null; top: number } | null>(null); // the term of a picked day, when it is not `shown`'s
  const time = useSyncExternalStore(busy.subscribe, busy.get).picked, picked = time?.slot;
  useMinute();
  const at = sceneDate(location.search), today = campusIso(at).slice(0, 10), date = time?.date ?? today;
  useEffect(() => {
    let live = true;
    void Promise.all([loadCourses(), loadAcademic(), loadBusy(today)]).then(async ([ix, dates, guess]) => {
      const terms = termsNear(ix?.terms ?? [], today);
      const all = (await Promise.all(terms.map((t) => loadEnrolment(t.id)))).filter((f) => f !== null);
      if (!live) return;
      // the term is the one with the next weekday of classes, today's included; the later one of two, as a few winter classes meet into May
      const days = all.flatMap((file) => { const date = dayToShow(file.sections, dates, today, true); return date ? [{ file, date }] : []; });
      const next = days.sort((a, b) => a.date.localeCompare(b.date) || b.file.term.localeCompare(a.file.term))[0];
      const { picked } = busy.get();
      if (picked && !shows(picked.date, today, guess && ix ? lastBusy(ix.terms) : undefined, next?.date)) busy.pick(null);
      const slot = next && daySlots(next.file.sections, dates, next.date).reduce((a, b) => (b.students > a.students ? b : a)).slot;
      setIx(ix);
      setGuess(guess);
      setShown(!ix || all.length < terms.length ? "failed" : next ? { file: next.file, dates, next: { date: next.date, slot }, top: termPeak(next.file.sections, dates) } : "none");
    });
    return () => void (live = false);
  }, [today]);
  const near = typeof shown === "string" ? null : shown, id = near && ix ? otherTerm(ix.terms, date, near.file.term) : undefined;
  useEffect(() => {
    if (!id) return;
    let live = true;
    void loadEnrolment(id).then((file) => live && setOther({ id, file, top: file ? termPeak(file.sections, near!.dates) : 0 }));
    return () => void (live = false);
  }, [id]);
  const there = !id ? near : other?.id === id ? other : null, file = there?.file;
  const days = near && <OtherDay last={guess && ix ? lastBusy(ix.terms) : undefined} dates={near.dates} next={near.next} today={today} />;
  if (!near || !there || !file)
    return <VStack gap={3}>
      <Header title="How busy is campus?" sub={shown === "none" ? "No classes coming up in the schedule" : shown === "failed" || there ? "Could not load the class numbers. Check your connection." : "Loading…"} share={cardQuery({ card: "list", id: "busy" })} onClose={onClose} />
      {/* the way back from a day whose term did not load */ days && <HStack gap={2} vAlign="center" wrap="wrap">{days}</HStack>}
    </VStack>;

  const { dates, next } = near, { top } = there, isToday = date === today, why = offSay(academicDay(dates, date));
  const slots = daySlots(file.sections, dates, date), peak = Math.max(0, ...slots.map((s) => s.students));
  const half = Math.floor(campusClock(at).min / 30), now = isToday ? slots.find((x) => x.slot === half) : undefined;
  const s = slots.find((x) => x.slot === picked) ?? now ?? slots.find((x) => x.students === peak)!;
  const i = slots.indexOf(s), is = level(s.students, top);
  const unknown = new Set(slots.flatMap((x) => x.on).filter((x) => x.enrolled == null)).size;
  const title = (x: Section) => ix?.subjects[x.subject]?.find(([num]) => num === x.number)?.[1] ?? "";
  return (
    <VStack gap={5}>
      <Header title={!peak ? `No classes ${isToday ? "today" : "that day"}` : isToday && (!time || s === now) ? outlook(slots.map((x) => level(x.students, top)), half - OPENS) : level(peak, top) === "Quiet" ? "Quiet all day" : s.students === peak ? `Busiest at ${clock(s.slot)}` : `${is} at ${clock(s.slot)}`}
        sub={`${why.split(", ")[0] || "Whole campus"} · ${dayName(date)}`} share={cardQuery({ card: "list", id: "busy", kind: timeText(time) })} onClose={onClose} />
      <VStack gap={3} data-peek="open">
        <DayChart bars={slots.map((x) => ({ share: x.students / (top || 1), level: level(x.students, top) }))} i={i} now={now ? slots.indexOf(now) : -1}
          value={`${n(s.students)} students${isToday && !now && !time && peak ? ` at ${clock(s.slot)}` : ""}`} text={`${n(s.students)} students, ${is}`} onPick={(slot) => busy.pick({ date, slot })} />
        <HStack gap={2} vAlign="center" wrap="wrap">
          <Guess icon={Gauge} what="Quiet, steady and busy are our estimate" why="The student numbers are from the class search. Where quiet ends and busy starts is ours. On the map, each building and hall is guessed against its own busiest time.">
            <span className="pulse-keys" style={COLORS}>{LEVELS.map((x) => <span key={x}><i className="pulse-key" data-level={x} /><Text type="supporting">{x}</Text></span>)}</span>
          </Guess>
          {days}
        </HStack>
      </VStack>
      <CollapsibleGroup hasDividers density={size === "lg" ? "spacious" : "balanced"}>
        {s.on.length > 0 && (
          <Fold value="classes" icon={Presentation} title={`Biggest classes at ${clock(s.slot)}`} hint={`${s.on[0].subject} ${s.on[0].number}`}>
            <List edge="flush">
              {s.on.slice(0, 3).map((x) => (
                <ListItem key={x.classNbr} label={`${x.subject} ${x.number}`} endContent={<Text color="secondary" hasTabularNumbers>{x.enrolled == null ? "Not given" : `${n(x.enrolled)} students`}</Text>}
                  onClick={() => onCourse({ subject: x.subject, number: x.number, title: title(x) })} />
              ))}
            </List>
          </Fold>
        )}
        <Fold value="about" icon={Info} title="About these numbers">
          <VStack gap={2} paddingBlock={2}>
            <Text type="supporting">{`Students enrolled, not people seen. Read ${day(campusIso(new Date(file.to)).slice(0, 10))}.`}</Text>
            {guess && <Text type="supporting">{`The map shows buildings and halls at the same time, each against its own busiest. ${guessWhy(guess)}`}</Text>}
            <Text type="supporting">{`Left out: online classes, classes with no set time${file.gone.length ? `, ${file.gone.length} no longer in the class search` : ""}${unknown ? `, ${unknown} with no number given` : ""}${file.subjects < file.subjectsOf ? `, ${file.subjectsOf - file.subjects} subjects not read yet` : ""}.`}</Text>
            <Text type="supporting">{dates && academicDay(dates, date).kind !== "unknown" ? `${why && `${dayName(date)}: ${why}. `}Holidays and term breaks are the Registrar’s, read ${day(dates.fetched)}.` : "Holidays and term breaks are not known for this day, so it shows as a normal one."}</Text>
          </VStack>
        </Fold>
      </CollapsibleGroup>
    </VStack>
  );
}
