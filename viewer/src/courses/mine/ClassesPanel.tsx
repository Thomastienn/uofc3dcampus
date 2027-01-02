// My classes: the next one, or the one picked in the week under it, with its room, the walk to it and what can be done; all of its term wait in a fold, and another term's are a tap away. Saved on the
// device alone (mine.ts), so it has no Share. A room or building comes from the user's own schedule or their pick; until then it is our guess, with no directions.
import { Button } from "@astryxdesign/core/Button";
import { CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Selector } from "@astryxdesign/core/Selector";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { CalendarHeart, CalendarPlus, Clock, GraduationCap, MapPin, Navigation, Trash2, Undo2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Sources } from "../../campus/facts/Sources";
import { readOn } from "../../campus/facts/sources";
import { locate } from "../../events/locate";
import { ActionRow } from "../../ui/card/ActionRow";
import { Fold } from "../../ui/card/Fold";
import { Guess } from "../../ui/card/Guess";
import { Status } from "../../ui/card/Status";
import { Header, size } from "../../ui/Header";
import { actions, ui, type Building, type Spot } from "../../ui/store";
import { instructors, MAIN, skipsWeeks, when, type CourseRef } from "../courses";
import { dayName } from "../pulse/pulse";
import { TermPick } from "../TermPick";
import { guessOf, odds, whereSource, type Where } from "../where";
import { AddClasses } from "./AddClasses";
import { classesIcs, nameOf, REMIND } from "./ics";
import { choices, join, mine, placeSay, shownTerm, weekWith, whenSay, without, type Row, type Slot } from "./mine";
import type { Mine } from "./paste";
import { useMine } from "./useMine";
import { useWalks } from "./useWalks";
import { idOf, Week } from "./Week";

const building = (id?: string) => ui.get().buildings.find((b) => b.id === id);

/** Where a class is: the room or building saved, else our guess, else what the schedule says of one off the main campus. isMain: the line people came for. */
function At({ r: { m, s }, where, isMain }: { r: Row; where: Where | null; isMain?: boolean }) {
  const color = isMain ? undefined : "secondary";
  if (m.at) return <Text color={color}>{`${placeSay(m)} · ${building(m.at)?.name ?? "building"}`}</Text>;
  if (m.room) return <Text color={color}>{m.room}</Text>;
  if (s.location !== MAIN) return <Text color={color}>{s.location}</Text>;
  const best = guessOf(where, s)?.at[0];
  return best ? <Guess><Text color="secondary">{`${best.in.join(" or ")}, ${odds(best)} likely`}</Text></Guess> : <Text color="secondary">Building not known</Text>;
}
/** The same in a block of the week, as short as it goes. */
function inBlock({ m, s }: Slot, where: Where | null) {
  if (m.at || m.room) return { say: placeSay(m), short: placeSay(m) };
  if (s.location !== MAIN) return { say: s.location, short: /^Web/.test(s.location) ? "Online" : s.location };
  const best = guessOf(where, s)?.at[0];
  return best ? { say: `maybe ${best.in.join(" or ")}`, short: <span className="ui-guess">{best.in.join("/")}</span> } : { say: "", short: null };
}

/** The building of a class, picked by hand: only where nothing said its room, so a pick replaces none. */
const Pick = ({ r: { m, s }, where }: { r: Row; where: Where | null }) => (
  <Selector size={size} width="100%" label={`Building of ${nameOf({ m, s })}`} isLabelHidden hasSearch placeholder="Pick its building" value={m.at}
    options={choices(ui.get().buildings, guessOf(where, s)?.at[0]).map(({ description, ...b }) => ({ ...b, description: description && <span className="ui-guess">{description}</span> }))} onChange={(at) => mine.set(join(mine.get(), [{ term: m.term, subject: m.subject, number: m.number, nbr: m.nbr, at }]))} />
);

function save(ics: string) {
  const a = document.createElement("a"), url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  a.href = url, a.download = "my-classes.ics", a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** allFound: search has every room, so where one is can be told. picked: the class tapped in the week (idOf) or the term picked, by its id, "" for the next class; the caller keeps it, for Back. onDirections: none while a route is on. */
export function ClassesPanel({ allFound, picked, onPick, onClose, onCourse, onDirections }: { allFound: boolean; picked: string; onPick: (id: string) => void; onClose: () => void; onCourse: (c: CourseRef) => void; onDirections?: (to: Spot | Building) => void }) {
  const { list, file, today, min, ...every } = useMine(), { terms, term, rows, gone, day } = shownTerm(every, file?.terms ?? [], file?.dates ?? null, today, min, picked), n = rows.length + gone.length, [adding, setAdding] = useState(false), [note, setNote] = useState(""), [removed, setRemoved] = useState<Mine[]>([]), top = useRef<HTMLDivElement>(null);
  const where = file?.where ?? null, days = day ? weekWith(day.date, rows, file!.dates) : [], walks = useWalks(days);
  const next = day && { date: day.date, x: day.list[day.next] }, shown = days.flatMap(({ date, blocks }) => blocks.map(({ x }) => ({ date, x }))).find(({ date, x }) => idOf(date, x) === picked) ?? next;
  const x = shown?.x, id = shown && idOf(shown.date, shown.x), isNext = !!next && id === idOf(next.date, next.x), walk = id ? walks.get(id) : undefined;
  const at = x?.m.at, room = x?.m.room, to = useMemo(() => (at ? locate({ kind: "building", b: at, rooms: room ? [room] : [] }) : null), [at, room, allFound]);
  const undo = useRef<HTMLButtonElement>(null);
  useEffect(() => undo.current?.focus(), [removed]); // the Remove all button that had the focus is gone
  const add = <AddClasses today={today} onAdded={(say) => (setNote(say), setAdding(false), setRemoved([]))} />;
  const calendar = () => (setNote(`Open my-classes.ics to add them to your calendar, with a reminder ${REMIND} minutes before each class. Google Calendar may use its own reminder time instead.`), save(classesIcs(every.rows, file!.dates, (p) => ({ name: [placeSay(p), building(p.at)?.name, "University of Calgary"].filter(Boolean).join(", "), ...(p.at && { url: `${location.origin}/?${new URLSearchParams({ place: placeSay(p) })}` }) }), today)));
  const head = <Header title="My classes" sub="Saved on this device only" onClose={onClose} />;
  if (!list.length) return (
    <VStack gap={4} data-peek="open">
      {head}
      {removed.length > 0 && <HStack gap={2} vAlign="center" justify="between"><Text role="status">{`${removed.length} ${removed.length > 1 ? "classes" : "class"} removed`}</Text>
        <Button size={size} label="Undo" icon={<Undo2 size={18} />} ref={undo} onClick={() => (mine.set(removed), setRemoved([]))} /></HStack>}
      {add}
    </VStack>
  );
  return (
    <VStack gap={4}>
      <VStack gap={4} data-peek="open" ref={top}>
        {head}
        {term && <TermPick terms={terms} value={term.id} onChange={onPick} />}
        {note && <Text>{note}</Text>}
        {x && shown ? <VStack aria-live="polite"><Status tone="neutral" icon={Clock} say={nameOf(x)} when={isNext ? whenSay(x, shown.date, today, min) : `${shown.date === today ? "Today" : dayName(shown.date)}, ${x.start}–${x.end}`}
          sub={<>
            <At r={x} where={where} isMain />
            {walk && <Text color={walk.late ? undefined : "secondary"} weight={walk.late ? "semibold" : undefined} hasTabularNumbers>{walk.say}</Text>}
            <Text color="secondary">{x.s.title as string}</Text>
            {instructors(x.s).length > 0 && <Text color="secondary">{instructors(x.s).join(", ")}</Text>}
          </>} /></VStack>
          : <Text>{file ? "No more classes this term." : file === null ? "Could not load the schedule. Check your connection." : "Loading…"}</Text>}
        {to?.noRoom && <Text color="secondary">{`Room ${to.noRoom} is not on our plans, so directions go to the building.`}</Text>}
        {x && !x.m.at && !x.m.room && !x.m.by && x.s.location === MAIN && <Pick r={x} where={where} />}
        {every.rows.length > 0 && <ActionRow actions={[
          to && onDirections && { label: "Directions", icon: Navigation, hint: `Directions to ${placeSay(x!.m)}`, onClick: () => onDirections(to.to) },
          to && { label: "Show on map", icon: MapPin, onClick: () => ("floors" in to.to ? actions.selectBuilding(to.to.id) : actions.pickRoom(to.to)) },
          { label: "Reminders", icon: CalendarPlus, hint: `A calendar file of all your classes, with a reminder ${REMIND} minutes before each`, onClick: calendar },
          x && { label: "Course", icon: GraduationCap, hint: `${x.m.subject} ${x.m.number}: outlines, sections and seats`, onClick: () => onCourse({ subject: x.m.subject, number: x.m.number, title: x.s.title as string, term: x.m.term }) },
        ]} />}
      </VStack>
      {days.length > 0 && <Week days={days} today={today} min={min} picked={id ?? undefined} rushed={new Set([...walks].flatMap(([k, w]) => (w.late ? k : [])))} place={(x) => inBlock(x, where)}
        onPick={(id) => { onPick(id); top.current?.scrollIntoView({ block: "nearest" }); }} />}
      <CollapsibleGroup hasDividers density={size === "lg" ? "spacious" : "balanced"}>
        <Fold value="all" icon={CalendarHeart} title="All classes" hint={file && `${n}${gone.length ? `, ${gone.length} not in the schedule` : ""}`}><VStack gap={3} paddingBlock={2}>
          {[...rows, ...gone.map((m) => ({ m, s: null }))].map(({ m, s }) => {
            const name = s ? `${nameOf({ m, s })} ${s.section}` : `${m.subject} ${m.number}`, places = m.by ? [...new Map(m.by.map((b) => [placeSay(b), { ...m, at: b.at, room: b.room }])).values()] : [m];
            return (
              <VStack key={m.term + m.nbr} gap={1}>
                <HStack gap={2} vAlign="center">
                  <StackItem size="fill"><VStack gap={0}><Text weight="semibold">{name}</Text>
                    {s && <Text>{s.title as string}</Text>}
                    <Text color="secondary" hasTabularNumbers>{s ? [[...new Set(s.meetings.map(when))].join(", "), skipsWeeks(s) && "not every week"].filter(Boolean).join(" · ") : "Not in the university's schedule now"}</Text>
                    {s && (m.room || m.by || s.location !== MAIN) && places.map((p) => <At key={placeSay(p)} r={{ m: p, s }} where={where} />)}
                    {s && instructors(s).length > 0 && <Text color="secondary">{instructors(s).join(", ")}</Text>}</VStack></StackItem>
                  <IconButton size={size} variant="ghost" label={`Remove ${name}`} icon={<Trash2 size={18} />} onClick={() => mine.set(without(mine.get(), m))} />
                </HStack>
                {s?.location === MAIN && !m.room && !m.by && <Pick r={{ m, s }} where={where} />}
              </VStack>
            );
          })}
          {adding ? add : <HStack gap={2}><Button size={size} label="Add classes" onClick={() => setAdding(true)} /><Button size={size} variant="ghost" label={/* it removes those of the other terms too, and of the ones that are over, which have no row */ file && list.length > n ? `Remove all ${list.length}, of every term` : "Remove all"} onClick={() => (setRemoved(list), mine.set([]))} /></HStack>}
        </VStack></Fold>
        {term && <Sources list={[
          { what: "Days and times", kind: "fact", source: "University of Calgary Class Schedule (public class search)", url: "https://csprd.my.ucalgary.ca/psp/csprd/EMPLOYEE/SA/c/COMMUNITY_ACCESS.CLASS_SEARCH.GBL?public=yes", date: readOn(term.fetched), note: "A time can change after we read it. Your rooms and buildings are from what you added." },
          ...(where && rows.some((r) => !r.m.at) ? [whereSource(where, "Buildings with a percentage", "Guessed from where the course, its subject or its school met in past terms. The percentage is how often guesses like it were right.")] : []),
        ]} />}
      </CollapsibleGroup>
    </VStack>
  );
}
