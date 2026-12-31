// The results as you type, in a card that drops over the topics and whatever is under them (SearchBar.tsx has the field).
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { BookOpen, Coffee, DoorOpen, MapPinned, Microwave, type LucideIcon } from "lucide-react";
import { Fragment, useDeferredValue, useEffect, useMemo, type RefObject } from "react";
import { AwardHits, useAwardHits } from "../../awards/AwardHits";
import { BookHits, useBookHits } from "../../booking/BookHits";
import { ClubHits, useClubHits } from "../../clubs/ClubHits";
import { CourseHits, useCourses } from "../../courses/CourseHits";
import type { CourseRef } from "../../courses/courses";
import { DegreeHits, useDegreeHits, type OpenDegree } from "../../courses/degrees/DegreeHits";
import type { Kind as ProgramKind } from "../../courses/degrees/degrees";
import { DateHits, useDateHits } from "../../dates/DateHits";
import type { Kind } from "../../dates/list";
import { EventHits, useEventHits } from "../../events/EventHits";
import type { Listed } from "../../events/events";
import { asksTeaching } from "../../findings/found";
import { TeachingHit } from "../../findings/TeachingHit";
import { HitItem } from "../../map/places/cards/SpotItem";
import { BUILDING_NAMES } from "../../map/places/places";
import { readConditions } from "../../map/places/query/conditions";
import { SURE } from "../../map/places/query/needs";
import { asksNotices } from "../../notices/list";
import { NoticeHit } from "../../notices/NoticeHit";
import { sendMissed } from "../../report/missed";
import type { Results } from "../../search";
import { StaffHits, useStaffHits } from "../../staff/StaffHits";
import type { Person } from "../../staff/staff";
import { asksWork } from "../../workterms/list";
import { MineHit } from "../../courses/mine/NextClass";
import { asksMine } from "../../courses/mine/paste";
import { WorkHit } from "../../workterms/WorkHit";
import { size } from "../Header";
import { actions, hitKey, isSpot, spotName, ui, type Hit, type UIState } from "../store";
import { courseCard, degreeCard, eventCard, noteList, personCard } from "./recent/cards";
import { note, notePlace } from "./recent/recent";
import { aboveSubject, arrange, asksHours, asksKind, failed, norm, nothingMatches, TOP } from "./results";

/** What a result that is no place opens. */
export interface Opens { onCourse: (c: CourseRef) => void; onEvent: (e: Listed) => void; onPerson: (p: Person) => void; onDegree: (d: OpenDegree) => void; onDates: (k: Kind | null) => void; onNotices: () => void; onClubs: (q: string) => void; onPrograms: (k: ProgramKind | null) => void; onAwards: (find: string) => void; onTeaching: () => void; onWork: () => void; onMine: () => void; onCourses: () => void; onBook: () => void; onStaff: (q: string) => void }

const NONE: Results = { maybe: [], hits: [] };
/** What people search, one of each kind, for a search that found nothing. */
const LIKE: [LucideIcon, string][] = [[DoorOpen, "MS 211"], [BookOpen, "CPSC 331"], [Coffee, "coffee"], [Microwave, "warm up my lunch"]];
/** A line over the rows it is for. A Text, as a plain label is cut at the row's end. */
const Over = ({ text }: { text: string }) => <ListItem label={<Text>{text}</Text>} />;

/** Drawn with nothing typed too, showing nothing: it keeps the lists it has read. rows: where the results are; listed: the query they are for;
 *  pending: the query Enter was pressed on before they were. */
export function Found({ s, q, setQ, done, onPick, rows, listed, pending, onCourse, onEvent, onPerson, onDegree, onDates, onNotices, onClubs, onPrograms, onAwards, onTeaching, onWork, onMine, onCourses, onBook, onStaff, onEvents }: Opens & { onEvents: () => void; s: UIState; q: string; setQ: (q: string) => void; done: () => void; onPick: (h: Hit) => void; rows: RefObject<HTMLDivElement | null>; listed: RefObject<string>; pending: RefObject<string> }) {
  // search scores ~20k rooms (search.ts): the field updates at once, the list when React has time, the first one too
  const dq = useDeferredValue(q, "");
  // deferred too, so a store update while the campus loads does not score the old query again at once
  // nothing typed: null, or each store write would draw this a second time
  const ds = useDeferredValue(norm(q) ? s : null);
  const found = useMemo(() => (norm(dq) ? actions.find(dq) : NONE), [dq, ds]), none = !found.maybe.length && !found.hits.length;
  const teaching = asksTeaching(dq); // those awards are no scholarships
  const book = useBookHits(dq), events = useEventHits(dq, s.buildings), dates = useDateHits(dq, s.academic), staff = useStaffHits(dq), degrees = useDegreeHits(dq), awards = useAwardHits(teaching ? "" : dq), work = asksWork(dq), own = asksMine(dq), notices = asksNotices(dq);
  /** No place has the words, and nothing else was asked for. */
  const free = none && !events.asked && !dates.asked && !staff.asked && !degrees.first && !awards.asked && !teaching && !work && !own && notices !== "first", clubs = useClubHits(dq, free, s.wording?.vectors), alone = free && !clubs.asked, courses = useCourses(dq, alone, s.wording);
  const others = staff.hits.length + courses.hits.length + book.length + events.hits.length + (events.note ? 1 : 0) + (courses.pass || courses.only?.includes("noFinal") ? 1 : 0) + dates.hits.length + (dates.asked ? 1 : 0) + (staff.browse ? 1 : 0) + degrees.hits.length + (degrees.note || degrees.browse !== undefined ? 1 : 0) + (awards.asked || teaching ? 1 : 0) + (work ? 1 : 0) + (own ? 1 : 0) + (notices ? 1 : 0) + clubs.hits.length + (clubs.asked ? 1 : 0);
  /** Courses match the words as typed, so none is misspelled: "calculus" is no calculator. */
  const spelled = courses.hits.length > 0 && !courses.weak, guesses = alone && !courses.first;
  const guess = useMemo(() => (norm(dq) && guesses && s.wording ? actions.guess(dq, !others, !spelled) : NONE), [dq, found, guesses, s.wording, !others, spelled]);
  // someone's whole name is no need, unless a phrase says it
  const guessed = staff.whole && (guess.fit ?? 0) < SURE ? NONE : guess, fit = guessed.maybe.length ? guessed.fit ?? 0 : 0;
  const { maybe, hits: places, asked, why } = none ? guessed : found, hits = maybe.length + places.length + others;
  /** What Show all on map pins: the guesses, or else what the words match (search.ts closest). */
  const pinsGuess = maybe.some(isSpot), pins = (pinsGuess ? maybe : places).filter(isSpot).length;
  const { seats, open } = readConditions(dq), hours = !!open || asksHours(dq);
  /** How many of the places go above the courses. */
  const top = courses.subject ? aboveSubject(dq, places.map((h) => (isSpot(h) ? [spotName(h)] : [h.name, ...(BUILDING_NAMES[h.id] ?? [])]))) : asked || asksKind(dq) ? places.length : TOP;
  /** The list is final: while the campus, or what people need in their own words, loads, a better hit may still come. */
  const sure = !!ds?.allFound && !!ds.wording;
  // A quick Enter can arrive before the deferred search has committed, or while the campus loads. Never open the previous query's hit.
  const any = hits > 0; // else the buttons are the examples, which Enter leaves alone
  useEffect(() => {
    listed.current = sure && any ? dq : "";
    if (pending.current !== q) pending.current = ""; // typed on since: that Enter is void
    if (!pending.current || dq !== q || !sure || !any) return;
    pending.current = "";
    rows.current?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.click();
  }, [q, dq, sure, any]);
  /** Every list that could still have something is in. */
  const loaded = !!s.wording?.phrases && !!s.wording.vectors && staff.loaded && events.loaded && courses.loaded && clubs.loaded;
  // a link's lost place was not typed
  const missed = sure && loaded && dq === q && !!norm(q) && q !== s.linkMiss && failed(none, others, fit, [courses, clubs]);
  // only once it has stood a while: half a word finds nothing either
  useEffect(() => {
    if (!missed) return;
    const t = setTimeout(() => sendMissed(q), 2000);
    return () => clearTimeout(t);
  }, [q, missed]);
  if (!norm(q)) return null;
  const placeHit = (x: Hit) => <HitItem key={hitKey(x)} h={x} onPick={() => onPick(x)} hours={hours} why={why?.get(hitKey(x))} />;
  const booking = () => { const { place } = ui.get(); if (place) notePlace(place); done(); };
  /** Rooms to book with the seats asked for go first, a few. */
  const booked = seats ? TOP : 0;
  const lists = {
    courses: <CourseHits {...courses} q={dq} onSearch={setQ} onCourse={(c) => (note(courseCard(c)), onCourse(c), done())} onPrograms={() => (onPrograms(null), done())} onCourses={() => (onCourses(), done())} />,
    clubs: <ClubHits {...clubs} q={dq} onClubs={(c) => (noteList("clubs", "Student clubs", c), onClubs(c), done())} />,
    staff: <StaffHits {...staff} q={dq} onPerson={(p) => (note(personCard(p)), onPerson(p), done())} onStaff={(q) => (noteList("staff", "Staff directory", q), onStaff(q), done())} />,
    degrees: <DegreeHits {...degrees} onDegree={(d) => (note(degreeCard(d)), onDegree(d), done())} onPrograms={(k) => (onPrograms(k), done())} />,
    events: <EventHits {...events} onMore={() => setQ(`${q} events`)} onAll={() => (onEvents(), done())} onEvent={(e) => (note(eventCard(e)), onEvent(e), done())} />,
    dates: <DateHits {...dates} onDates={(k) => (onDates(k), done())} />,
  };
  const at = arrange({
    courses: { asked: courses.first, typed: spelled, meant: courses.meant }, clubs: { asked: clubs.asked || clubs.top, typed: clubs.typed, meant: clubs.meant }, staff: { asked: staff.asked, typed: !!staff.whole },
    degrees: { asked: degrees.first, typed: degrees.hits.length > 0 || degrees.browse !== undefined }, events: { asked: events.asked || events.top, typed: events.hits.length > 0 }, dates: { asked: dates.asked, typed: dates.hits.length > 0 },
  }, { alone: guesses, guess: fit });
  const listsAt = (where: Parameters<typeof at>[0]) => at(where).map((l) => <Fragment key={l}>{lists[l]}</Fragment>);
  const noticeHit = <NoticeHit onNotices={() => (onNotices(), done())} />;
  return (
    <Card elevation="med" padding={2} className="ui-drop">
      <VStack gap={1}>
        <VStack isScrollable className="ui-results" ref={rows}>
          {nothingMatches(q, dq, hits) ? (
            <VStack padding={3} gap={3}>
              <Text color="secondary">{!sure ? ds?.allFound ? "Still loading…" : "Still loading the campus…" : q === s.linkMiss ? `The link’s place “${q}” was not found. It may have a new name.` : `Nothing matches “${q}”. Try one like these.`}</Text>
              {sure && <HStack gap={2} wrap="wrap">{LIKE.map(([Icon, say]) => <Button key={say} size={size} label={say} icon={<Icon size={16} />} onClick={() => setQ(say)} />)}</HStack>}
            </VStack>
          ) : (
            <List density="balanced">
              {notices === "first" && noticeHit}
              {awards.asked && <AwardHits {...awards} onAwards={(find) => (noteList("awards", "Scholarships and awards", find), onAwards(find), done())} />}
              {teaching && <TeachingHit onTeaching={() => (onTeaching(), done())} />}
              {own && <MineHit onMine={() => (onMine(), done())} />}
              {work && <WorkHit onWork={() => (onWork(), done())} />}
              {listsAt("asked")}
              {listsAt("over")}
              <BookHits hits={book.slice(0, booked)} onPick={booking} />
              {(maybe.length > 0 || at("guess").length > 0) && <Over text={`Maybe what you need${asked ? `, ${asked}` : ""}:`} />}
              {listsAt("guess")}
              {maybe.map(placeHit)}
              {!!places.length && (none ? <Over text={`Nothing matches all of “${q}”. Closest:`} /> : maybe.length ? <Over text="Other matches:" /> : asked && <Over text={`${asked[0].toUpperCase()}${asked.slice(1)}:`} />)}
              {places.slice(0, top).map(placeHit)}
              {listsAt("mid")}
              {places.slice(top).map(placeHit)}
              <BookHits hits={book.slice(booked)} onPick={booking} onAll={() => (onBook(), done())} />
              {listsAt("under")}
              {notices === "last" && noticeHit}
            </List>
          )}
        </VStack>
        {pins > 1 && <Button size={size} label="Show all on map" icon={<MapPinned size={18} />}
          onClick={() => (note({ find: dq.trim(), guess: none || pinsGuess }), actions.dropPlace(), actions.showAll(dq, none || pinsGuess), done())} />}
      </VStack>
    </Card>
  );
}
