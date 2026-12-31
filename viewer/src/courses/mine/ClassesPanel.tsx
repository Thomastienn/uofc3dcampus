// My classes: the next one, the rest of its day with the walks between them, and every class saved, each with its building. Saved on the
// device alone (mine.ts), so it has no Share. A building comes from the user's own schedule or their pick; until then it is our guess, with no directions.
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { List, ListItem } from "@astryxdesign/core/List";
import { Selector } from "@astryxdesign/core/Selector";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { CalendarHeart, CalendarPlus, Clock, Footprints, MapPin, Navigation, Trash2 } from "lucide-react";
import { Fragment, useEffect, useState } from "react";
import { Sources } from "../../campus/facts/Sources";
import { readOn } from "../../campus/facts/sources";
import { minutes } from "../../route/prefs";
import { ActionRow } from "../../ui/card/ActionRow";
import { Fold } from "../../ui/card/Fold";
import { Guess } from "../../ui/card/Guess";
import { Status } from "../../ui/card/Status";
import { Header, size } from "../../ui/Header";
import { actions, ui, type Building } from "../../ui/store";
import { MAIN, when, type CourseRef } from "../courses";
import { dayName } from "../pulse/pulse";
import { guessOf, odds, whereSource, type Where } from "../where";
import { AddClasses } from "./AddClasses";
import { classesIcs, nameOf, REMIND } from "./ics";
import { between, join, mine, whenSay, without, type Row, type Slot } from "./mine";
import { useMine } from "./useMine";

const building = (id?: string) => ui.get().buildings.find((b) => b.id === id);

/** Where a class is: the building saved, else our guess, else what the schedule says of one off the main campus. */
function At({ r: { m, s }, where }: { r: Row; where: Where | null }) {
  if (m.at) return <Text color="secondary">{`${m.at} · ${building(m.at)?.name ?? "building"}`}</Text>;
  if (s.location !== MAIN) return <Text color="secondary">{s.location}</Text>;
  const best = guessOf(where, s)?.at[0];
  return best ? <Guess><Text color="secondary">{`${best.in.join(" or ")}, ${odds(best)} likely`}</Text></Guess> : <Text color="secondary">Building not known</Text>;
}

/** The building of a class, picked by hand. */
const Pick = ({ r: { m, s } }: { r: Row }) => (
  <Selector size={size} width="100%" label={`Building of ${nameOf({ m, s })}`} isLabelHidden hasSearch placeholder="Pick its building" value={m.at}
    options={ui.get().buildings.map((b) => ({ value: b.id, label: `${b.id} · ${b.name}` }))} onChange={(at) => mine.set(join(mine.get(), [{ ...m, at }]))} />
);

/** The walk to the next class's building, beside the time there is for it. */
function Walk({ from, to, wait }: { from: string; to: string; wait: number }) {
  const [took, setTook] = useState<number | null>(null);
  useEffect(() => {
    let live = true;
    const a = building(from), b = building(to);
    if (a && b) void actions.walkBetween(a, b).then((w) => live && setTook(w && minutes(w.meters, ui.get().pace, w.seconds)), () => {});
    return () => void (live = false);
  }, [from, to]);
  if (took === null) return null;
  const late = took > wait;
  return <ListItem label={<Text color={late ? undefined : "secondary"} weight={late ? "semibold" : undefined} hasTabularNumbers>
    {late ? (wait <= 0 ? `No time to walk to ${to}, about ${took} min away` : `Tight: about ${took} min to walk to ${to}, ${wait} min between classes`) : `About ${took} min to ${to}`}</Text>} startContent={<Footprints size={18} role="img" aria-label="Walk" />} />;
}

const Day = ({ list, where, onCourse }: { list: Slot[]; where: Where | null; onCourse: (c: CourseRef) => void }) => (
  <List density="compact" edge="flush">
    {list.map((x, i) => {
      const y = list[i + 1], wait = between(x, y);
      return (
        <Fragment key={x.m.nbr + x.start}>
          <ListItem align="first-line" label={<Text weight="semibold" hasTabularNumbers>{`${x.start}–${x.end} ${nameOf(x)}`}</Text>} description={<At r={x} where={where} />}
            onClick={() => onCourse({ subject: x.m.subject, number: x.m.number, title: x.s.title as string, term: x.m.term })} />
          {wait !== null && <Walk from={x.m.at!} to={y.m.at!} wait={wait} />}
        </Fragment>
      );
    })}
  </List>
);

function save(ics: string) {
  const a = document.createElement("a"), url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  a.href = url, a.download = "my-classes.ics", a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** onDirections: none while a route is on. */
export function ClassesPanel({ onClose, onCourse, onDirections }: { onClose: () => void; onCourse: (c: CourseRef) => void; onDirections?: (to: Building) => void }) {
  const { list, file, rows, gone, today, min, day } = useMine(), [adding, setAdding] = useState(false), [note, setNote] = useState("");
  const next = day?.list[day.next], to = building(next?.m.at), where = file?.where ?? null, term = file?.terms.find((t) => t.id === rows[0]?.m.term);
  const add = <AddClasses today={today} onAdded={(say) => (setNote(say), setAdding(false))} />;
  const calendar = () => (setNote(`Open my-classes.ics to add them to your calendar, with a reminder ${REMIND} minutes before each class. Google Calendar may use its own reminder time instead.`), save(classesIcs(rows, file!.dates, (code) => ({ name: `${building(code)?.name ?? code}, University of Calgary`, url: `${location.origin}/?${new URLSearchParams({ place: code })}` }), today)));
  const head = <Header title="My classes" sub="Saved on this device only" onClose={onClose} />;
  if (!list.length) return <VStack gap={4} data-peek="open">{head}<Text>Your next class, its building and the way there.</Text>{add}</VStack>;
  return (
    <VStack gap={5}>
      <VStack gap={4} data-peek="open">
        {head}
        {note && <Text>{note}</Text>}
        {next ? <Status tone="neutral" icon={Clock} say={nameOf(next)} when={whenSay(next, day!.date, today, min)} sub={<At r={next} where={where} />} />
          : <Text>{file ? "No more classes this term." : file === null ? "Could not load the schedule. Check your connection." : "Loading…"}</Text>}
        {next && !next.m.at && next.s.location === MAIN && <Pick r={next} />}
        {rows.length > 0 && <ActionRow actions={[
          to && onDirections && { label: "Directions", icon: Navigation, hint: `Directions to ${to.name}`, onClick: () => onDirections({ ...to, floors: [] }) },
          to && { label: "Show on map", icon: MapPin, onClick: () => actions.selectBuilding(to.id) },
          { label: "Reminders", icon: CalendarPlus, hint: `A calendar file of your classes, with a reminder ${REMIND} minutes before each`, onClick: calendar },
        ]} />}
      </VStack>
      {day && <VStack gap={1}><Heading level={3}>{day.date === today ? "Today" : dayName(day.date)}</Heading><Day list={day.list} where={where} onCourse={onCourse} /></VStack>}
      <Fold defaultIsOpen={false} icon={CalendarHeart} title="All classes" hint={gone.length ? `${list.length}, ${gone.length} not in the schedule` : list.length}><VStack gap={3} paddingBlock={2}>
        {[...rows, ...gone.map((m) => ({ m, s: null }))].map(({ m, s }) => {
          const name = s ? nameOf({ m, s }) : `${m.subject} ${m.number}`;
          return (
            <VStack key={m.term + m.nbr} gap={1}>
              <HStack gap={2} vAlign="center">
                <StackItem size="fill"><VStack gap={0}><Text weight="semibold">{name}</Text>
                  <Text color="secondary" hasTabularNumbers>{s ? [...new Set(s.meetings.map(when))].join(", ") : "Not in the university's schedule now"}</Text></VStack></StackItem>
                <IconButton size={size} variant="ghost" label={`Remove ${name}`} icon={<Trash2 size={18} />} onClick={() => mine.set(without(mine.get(), m))} />
              </HStack>
              {s && s.location !== MAIN && <At r={{ m, s }} where={where} />}
              {s?.location === MAIN && <Pick r={{ m, s }} />}
            </VStack>
          );
        })}
        {adding ? add : <HStack gap={2}><Button size={size} label="Add classes" onClick={() => setAdding(true)} /><Button size={size} variant="ghost" label="Remove all" onClick={() => mine.set([])} /></HStack>}
      </VStack></Fold>
      {term && <Sources list={[
        { what: "Days and times", kind: "fact", source: "University of Calgary Class Schedule (public class search)", url: "https://csprd.my.ucalgary.ca/psp/csprd/EMPLOYEE/SA/c/COMMUNITY_ACCESS.CLASS_SEARCH.GBL?public=yes", date: readOn(term.fetched), note: "A time can change after we read it. Your buildings are from what you pasted or picked." },
        ...(where && rows.some((r) => !r.m.at) ? [whereSource(where, "Buildings with a percentage", "Guessed from where the course, its subject or its school met in past terms. The percentage is how often guesses like it were right.")] : []),
      ]} />}
    </VStack>
  );
}
