// The results as you type, in a card that drops over the topics and whatever is under them (SearchBar.tsx has the field).
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { MapPinned } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, type RefObject } from "react";
import { BookHits, useBookHits } from "../../booking/BookHits";
import { ClubHits, useClubHits } from "../../clubs/ClubHits";
import { CourseHits, useCourses } from "../../courses/CourseHits";
import type { CourseRef } from "../../courses/courses";
import { DegreeHits, useDegreeHits, type OpenDegree } from "../../courses/degrees/DegreeHits";
import { DateHits, useDateHits } from "../../dates/DateHits";
import type { Kind } from "../../dates/list";
import { EventHits, useEventHits } from "../../events/EventHits";
import type { Listed } from "../../events/events";
import { HitItem } from "../../map/places/cards/SpotItem";
import { BUILDING_NAMES } from "../../map/places/places";
import { asksNotices } from "../../notices/list";
import { NoticeHit } from "../../notices/NoticeHit";
import { StaffHits, useStaffHits } from "../../staff/StaffHits";
import type { Person } from "../../staff/staff";
import { size } from "../Header";
import { actions, hitKey, isSpot, spotName, type Hit, type UIState } from "../store";
import { aboveSubject, norm, nothingMatches } from "./results";

/** What a result that is no place opens. */
export interface Opens { onCourse: (c: CourseRef) => void; onEvent: (e: Listed) => void; onPerson: (p: Person) => void; onDegree: (d: OpenDegree) => void; onDates: (k: Kind | null) => void; onNotices: () => void; onClubs: (q: string) => void }

/** Drawn with nothing typed too, showing nothing: it keeps the lists it has read. rows: where the results are; listed: the query they are for;
 *  pending: the query Enter was pressed on before they were. */
export function Found({ s, q, setQ, done, onPick, rows, listed, pending, onCourse, onEvent, onPerson, onDegree, onDates, onNotices, onClubs }: Opens & { s: UIState; q: string; setQ: (q: string) => void; done: () => void; onPick: (h: Hit) => void; rows: RefObject<HTMLDivElement | null>; listed: RefObject<string>; pending: RefObject<string> }) {
  // search scores ~20k rooms (search.ts): the field updates at once, the list when React has time, the first one too
  const dq = useDeferredValue(q, "");
  // deferred too, so a store update while the campus loads does not score the old query again at once
  // nothing typed: null, or each store write would draw this a second time
  const ds = useDeferredValue(norm(q) ? s : null);
  const all = useMemo(() => (norm(dq) ? actions.search(dq) : []), [dq, ds]);
  const courses = useCourses(dq), book = useBookHits(dq), events = useEventHits(dq, s.buildings), dates = useDateHits(dq, s.academic), staff = useStaffHits(dq), degrees = useDegreeHits(dq), notices = asksNotices(dq), clubs = useClubHits(dq);
  const others = staff.hits.length + courses.hits.length + book.length + events.hits.length + (events.note ? 1 : 0) + (courses.pass ? 1 : 0) + dates.hits.length + (dates.asked ? 1 : 0) + (staff.hint ? 1 : 0) + degrees.hits.length + (degrees.note ? 1 : 0) + (notices ? 1 : 0) + clubs.hits.length + (clubs.asked ? 1 : 0);
  // no guess at a place while something else is what was asked for, or while a list is still for the old query
  const guesses = useMemo(() => (norm(dq) && !all.length && !others ? actions.closest(dq) : []), [dq, all, others]);
  const places = all.length ? all : guesses, hits = places.length + others, spots = places.filter(isSpot).length;
  const top = courses.subject ? aboveSubject(dq, places.map((h) => (isSpot(h) ? [spotName(h)] : [h.name, ...(BUILDING_NAMES[h.id] ?? [])]))) : 0;
  /** The list is final: while the campus loads, a better hit may still come. */
  const sure = !!ds?.allFound;
  // A quick Enter can arrive before the deferred search has committed, or while the campus loads. Never open the previous query's hit.
  useEffect(() => {
    listed.current = sure ? dq : "";
    if (pending.current !== q) pending.current = ""; // typed on since: that Enter is void
    if (!pending.current || dq !== q || !sure) return;
    pending.current = "";
    rows.current?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.click();
  }, [q, dq, sure]);
  if (!norm(q)) return null;
  const placeHit = (x: Hit) => <HitItem key={hitKey(x)} h={x} onPick={() => onPick(x)} />;
  const courseHits = <CourseHits {...courses} onSearch={setQ} onCourse={(c) => (onCourse(c), done())} />;
  const eventHits = <EventHits {...events} onMore={() => setQ(`${q} events`)} onEvent={(e) => (onEvent(e), done())} />;
  const staffHits = <StaffHits hits={staff.hits} hint={staff.hint} onPerson={(p) => (onPerson(p), done())} />;
  const degreeHits = <DegreeHits {...degrees} onDegree={(d) => (onDegree(d), done())} />;
  const noticeHit = <NoticeHit onNotices={() => (onNotices(), done())} />;
  const dateHits = <DateHits {...dates} onDates={(k) => (onDates(k), done())} />;
  const clubHits = <ClubHits {...clubs} onClubs={(c) => (onClubs(c), done())} />;
  return (
    <Card elevation="med" padding={2} className="ui-drop">
      <VStack gap={1}>
        <VStack isScrollable className="ui-results" ref={rows}>
          {nothingMatches(q, dq, hits) ? (
            <VStack padding={4}><Text color="secondary">{!sure ? "Still loading the campus…" : q === s.linkMiss ? `The link's place “${q}” was not found. It may have been renamed or removed: try another search.` : `Nothing matches “${q}”. For a course, type its code, like CPSC 219.`}</Text></VStack>
          ) : (
            <List density="balanced">
              {notices === "first" && noticeHit}
              {clubs.asked && clubHits}
              {dates.asked && dateHits}
              {events.asked && eventHits}
              {staff.asked && staffHits}
              {degrees.first && degreeHits}
              {courses.first && courseHits}
              {!!guesses.length && <ListItem label={`Nothing matches all of “${q}”. Closest:`} />}
              {places.slice(0, top).map(placeHit)}
              {courses.subject && courseHits}
              {places.slice(top).map(placeHit)}
              <BookHits hits={book} onPick={done} />
              {!clubs.asked && clubHits}
              {!staff.asked && staffHits}
              {!courses.first && !courses.subject && courseHits}
              {!degrees.first && degreeHits}
              {!events.asked && eventHits}
              {!dates.asked && dateHits}
              {notices === "last" && noticeHit}
            </List>
          )}
        </VStack>
        {spots > 1 && <Button size={size} label="Show all on map" icon={<MapPinned size={18} />}
          onClick={() => (actions.showAll(dq), done())} />}
      </VStack>
    </Card>
  );
}
