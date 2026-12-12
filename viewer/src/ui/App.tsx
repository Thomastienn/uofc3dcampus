import { BottomSheet } from "@astryxdesign/core/BottomSheet";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Dialog } from "@astryxdesign/core/Dialog";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { List, ListItem } from "@astryxdesign/core/List";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Spinner } from "@astryxdesign/core/Spinner";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { ToggleButton, ToggleButtonGroup } from "@astryxdesign/core/ToggleButton";
import { VStack } from "@astryxdesign/core/VStack";
import { Building2, Bus, CalendarCheck, Footprints, Gauge, GraduationCap, MapPinCheck, MapPinned, Navigation, Plus, Settings, SquareParking, Toilet, Utensils } from "lucide-react";
import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Header, size, touch } from "./Header";
import { LOCATE_H, LocateMe } from "./LocateMe";
import { RoutePanel } from "./RoutePanel";
import { SettingsScreen } from "./Settings";
import { actions, isSpot, spotName, ui, type Building, type PoiRef, type Spot, type UIState } from "./store";
import { nothingMatches } from "./results";
import { placeQuery } from "../camera/link";
import { MAX_STOPS } from "../route/tour";
import { OfflineNotice } from "../offline/OfflineUI";
import { PlaceFacts, RoomDetails } from "../campus/facts/RoomFacts";
import { BookSection } from "../booking/BookSection";
import { BookHits, useBookHits } from "../booking/BookHits";
import { DevPanel } from "../dev/DevPanel";
import { BuildingPanel } from "../campus/facts/BuildingPanel";
import { lotOf } from "../map/places/parking";
import { LotFacts, WhereToPark } from "../map/places/ParkingPanel";
import { NearestPanel } from "../map/places/NearestPanel";
import { SpotItem, spotKey, spotSub } from "../map/places/SpotItem";
import { CourseHits, useCourses } from "../courses/CourseHits";
import { CoursePanel } from "../courses/CoursePanel";
import type { CourseRef } from "../courses/courses";
import { PulsePrototype } from "../courses/PulsePrototype"; // PROTOTYPE (issue #6)

const media = (q: string) => {
  const m = matchMedia(q);
  const sub = (f: () => void) => (m.addEventListener("change", f), () => m.removeEventListener("change", f));
  return () => useSyncExternalStore(sub, () => m.matches);
};
/** Phone layout: bottom sheet instead of the floating card. */
const useNarrow = media("(max-width: 640px)");
/** Room under the peek line (px): the 2 px stack gap, so the next line stays hidden. */
const SHEET_PAD = 2;

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
/** Searches offered under the empty, focused search field: they show what search finds, courses too. */
const CHIPS: [label: string, q: string, icon: typeof Bus][] = [["Food", "food", Utensils], ["Washrooms", "washroom", Toilet], ["Parking", "parking", SquareParking], ["Courses", "courses", GraduationCap], ["Book a room", "bookable", CalendarCheck]];

export function App() {
  const s = useSyncExternalStore(ui.subscribe, ui.get);
  const narrow = useNarrow();
  const [settings, setSettings] = useState(false);
  /** Directions being set up: the destination, waiting for a start. */
  const [dirTo, setDirTo] = useState<Spot | null>(null);
  /** A stop being picked for the route on screen (Add stop in its panel). */
  const [adding, setAdding] = useState(false);
  useEffect(() => { if (!s.route) setAdding(false); }, [!s.route]);
  /** Car parks being listed for a place (Parking on its card). */
  const [parkTo, setParkTo] = useState<Spot | Building | null>(null);
  /** Nearest washroom, water, food and so on being listed (the Nearest chip under the search field). */
  const [near, setNear] = useState(false);
  useEffect(() => (setParkTo(null), setNear(false)), [s.place, s.building?.id, !s.route]); // the lists are for the card they were opened on
  /** A course picked in search: its card shows over whatever is open, until that changes. */
  const [course, setCourse] = useState<CourseRef | null>(null);
  useEffect(() => setCourse(null), [s.place, s.building?.id, !s.route, s.shown]);
  /** PROTOTYPE (issue #6): how busy campus is, opened from its chip, over whatever is open; a course picked in it shows over it. */
  const [pulse, setPulse] = useState(false);
  const [pulseAt, setPulseAt] = useState<number | null>(null);
  useEffect(() => setPulse(false), [s.place, s.building?.id, !s.route, s.shown]);

  /** A place picked while a route is on: its card shows over the route, to route there instead or go back. */
  const over = s.route && s.place && spotKey(s.place) !== spotKey(s.route.to) ? s.route : null;
  // a GPS start is where you were then: route on from where you are now
  const start = (r: NonNullable<UIState["route"]>) => ("kind" in r.from && r.from.kind === "here" ? actions.here() ?? r.from : r.from);
  /** The place as one more stop of the route, where it takes one. */
  const addStop = over && over.stops.length < MAX_STOPS && !over.stops.some((x) => spotKey(x) === spotKey(s.place!))
    ? () => (actions.tour(start(over), [...over.stops, s.place!], over.listed, over.loop), actions.clearPlace()) : undefined;
  const panel = course ? <CoursePanel course={course} onClose={() => setCourse(null)} onOpen={setCourse} />
    : pulse ? <PulsePrototype picked={pulseAt} onPick={setPulseAt} onClose={() => setPulse(false)} onCourse={setCourse} />
    : over ? <PlacePanel place={s.place!} onDirections={() => actions.route(start(over), s.place!)} onAdd={addStop} onBack={actions.clearPlace} />
    : s.route && adding ? <DirectionsPanel stop to={s.route.to} onBack={() => setAdding(false)} onStart={(x) => {
        const r = s.route!;
        if (!r.stops.some((y) => spotKey(y) === spotKey(x))) actions.tour(start(r), [...r.stops, x], r.listed, r.loop);
        setAdding(false);
      }} />
    : s.route ? <RoutePanel s={s} narrow={narrow} onAddStop={() => setAdding(true)} />
    : dirTo ? <DirectionsPanel to={dirTo} onBack={() => setDirTo(null)} onStart={(from) => (actions.route(from, dirTo), setDirTo(null))} />
    : near ? <NearestPanel s={s} onClose={() => setNear(false)} onPick={(from, to) => (actions.route(from, to), setNear(false))} />
    : parkTo && s.parking ? <WhereToPark to={parkTo} s={s} onBack={() => setParkTo(null)} onPick={(lot, end) => (actions.route(lot, end), setParkTo(null))} />
    : s.place ? <PlacePanel place={s.place} parking={s.parking} onDirections={() => setDirTo(s.place)} onPark={() => setParkTo(s.place)} />
    : s.shown ? <ShownPanel shown={s.shown} />
    : s.building ? <BuildingPanel key={s.building.id} b={s.building} facts={s.facts} narrow={narrow} onPark={s.parking ? () => setParkTo(s.building) : undefined} />
    : null;
  const searchRef = useRef<HTMLDivElement>(null), panelRef = useRef<HTMLDivElement>(null);
  /** Phones: the sheet's folded height, down to the panel's [data-peek] part (a route's header and summary); 0 for no fold. */
  const [peek, setPeek] = useState(0);
  // tell the scene which screen edges the overlay covers, so the camera centres in the rest
  useLayoutEffect(() => {
    const p = panelRef.current, sheet = narrow && panel ? p?.closest<HTMLElement>(".astryx-bottom-sheet") : null;
    const measure = () => {
      const top = narrow ? searchRef.current?.getBoundingClientRect().bottom ?? 0 : 0;
      // the sheet's top as drawn, so locate me and the camera follow it when folded or dragged; ignore an unpresented (0-height) sheet
      const rect = sheet?.getBoundingClientRect();
      const sheetTop = rect && rect.height > 0 ? rect.top : innerHeight;
      const insets = { top, bottom: Math.max(0, innerHeight - sheetTop), left: !narrow && p ? p.getBoundingClientRect().right + 16 : 0 };
      const o = ui.get().insets;
      if (o.top !== insets.top || o.bottom !== insets.bottom || o.left !== insets.left) ui.set({ insets });
      const part = rect && rect.height > 0 ? p?.querySelector("[data-peek]") : null;
      setPeek(part ? Math.max(0, Math.ceil(part.getBoundingClientRect().bottom - sheetTop + SHEET_PAD)) : 0);
    };
    measure();
    const ro = new ResizeObserver(measure);
    for (const el of [searchRef.current, p]) if (el) ro.observe(el);
    // a drag or snap moves the sheet through its inline style, which a ResizeObserver does not see
    const mo = new MutationObserver(measure);
    if (sheet) mo.observe(sheet, { attributes: true, attributeFilter: ["style"] });
    sheet?.addEventListener("transitionend", measure);
    return () => (ro.disconnect(), mo.disconnect(), sheet?.removeEventListener("transitionend", measure));
  }, [narrow, !!panel]);
  const close = () => (course ? setCourse(null) : pulse ? setPulse(false) : over ? actions.clearPlace() : adding ? setAdding(false) : s.route ? actions.clearRoute() : dirTo ? setDirTo(null) : near ? setNear(false) : parkTo ? setParkTo(null) : s.place ? actions.clearPlace() : s.shown ? actions.clearShown() : actions.selectBuilding(null));

  return (
    <>
      <VStack gap={2} className="ui-left">
        <SearchBar s={s} onSettings={() => setSettings(true)} onCourse={(c) => (setPulse(false), setCourse(c))} onPulse={() => (setCourse(null), setPulseAt(null), setPulse(true))} onNearest={() => (setPulse(false), setCourse(null), setDirTo(null), setNear(true))} rowRef={searchRef} />
        {(s.loading || s.error) && <Status s={s} />}
        <OfflineNotice o={s.offline} />
        {!narrow && panel && <Card elevation="med" padding={4} className="ui-card"><VStack ref={panelRef}>{panel}</VStack></Card>}
        {s.dev && <DevPanel s={s} narrow={narrow} />}
      </VStack>
      {s.building && <FloorSwitcher b={s.building} floor={s.floor} insets={narrow ? s.insets : null} />}
      <LocateMe s={s} bottom={narrow ? Math.min(s.insets.bottom, Math.max(0, innerHeight - s.insets.top - LOCATE_H - 8)) : null} />
      {/* a graphics change loads models: a modal over everything, Settings too, until it is done (auto quality waits too, stage.ts) */}
      <Dialog isOpen={s.switching !== null} onOpenChange={() => {}} purpose="required" width={320} padding={4}>
        <ProgressBar label="Switching graphics…" value={(s.switching ?? 1) * 100} hasValueLabel />
      </Dialog>
      {narrow && (
        // a route closes only from its X: "form" stops a swipe at the peek instead of dropping the route
        <BottomSheet isOpen={!!panel && !settings} onOpenChange={(o) => !o && close()} label="Details" hasScrim={false} height="hug"
          snapPoints={peek ? [`${peek}px`] : undefined} padding={4}
          purpose={s.route && !over && !course ? "form" : "info"}>
          <VStack ref={panelRef}>{panel ?? <Text>Nothing picked</Text>}</VStack>
        </BottomSheet>
      )}
      <SettingsScreen s={s} isOpen={settings} onClose={() => setSettings(false)} narrow={narrow} />
    </>
  );
}

function SearchBar({ s, onSettings, onCourse, onPulse, onNearest, rowRef }: { s: UIState; onSettings: () => void; onCourse: (c: CourseRef) => void; onPulse: () => void; onNearest: () => void; rowRef: React.Ref<HTMLDivElement> }) {
  const [q, setQ] = useState("");
  useEffect(() => { if (s.linkMiss) setQ(s.linkMiss); }, [s.linkMiss]);
  const n = norm(q);
  // search scores ~20k rooms (search.ts): the field updates at once, the list when React has time
  const dq = useDeferredValue(q);
  // deferred too, so a store update while the campus loads does not score the old query again at once
  const ds = useDeferredValue(s);
  const all = useMemo(() => (norm(dq) ? actions.search(dq) : []), [dq, ds]);
  const courses = useCourses(dq), book = useBookHits(dq);
  const hits = all.length + courses.hits.length + book.length, spots = all.filter(isSpot).length;
  const done = () => setQ("");
  const courseHits = <CourseHits hits={courses.hits} all={courses.all} onSubject={(c) => setQ(`${c} courses`)} onCourse={(c) => (onCourse(c), done())} />;
  return (
    <Card elevation="med" padding={0} className="ui-search">
      <HStack gap={1} padding={1} vAlign="center" ref={rowRef}>
        <StackItem size="fill">
          <TextInput size={size} label="Search rooms, buildings, places and courses" isLabelHidden type="search" startIcon="search" hasClear
            placeholder="Search a room, place or course" value={q} onChange={setQ} />
        </StackItem>
        <IconButton size={size} label="Settings" icon={<Settings size={18} />} variant="ghost" onClick={onSettings} />
      </HStack>
      {!n && (
        // shown by CSS while the field has focus; mouse down keeps that focus, so a click lands before they hide
        <HStack gap={1} padding={1} wrap="wrap" className="ui-chips" onMouseDown={(e) => e.preventDefault()}>
          {/* not a search: the nearest by the walk (NearestPanel); the field lets go, so the chips fold away. Hidden on a route: its panel stays over Nearest */}
          {!s.route && <Button size={size} label="Nearest" icon={<Footprints size={16} />} onClick={() => ((document.activeElement as HTMLElement | null)?.blur(), onNearest())} />}
          {/* PROTOTYPE (issue #6) */}
          {!s.route && <Button size={size} label="How busy?" icon={<Gauge size={16} />} onClick={() => ((document.activeElement as HTMLElement | null)?.blur(), onPulse())} />}
          {CHIPS.map(([label, to, Icon]) => <Button key={label} size={size} label={label} icon={<Icon size={16} />} onClick={() => setQ(to)} />)}
        </HStack>
      )}
      {n && (
        <VStack isScrollable className="ui-results">
          {nothingMatches(q, dq, hits) ? (
            <VStack padding={4}><Text color="secondary">{q === s.linkMiss ? `The link's place “${q}” was not found. It may have been renamed or removed: try another search.` : `Nothing matches “${q}”. For a course, type its code, like CPSC 219.`}</Text></VStack>
          ) : (
            <List density="compact">
              {courses.first && courseHits}
              {spots > 1 && <ListItem label="Show all on map" description="The best matches, pinned at once"
                startContent={<MapPinned size={18} />} onClick={() => (actions.showAll(dq), done())} />}
              {all.map((x) => isSpot(x) ? <SpotItem key={spotKey(x)} r={x} onPick={() => (actions.pickRoom(x), done())} /> : (
                <ListItem key={x.id} label={x.name} description={x.sub} startContent={<Building2 size={18} />}
                  onClick={() => (actions.selectBuilding(x.id), done())} />
              ))}
              <BookHits hits={book} onPick={done} />
              {!courses.first && courseHits}
            </List>
          )}
        </VStack>
      )}
    </Card>
  );
}

function Status({ s }: { s: UIState }) {
  return (
    <Card elevation="low" padding={2} className="ui-status">
      <HStack gap={2} vAlign="center">
        {s.error ? <Text>{s.error}</Text> : <><Spinner size="sm" /><Text color="secondary">{s.loading}</Text></>}
      </HStack>
    </Card>
  );
}

/** onBack: picked while a route is on, so Directions keeps the route's start. */
function PlacePanel({ place, parking, onDirections, onPark, onAdd, onBack }: { place: Spot; parking?: UIState["parking"]; onDirections: () => void; onPark?: () => void; onAdd?: () => void; onBack?: () => void }) {
  const lot = "kind" in place && place.kind === "lot" ? lotOf(parking ?? null, place) : undefined;
  /** A room, or a place on a known floor: somewhere the user can say they are standing. */
  const indoors = !("kind" in place) || !!place.floorId;
  return (
    <VStack gap={4}>
      <Header title={spotName(place)} sub={lot?.kinds.length ? "Parking" : spotSub(place)} onClose={actions.clearPlace} share={placeQuery(place)} />
      <PlaceFacts place={place} />
      <HStack gap={2} wrap="wrap">
        <Button size={size} label={onBack ? "Route here instead" : "Directions"} variant="primary" icon={<Navigation size={16} />} onClick={onDirections} />
        {onPark && parking && !("kind" in place && place.kind === "lot") && <Button size={size} label="Parking" icon={<SquareParking size={16} />} onClick={onPark} />}
        {indoors && <Button size={size} label="I'm here" tooltip="Set your position and floor to this place" icon={<MapPinCheck size={16} />} onClick={() => actions.imHere(place)} />}
        {onAdd && <Button size={size} label="Add stop" icon={<Plus size={16} />} onClick={onAdd} />}
        {onBack && <Button size={size} label="Back to route" onClick={onBack} />}
      </HStack>
      {!("kind" in place) && <RoomDetails room={place} />}
      {!("kind" in place) && <BookSection room={place} />}
      {lot && <LotFacts lot={lot} p={parking!} />}
    </VStack>
  );
}

/** A search pinned all at once (Show all on map): its pins take clicks like tags; every spot listed too, nearest first. */
function ShownPanel({ shown: { q, spots } }: { shown: NonNullable<UIState["shown"]> }) {
  return (
    <VStack gap={2}>
      <Header title={`“${q}” on map`} sub={`${spots.length} found · tap a pin, or a number to zoom in`} onClose={actions.clearShown} />
      <VStack isScrollable className="ui-results">
        <List density="compact">
          {spots.map((x) => <SpotItem key={spotKey(x)} r={x} onPick={() => actions.pickRoom(x)} />)}
        </List>
      </VStack>
    </VStack>
  );
}

/** Picks the start of a route to `to`; with `stop`, one more stop of the route there (no "near you": a stop is not where you are). */
function DirectionsPanel({ to, onBack, onStart, stop }: { to: Spot; onBack: () => void; onStart: (from: Spot) => void; stop?: boolean }) {
  const [q, setQ] = useState("");
  // deferred like the search bar's: the field updates at once, the list when React has time
  const dq = useDeferredValue(q), ds = useDeferredValue(useSyncExternalStore(ui.subscribe, ui.get));
  const rooms = useMemo(() => (norm(dq) ? actions.search(dq, true).filter(isSpot) : []), [dq, ds]);
  // worked out once on open, so a new fix does not reorder the list under the user's finger
  const [near, setNear] = useState<Spot[]>([]);
  const [here] = useState(actions.here);
  useEffect(() => (stop ? undefined : (setNear(actions.nearYou()), actions.clearNear)), []);
  const fixed = ui.get().gps.fixed;
  return (
    <VStack gap={3}>
      <Header title={stop ? "Add stop" : "Directions"} sub={`${stop ? "On the way to" : "To"} ${spotName(to)}${"kind" in to ? "" : `, ${to.bName}`}`} back={onBack} />
      <TextInput size={size} label={stop ? "Stop" : "Start"} type="search" startIcon="search" hasClear hasAutoFocus={!touch}
        placeholder={stop ? "Room or place to stop at, e.g. AD 100A" : "Room or place you start from, e.g. AD 100A"} value={q} onChange={setQ} />
      {norm(q) && (
        <VStack isScrollable className="ui-results">
          {nothingMatches(q, dq, rooms.length) ? <Text color="secondary">Nothing matches “{q}”.</Text>
            : <List density="compact">{rooms.map((r) => <SpotItem key={spotKey(r)} r={r} onPick={() => onStart(r)} />)}</List>}
        </VStack>
      )}
      {!norm(q) && !stop && here && <List density="compact"><SpotItem r={here} onPick={() => onStart(here)} /></List>}
      {!norm(q) && near.length > 0 && (
        <VStack gap={1}>
          <Text color="secondary">Near you: pick the room whose number you can see on a door.</Text>
          <List density="compact">{near.map((r) => <SpotItem key={spotKey(r)} r={r} onPick={() => onStart(r)} />)}</List>
        </VStack>
      )}
      {!norm(q) && !stop && !near.length && fixed && <Text color="secondary">Not sure where you are? Type the room number on the nearest door.</Text>}
    </VStack>
  );
}

function FloorSwitcher({ b, floor, insets }: { b: NonNullable<UIState["building"]>; floor: string | null; insets: UIState["insets"] | null }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector('[aria-pressed="true"], [aria-checked="true"]')?.scrollIntoView({ block: "nearest" });
  }, [floor]);
  // phones: between the search and locate me over the sheet
  const style = insets ? { top: insets.top + 8, maxHeight: Math.max(0, innerHeight - insets.top - insets.bottom - 16 - LOCATE_H) } : undefined;
  return (
    <Card elevation="med" padding={0.5} className="ui-floors" style={style}>
      <VStack isScrollable ref={ref}>
        <ToggleButtonGroup size={size} label={`${b.name} floors`} orientation="vertical" value={floor}
          onChange={(v) => actions.showFloor(typeof v === "string" ? v : null)}>
          {b.floors.map((f) => <ToggleButton key={f.id} value={f.id} label={`Floor ${f.level}`}>{f.level}</ToggleButton>)}
        </ToggleButtonGroup>
      </VStack>
    </Card>
  );
}
