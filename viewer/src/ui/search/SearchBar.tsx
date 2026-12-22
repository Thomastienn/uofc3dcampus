// The search card over the map: the field, the searches offered under it while it is empty, and the results as you type.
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
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { BookHits, useBookHits } from "../../booking/BookHits";
import { CourseHits, useCourses } from "../../courses/CourseHits";
import type { CourseRef } from "../../courses/courses";
import { DateHits, useDateHits } from "../../dates/DateHits";
import type { Kind } from "../../dates/list";
import { EventHits, useEventHits } from "../../events/EventHits";
import type { Listed } from "../../events/events";
import { HitItem } from "../../map/places/cards/SpotItem";
import { StaffHits, useStaffHits } from "../../staff/StaffHits";
import type { Person } from "../../staff/staff";
import { CampusMenu } from "../CampusMenu";
import { size } from "../Header";
import { BUILDING_NAMES } from "../../map/places/places";
import { actions, hitKey, isSpot, spotName, type Hit, type UIState } from "../store";
import { aboveSubject, norm, nothingMatches } from "./results";
import { Shortcuts } from "./Shortcuts";

/** The link's missed text (UIState.linkMiss) last put in the search field: once per link, however often SearchBar mounts. */
let missShown = "";

export function SearchBar({ s, onTyped, clear, compact, onSettings, onNumbers, onCourse, onEvent, onPerson, onPulse, onDates, onNearest, rowRef }: { s: UIState; onTyped: (typed: boolean) => void; clear: React.RefObject<() => void>; compact: boolean; onSettings: () => void; onNumbers: () => void; onCourse: (c: CourseRef) => void; onEvent: (e: Listed) => void; onPerson: (p: Person) => void; onPulse: () => void; onDates: (k: Kind | null) => void; onNearest: () => void; rowRef: React.Ref<HTMLDivElement> }) {
  const row = useRef<HTMLDivElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const pending = useRef("");
  const [q, setQ] = useState("");
  // the field or a shortcut has the focus. Not CSS :focus: that is off while the focus moves, and what it hides cannot take the focus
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
  const courses = useCourses(dq), book = useBookHits(dq), events = useEventHits(dq, s.buildings), dates = useDateHits(dq, s.academic), staff = useStaffHits(dq);
  const others = staff.hits.length + courses.hits.length + book.length + events.hits.length + (events.note ? 1 : 0) + (courses.pass ? 1 : 0) + dates.hits.length + (dates.asked ? 1 : 0) + (staff.hint ? 1 : 0);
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
    if (e.key === "Enter" && e.target instanceof HTMLInputElement && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (q === dq) buttons[0]?.click();
      else pending.current = q;
    }
    if (!buttons.length || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
    e.preventDefault();
    const next = buttons.indexOf(e.target as HTMLButtonElement) + (e.key === "ArrowDown" ? 1 : -1);
    (buttons[next] ?? row.current?.querySelector("input"))?.focus();
  }
  const placeHit = (x: Hit) => <HitItem key={hitKey(x)} h={x} onPick={() => (isSpot(x) ? actions.pickRoom(x) : actions.selectBuilding(x.id), done())} />;
  const courseHits = <CourseHits {...courses} onSearch={setQ} onCourse={(c) => (onCourse(c), done())} />;
  const eventHits = <EventHits {...events} onMore={() => setQ(`${q} events`)} onEvent={(e) => (onEvent(e), done())} />;
  const staffHits = <StaffHits hits={staff.hits} hint={staff.hint} onPerson={(p) => (onPerson(p), done())} />;
  const dateHits =<DateHits {...dates} onDates={(k) => (onDates(k), done())} />;
  return (
    <Card elevation="med" padding={2} className={`ui-search${compact ? "" : " ui-overview"}${focus ? " ui-focus" : ""}`}>
      <VStack ref={row} onKeyDown={keys} onFocus={(e) => setFocus(asks(e.target))} onBlur={(e) => setFocus(asks(e.relatedTarget))} gap={1}>
      <VStack ref={rowRef} gap={2}>
        {!compact && <HStack gap={2} vAlign="center">
          <StackItem size="fill"><CampusMenu current={s.campus} onNumbers={() => (done(), onNumbers())} /></StackItem>
          <IconButton size={size} label="Settings" tooltip="Settings" icon={<Settings size={19} />} variant="ghost" onClick={onSettings} />
        </HStack>}
        <HStack gap={1} vAlign="center">
          <StackItem size="fill">
            <TextInput size="lg" label="Search rooms, buildings, places, courses, events and staff" isLabelHidden type="search" startIcon="search" hasClear
              placeholder="Search rooms, courses, staff…" value={q} onChange={setQ} enterKeyHint="search" />
          </StackItem>
          {compact && <IconButton size={size} label="Settings" tooltip="Settings" icon={<Settings size={19} />} variant="ghost" onClick={onSettings} />}
        </HStack>
      </VStack>
      {!n && <Shortcuts onRoute={!!s.route} onSearch={(to) => (setQ(to), row.current?.querySelector("input")?.focus())}
        onNearest={() => (done(), onNearest())} onDates={() => (done(), onDates(null))} onPulse={() => (done(), onPulse())} onNumbers={() => (done(), onNumbers())} />}
      {n && (
        <VStack isScrollable className="ui-results" ref={results}>
          {nothingMatches(q, dq, hits) ? (
            <VStack padding={4}><Text color="secondary">{q === s.linkMiss ? `The link's place “${q}” was not found. It may have been renamed or removed: try another search.` : `Nothing matches “${q}”. For a course, type its code, like CPSC 219.`}</Text></VStack>
          ) : (
            <List density="balanced" edge="flush">
              {dates.asked && dateHits}
              {events.asked && eventHits}
              {staff.asked && staffHits}
              {courses.first && courseHits}
              {!!guesses.length && <ListItem label={`Nothing matches all of “${q}”. Closest:`} />}
              {places.slice(0, top).map(placeHit)}
              {courses.subject && courseHits}
              {places.slice(top).map(placeHit)}
              <BookHits hits={book} onPick={done} />
              {!staff.asked && staffHits}
              {!courses.first && !courses.subject && courseHits}
              {!events.asked && eventHits}
              {!dates.asked && dateHits}
            </List>
          )}
        </VStack>
      )}
      {n && spots > 1 && <Button size={size} label="Show all on map" icon={<MapPinned size={18} />}
        onClick={() => (actions.showAll(dq), done())} />}
      </VStack>
    </Card>
  );
}
