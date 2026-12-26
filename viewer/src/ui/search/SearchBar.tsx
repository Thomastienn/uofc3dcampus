// The search over the map: the field in its card, a strip of topics under it on the plain map, and, in a second card that drops over
// that strip and whatever is under it, the topics while the field is empty and focused, or the results as you type.
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { List, ListItem } from "@astryxdesign/core/List";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { MapPinned, Settings } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { play } from "../../campus/years/play";
import { BookHits, useBookHits } from "../../booking/BookHits";
import { CourseHits, useCourses } from "../../courses/CourseHits";
import type { CourseRef } from "../../courses/courses";
import { DegreeHits, useDegreeHits, type OpenDegree } from "../../courses/degrees/DegreeHits";
import { DateHits, useDateHits } from "../../dates/DateHits";
import type { Kind } from "../../dates/list";
import { EventHits, useEventHits } from "../../events/EventHits";
import type { Listed } from "../../events/events";
import { HitItem } from "../../map/places/cards/SpotItem";
import { asksNotices } from "../../notices/list";
import { NoticeHit } from "../../notices/NoticeHit";
import { StaffHits, useStaffHits } from "../../staff/StaffHits";
import type { Person } from "../../staff/staff";
import { CampusMenu } from "../CampusMenu";
import { notePlaces } from "../../route/start/recent";
import { size, touch } from "../Header";
import { BUILDING_NAMES } from "../../map/places/places";
import { actions, hitKey, isSpot, spotName, ui, type Hit, type UIState } from "../store";
import { aboveSubject, norm, nothingMatches } from "./results";
import { Shortcuts, Strip } from "./Shortcuts";
import type { Topic } from "./topics";

/** The link's missed text (UIState.linkMiss) last put in the search field: once per link, however often SearchBar mounts. */
let missShown = "";

export function SearchBar({ s, onTyped, clear, compact, onSettings, onNumbers, onCourse, onEvent, onPerson, onDegree, onPulse, onDates, onNotices, onNearest, onMeet, rowRef }: { s: UIState; onTyped: (typed: boolean) => void; clear: React.RefObject<() => void>; compact: boolean; onSettings: () => void; onNumbers: () => void; onCourse: (c: CourseRef) => void; onEvent: (e: Listed) => void; onPerson: (p: Person) => void; onDegree: (d: OpenDegree) => void; onPulse: () => void; onDates: (k: Kind | null) => void; onNotices: () => void; onNearest: () => void; onMeet: () => void; rowRef: React.Ref<HTMLDivElement> }) {
  const row = useRef<HTMLDivElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const pending = useRef("");
  const [q, setQ] = useState("");
  // the field or a shortcut has the focus
  const [focus, setFocus] = useState(false), asks = (e: EventTarget | null) => e instanceof Element && !!e.closest("input, .ui-chips");
  useEffect(() => { clear.current = () => setQ(""); return () => onTyped(false); }, []); // Explore 3D takes this bar away, text and all
  useEffect(() => onTyped(!!norm(q)), [q]);
  useEffect(() => { if (s.linkMiss !== missShown) setQ(missShown = s.linkMiss); }, [s.linkMiss]);
  useEffect(() => {
    function dismiss(e: PointerEvent) {
      if (!(e.target as Element).closest(".ui-search")) setQ("");
    }
    function shortcut(e: KeyboardEvent) {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || document.querySelector("dialog[open]")) return;
      if ((e.target as HTMLElement).closest?.("input, textarea, select")) return;
      e.preventDefault();
      row.current?.querySelector("input")?.focus();
    }
    addEventListener("pointerdown", dismiss);
    addEventListener("keydown", shortcut);
    return () => { removeEventListener("pointerdown", dismiss); removeEventListener("keydown", shortcut); };
  }, []);
  const n = norm(q);
  // search scores ~20k rooms (search.ts): the field updates at once, the list when React has time
  const dq = useDeferredValue(q);
  // deferred too, so a store update while the campus loads does not score the old query again at once
  // nothing typed: null, or each store write would draw this bar a second time
  const ds = useDeferredValue(norm(q) ? s : null);
  const all = useMemo(() => (norm(dq) ? actions.search(dq) : []), [dq, ds]);
  const courses = useCourses(dq), book = useBookHits(dq), events = useEventHits(dq, s.buildings), dates = useDateHits(dq, s.academic), staff = useStaffHits(dq), degrees = useDegreeHits(dq), notices = asksNotices(dq);
  const others = staff.hits.length + courses.hits.length + book.length + events.hits.length + (events.note ? 1 : 0) + (courses.pass ? 1 : 0) + dates.hits.length + (dates.asked ? 1 : 0) + (staff.hint ? 1 : 0) + degrees.hits.length + (degrees.note ? 1 : 0) + (notices ? 1 : 0);
  // no guess at a place while something else is what was asked for, or while a list is still for the old query
  const guesses = useMemo(() => (norm(dq) && !all.length && !others ? actions.closest(dq) : []), [dq, all, others]);
  const places = all.length ? all : guesses, hits = places.length + others, spots = places.filter(isSpot).length;
  const top = courses.subject ? aboveSubject(dq, places.map((h) => (isSpot(h) ? [spotName(h)] : [h.name, ...(BUILDING_NAMES[h.id] ?? [])]))) : 0;
  const done = () => {
    pending.current = "";
    setQ("");
    (document.activeElement as HTMLElement | null)?.blur();
  };
  // A quick Enter can arrive before the deferred search has committed. Never open the previous query's hit.
  useEffect(() => {
    if (pending.current !== q) pending.current = ""; // typed on since: that Enter is void
    if (!pending.current || dq !== q) return;
    pending.current = "";
    results.current?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.click();
  }, [q, dq]);
  function keys(e: React.KeyboardEvent) {
    if ((e.target as Element).closest("[role=menu]")) return; // More's own keys: Escape closes only the menu
    if (e.key === "Escape") { e.stopPropagation(); done(); return; }
    const buttons = [...results.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? []];
    if (e.key === "Enter" && n && e.target instanceof HTMLInputElement && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (q === dq) buttons[0]?.click();
      else pending.current = q;
    }
    if (!buttons.length || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
    e.preventDefault();
    const next = buttons.indexOf(e.target as HTMLButtonElement) + (e.key === "ArrowDown" ? 1 : -1);
    (buttons[next] ?? row.current?.querySelector("input"))?.focus();
  }
  const pick = (x: Hit) => (notePlaces([x]), isSpot(x) ? actions.pickRoom(x) : actions.selectBuilding(x.id), done());
  /** A search put in the field. A finger's keyboard would cover its results: it opens only where more is to be typed. */
  function ask(to: string) {
    setQ(to);
    const input = row.current?.querySelector("input");
    if (touch && !to.endsWith(" ")) (document.activeElement as HTMLElement | null)?.blur();
    else input?.focus();
  }
  function open(t: Topic) {
    if ("open" in t) return done(), t.open === "dates" ? onDates(null) : t.open === "notices" ? onNotices() : onNearest();
    if ("ask" in t) return ask(t.ask);
    // a route's panel stays over the list of pins: its places as results then
    if (s.route) return ask(t.pins);
    actions.clearPlace(); // its card would cover the list too
    actions.showAll(t.pins);
    if (ui.get().shown?.spots.length) return done();
    actions.clearShown(); // still loading: results come in as it does
    ask(t.pins);
  }
  const placeHit = (x: Hit) => <HitItem key={hitKey(x)} h={x} onPick={() => pick(x)} />;
  const courseHits = <CourseHits {...courses} onSearch={setQ} onCourse={(c) => (onCourse(c), done())} />;
  const eventHits = <EventHits {...events} onMore={() => setQ(`${q} events`)} onEvent={(e) => (onEvent(e), done())} />;
  const staffHits = <StaffHits hits={staff.hits} hint={staff.hint} onPerson={(p) => (onPerson(p), done())} />;
  const degreeHits = <DegreeHits {...degrees} onDegree={(d) => (onDegree(d), done())} />;
  const noticeHit = <NoticeHit onNotices={() => (onNotices(), done())} />;
  const dateHits =<DateHits {...dates} onDates={(k) => (onDates(k), done())} />;
  // the plain map: no card on it, in the sheet or beside it (App measures both), and no past year or card of the years just played
  const played = useSyncExternalStore(play.subscribe, () => play.get().status === "done");
  const plain = !s.insets.bottom && !s.insets.left && !s.route && s.year === null && !played, drops = !!n || focus;
  return (
    // rowRef: what covers the map's top. The strip keeps its room under the dropped card, so the map does not move
    <VStack ref={rowRef} gap={1} className="ui-top">
      <VStack ref={row} onKeyDown={keys} onFocus={(e) => setFocus(asks(e.target))} onBlur={(e) => setFocus(asks(e.relatedTarget))} className="ui-search">
        <Card elevation="med" padding={2} className="ui-field">
          <VStack gap={2}>
            {!compact && <HStack gap={2} vAlign="center">
              <StackItem size="fill"><CampusMenu current={s.campus} onNumbers={() => (done(), onNumbers())} /></StackItem>
              <IconButton size={size} label="Settings" tooltip="Settings" icon={<Settings size={19} />} variant="ghost" onClick={onSettings} />
            </HStack>}
            <HStack gap={1} vAlign="center">
              <StackItem size="fill">
                <TextInput size="lg" label="Search rooms, buildings, places, courses, degrees, events and staff" isLabelHidden type="search" startIcon="search" hasClear
                  placeholder="Search rooms, courses, staff…" value={q} onChange={setQ} enterKeyHint="search" />
              </StackItem>
              {compact && <IconButton size={size} label="Settings" tooltip="Settings" icon={<Settings size={19} />} variant="ghost" onClick={onSettings} />}
            </HStack>
          </VStack>
        </Card>
        {drops && (
          <Card elevation="med" padding={2} className="ui-drop">
            {!n ? <Shortcuts onRoute={!!s.route} onTopic={open} onPlace={pick} onPulse={() => (done(), onPulse())} onNumbers={() => (done(), onNumbers())} onMeet={() => (done(), onMeet())} /> : (
              <VStack gap={1}>
                <VStack isScrollable className="ui-results" ref={results}>
                  {nothingMatches(q, dq, hits) ? (
                    <VStack padding={4}><Text color="secondary">{q === s.linkMiss ? `The link's place “${q}” was not found. It may have been renamed or removed: try another search.` : `Nothing matches “${q}”. For a course, type its code, like CPSC 219.`}</Text></VStack>
                  ) : (
                    <List density="balanced">
                      {notices === "first" && noticeHit}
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
            )}
          </Card>
        )}
      </VStack>
      {plain && <Strip onTopic={open} isHidden={drops} />}
    </VStack>
  );
}
