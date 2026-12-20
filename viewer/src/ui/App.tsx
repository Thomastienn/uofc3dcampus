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
import { Building2, Bus, CalendarCheck, CalendarClock, CalendarDays, Footprints, Gauge, GraduationCap, MapPinCheck, MapPinned, Navigation, Plus, Settings, SquareParking, Toilet, Utensils, Waypoints } from "lucide-react";
import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { backCloses } from "./back";
import { DirectionsPanel } from "./DirectionsPanel";
import { Header, size } from "./Header";
import { LOCATE_H, LocateMe } from "./LocateMe";
import { RoutePanel } from "./RoutePanel";
import { SettingsScreen } from "./Settings";
import { actions, isSpot, leavePreview, previewing, spotName, ui, type Building, type PoiRef, type Spot, type UIState } from "./store";
import { norm, nothingMatches } from "./results";
import { raises } from "./sheet";
import { placeQuery } from "../camera/link";
import { MAX_STOPS } from "../route/tour";
import { reach } from "../route/reach/live";
import { ReachPanel } from "../route/reach/ReachPanel";
import { OfflineNotice } from "../offline/OfflineUI";
import { OsmDetails } from "../campus/facts/OsmDetails";
import { PlaceFacts, RoomDetails } from "../campus/facts/RoomFacts";
import { PlaceSources } from "../campus/facts/PlaceSources";
import { BookSection } from "../booking/BookSection";
import { BookHits, useBookHits } from "../booking/BookHits";
import { DevPanel } from "../dev/DevPanel";
import { BuildingPanel } from "../campus/facts/BuildingPanel";
import { lotOf } from "../map/places/parking";
import { exactSpot } from "../map/places/poi";
import { LotFacts, WhereToPark } from "../map/places/ParkingPanel";
import { NearestPanel } from "../map/places/NearestPanel";
import { SpotItem, spotKey, spotSub } from "../map/places/SpotItem";
import { CourseHits, useCourses } from "../courses/CourseHits";
import { CoursePanel } from "../courses/CoursePanel";
import type { CourseRef } from "../courses/courses";
import { PulsePanel } from "../courses/pulse/PulsePanel";
import { DateHits, useDateHits } from "../dates/DateHits";
import { DatesPanel } from "../dates/DatesPanel";
import type { Kind } from "../dates/list";
import { EventHits, useEventHits } from "../events/EventHits";
import { EventPanel } from "../events/EventPanel";
import type { Listed } from "../events/events";
import { osm } from "../osm/live";
import { OsmPanel } from "../osm/OsmPanel";
import { OsmNote } from "../osm/OsmSwitch";
import { ExplorerHUD } from "../explore/controls/ExplorerHUD";
import { MAIN } from "../campus/sites";
import { YearNote } from "../campus/years/YearSlider";
import { CampusMenu } from "./CampusMenu";
import "./map.css";

const media = (q: string) => {
  const m = matchMedia(q);
  const sub = (f: () => void) => (m.addEventListener("change", f), () => m.removeEventListener("change", f));
  return () => useSyncExternalStore(sub, () => m.matches);
};
/** Phone layout: bottom sheet instead of the floating card. */
const useNarrow = media("(max-width: 640px)");
/** Room under a stop's last line (px), less than the stack gap there, so the next line stays hidden. */
const FOLD_PAD = 2, OPEN_PAD = 8;

/** Searches offered under the empty, focused search field: they show what search finds, courses and events too. */
const CHIPS: [label: string, q: string, icon: typeof Bus][] = [["Food", "food", Utensils], ["Washrooms", "washroom", Toilet], ["Parking", "parking", SquareParking], ["Events", "events", CalendarDays], ["Courses", "courses", GraduationCap], ["Book a room", "bookable", CalendarCheck]];

const back = backCloses(window);
/** The link's missed text (UIState.linkMiss) last put in the search field: once per link, however often SearchBar mounts. */
let missShown = "";

export function App() {
  const s = useSyncExternalStore(ui.subscribe, ui.get);
  const narrow = useNarrow();
  const [settings, setSettings] = useState(false);
  /** Whether the search field holds text (its results are open while it does), and how to empty it. The text itself stays in
   *  SearchBar: held here, each typed letter drew the whole overlay again. */
  const [typed, setTyped] = useState(false), clearQ = useRef(() => {});
  /** Directions being set up: the destination, waiting for a start. */
  const [dirTo, setDirTo] = useState<Spot | Building | null>(null);
  /** A stop being picked for the route on screen (Add stop in its panel). */
  const [adding, setAdding] = useState(false);
  useEffect(() => { if (!s.route) setAdding(false); }, [!s.route]);
  /** Car parks being listed for a place (Parking on its card). */
  const [parkTo, setParkTo] = useState<Spot | Building | null>(null);
  /** Nearest washroom, water, food and so on being listed (the Nearest chip under the search field). */
  const [near, setNear] = useState(false);
  useEffect(() => (setParkTo(null), setNear(false)), [s.place, s.building?.id, !s.route]); // the lists are for the card they were opened on
  /** A course picked in search: its card shows over whatever is open, until that changes. Directions to its study session are set up over it, and Back returns to it. */
  const [opened, setCourse] = useState<CourseRef | null>(null), course = dirTo ? null : opened;
  /** An event picked in search, the same way; its Directions are set up over it, and Back returns to it. */
  const [picked, setPicked] = useState<Listed | null>(null), event = dirTo ? null : picked;
  /** How busy campus is, opened from its chip over whatever is open, and the half hour picked in it; a course picked in it shows over it. */
  const [pulse, setPulse] = useState(false), [pulseAt, setPulseAt] = useState<number | null>(null);
  /** The university's dates, opened the same way, and the kind shown. */
  const [dates, setDates] = useState<{ kind: Kind | null } | null>(null);
  useEffect(() => (setCourse(null), setPicked(null), setPulse(false), setDates(null)), [s.place, s.building?.id, !s.route, s.shown]);
  /** A spot tapped with the OpenStreetMap layer on (osm/layer.ts): what OSM has there shows over whatever is open, until that changes. */
  const mapped = useSyncExternalStore(osm.subscribe, osm.get), spot = mapped.data && mapped.pick;
  useEffect(osm.close, [course, picked, pulse, dates, near, dirTo, parkTo, adding, s.place, s.building?.id, !s.route, s.shown]);

  /** The reach map (route/reach/): its panel stays while buildings and floors are looked at under its lines. */
  const walks = useSyncExternalStore(reach.subscribe, reach.get);

  /** A place picked while a route is on: its card shows over the route, to route there instead or go back. */
  const over = s.route && s.place && spotKey(s.place) !== spotKey(s.route.to) ? s.route : null;
  /** The route's preview was opened by its button; a new route, or one more stop, starts without it. */
  const [previewed, setPreviewed] = useState(false), preview = previewing(s, previewed);
  useEffect(() => setPreviewed(false), [!s.route, !!over, adding]);
  // a GPS start is where you were then: route on from where you are now
  const start = (r: NonNullable<UIState["route"]>) => ("kind" in r.from && r.from.kind === "here" ? actions.here() ?? r.from : r.from);
  /** The place as one more stop of the route, where it takes one. */
  const addStop = over && over.stops.length < MAX_STOPS && !over.stops.some((x) => spotKey(x) === spotKey(s.place!))
    ? () => (actions.tour(start(over), [...over.stops, s.place!], over.listed, over.loop), actions.clearPlace()) : undefined;
  /** To a building: the walk to its way in nearest the start; with no way there, its card. */
  const setOff = async (from: Spot, to: Spot | Building) => {
    if (!("floors" in to)) actions.route(from, to);
    else {
      const [w] = await actions.walksTo([from], to).catch(() => []);
      if (w) actions.route(from, w.walk.end);
      else actions.selectBuilding(to.id);
    }
    setDirTo(null);
  };
  const panel = spot ? <OsmPanel pick={spot} data={mapped.data!} />
    : course ? <CoursePanel course={course} onClose={() => setCourse(null)} onOpen={setCourse} onRoom={s.route ? actions.pickRoom : setDirTo} />
    : pulse ? <PulsePanel picked={pulseAt} onPick={setPulseAt} onClose={() => setPulse(false)} onCourse={(c) => (setDirTo(null), setCourse(c))} />
    : dates ? <DatesPanel kind={dates.kind} onKind={(kind) => setDates({ kind })} onClose={() => setDates(null)} />
    : event ? <EventPanel event={event} onClose={() => setPicked(null)} onOpen={setPicked} onDirections={s.route ? undefined : setDirTo} />
    : over ? <PlacePanel place={s.place!} onDirections={() => actions.route(start(over), s.place!)} onAdd={addStop} onBack={actions.clearPlace} />
    : s.route && adding ? <DirectionsPanel stop to={s.route.to} onBack={() => setAdding(false)} onStart={(x) => {
        const r = s.route!;
        if (!r.stops.some((y) => spotKey(y) === spotKey(x))) actions.tour(start(r), [...r.stops, x], r.listed, r.loop);
        setAdding(false);
      }} />
    : s.route ? <RoutePanel s={s} narrow={narrow} player={preview} onPreview={() => setPreviewed(true)} onAddStop={() => setAdding(true)} />
    : dirTo ? <DirectionsPanel to={dirTo} onBack={() => setDirTo(null)} onStart={(from) => void setOff(from, dirTo)} />
    : near ? <NearestPanel s={s} onClose={() => setNear(false)} onPick={(from, to) => (actions.route(from, to), setNear(false))} />
    : parkTo && s.parking ? <WhereToPark to={parkTo} s={s} onBack={() => setParkTo(null)} onPick={(lot, end) => (actions.route(lot, end), setParkTo(null))} />
    : walks.from ? <ReachPanel s={s} r={walks} from={walks.from} />
    : s.place ? <PlacePanel key={spotKey(s.place)} place={s.place} parking={s.parking} onDirections={() => setDirTo(s.place)} onPark={() => setParkTo(s.place)} />
    : s.shown ? <ShownPanel shown={s.shown} />
    : s.building ? <BuildingPanel key={s.building.id} b={s.building} facts={s.facts} narrow={narrow}
      onDirections={() => setDirTo(s.building)} onPark={s.parking ? () => setParkTo(s.building) : undefined} onFind={setDirTo} onCourse={setCourse} />
    : null;
  const searchRef = useRef<HTMLDivElement>(null), panelRef = useRef<HTMLDivElement>(null);
  /** What the sheet shows: a new one opens at its own height again. */
  const card = useMemo(() => ({}), [panel?.type, s.place, s.building?.id]);
  /** Phones: the sheet's stops (px), 0 for none. `open`: down to the panel's last [data-peek="open"] part, the height it opens at, so
   *  the map stays readable (BottomSheet always opens at its tallest stop, so that is its height until `grown`: swiped or tapped
   *  up). `fold`: down to its first [data-peek] part (a route's header and summary). */
  const [stops, setStops] = useState({ card, open: 0, fold: 0 });
  const [grown, setGrown] = useState<object | null>(null);
  const { open, fold } = stops.card === card ? stops : { open: 0, fold: 0 }, low = !!open && grown !== card;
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
      // from the panel's own top plus the room above it: the sheet may be scrolled, or still sliding in
      const stop = (part: Element | null | undefined, pad: number) => (rect && rect.height > 0 && part
        ? Math.ceil(part.getBoundingClientRect().bottom - p!.getBoundingClientRect().top + parseFloat(getComputedStyle(p!.parentElement!).paddingTop) + pad) : 0);
      const open = stop(p && [...p.querySelectorAll('[data-peek="open"]')].at(-1), OPEN_PAD), fold = stop(p?.querySelector("[data-peek]"), FOLD_PAD);
      setStops((o) => (o.card === card && o.open === open && o.fold === fold ? o : { card, open, fold }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    for (const el of [searchRef.current, p]) if (el) ro.observe(el);
    // a drag or snap moves the sheet through its inline style, which a ResizeObserver does not see
    const mo = new MutationObserver(measure);
    if (sheet) mo.observe(sheet, { attributes: true, attributeFilter: ["style"] });
    sheet?.addEventListener("transitionend", measure);
    return () => (ro.disconnect(), mo.disconnect(), sheet?.removeEventListener("transitionend", measure));
  }, [narrow, !!panel, !!s.explore, card]);
  /** What is open, the top layer first, each with what closes it. */
  const cards: [open: unknown, close: () => void][] = [
    [spot, osm.close], [course, () => setCourse(null)], [pulse, () => setPulse(false)], [dates, () => setDates(null)], [event, () => setPicked(null)], [over, actions.clearPlace],
    [s.route && adding, () => setAdding(false)], [preview, () => (setPreviewed(false), leavePreview())], [s.route, actions.clearRoute], [dirTo, () => setDirTo(null)],
    [dirTo && opened, () => setCourse(null)], [dirTo && picked, () => setPicked(null)], // under their Directions
    [near, () => setNear(false)], [parkTo, () => setParkTo(null)], [walks.from, reach.close], [!over && s.place, actions.clearPlace],
    [s.shown, actions.clearShown], [s.building, () => actions.selectBuilding(null)],
  ];
  const close = () => cards.find(([open]) => open)?.[1]();
  const layers: typeof cards = [[s.explore, () => actions.setExplore(false)], [settings, () => setSettings(false)],
    [typed, () => (clearQ.current(), (document.activeElement as HTMLElement | null)?.blur())], ...cards];
  useEffect(() => back.show(layers.filter(([open]) => open).map(([, close]) => close)));
  /** The whole card, from a low stop: its content scrolled, its handle tapped (on the click, which else lands on the grown card),
   *  or, at the height it opens at, let go above that (the other stops do this by themselves). */
  const lift = (e: React.UIEvent<HTMLElement>) => {
    const body = panelRef.current, at = e.target as Element;
    if (!open || !body || !e.currentTarget.contains(at)) return; // a popover's events bubble here too
    const on = e.type === "pointerup" ? "release" : e.type === "scroll" ? at.contains(body) && "scroll" : !body.contains(at) && "tap";
    if (!on || !raises(on, innerHeight - open - e.currentTarget.getBoundingClientRect().top, low)) return;
    setGrown(card);
    setStops({ card, open: 0, fold: 0 }); // with no stops the sheet goes to its top; the next measure puts them back
  };
  if (s.explore) return <ExplorerHUD game={s.explore} clock={s.clock} scenery={s.graphics.scenery} narrow={narrow} />;

  return (
    <>
      <VStack gap={2} className="ui-left">
        <SearchBar s={s} onTyped={setTyped} clear={clearQ} compact={narrow || !!panel} onSettings={() => setSettings(true)} onCourse={(c) => (setPulse(false), setDates(null), setDirTo(null), setCourse(c))}
          onEvent={(e) => (setCourse(null), setPulse(false), setDates(null), setDirTo(null), setPicked(e))}
          onPulse={() => (setCourse(null), setPicked(null), setDates(null), setPulseAt(null), setPulse(true))}
          onDates={(kind) => (setCourse(null), setPicked(null), setPulse(false), setDirTo(null), setDates({ kind }))}
          onNearest={() => (setCourse(null), setPicked(null), setPulse(false), setDates(null), setDirTo(null), setNear(true))} rowRef={searchRef} />
        {(s.loading || s.error) && <Status s={s} />}
        {s.year !== null && <YearNote s={s} year={s.year} />}
        <OfflineNotice o={s.offline} />
        {s.layers.osm && s.walk?.view !== "walk" && <OsmNote />}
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
        <BottomSheet isOpen={!!panel && !settings} onOpenChange={(o) => !o && close()} label="Details" hasScrim={false} height={low ? `${open}px` : "hug"}
          snapPoints={[!low && open, fold].filter(Boolean).map((h) => `${h}px`)} padding={4}
          onPointerUp={lift} onClick={lift} onScrollCapture={lift}
          purpose={s.route && !over && !course && !dates && !event && !spot ? "form" : "info"}>
          <VStack ref={panelRef}>{panel ?? <Text>Nothing picked</Text>}</VStack>
        </BottomSheet>
      )}
      <SettingsScreen s={s} isOpen={settings} onClose={() => setSettings(false)} narrow={narrow} />
    </>
  );
}

function SearchBar({ s, onTyped, clear, compact, onSettings, onCourse, onEvent, onPulse, onDates, onNearest, rowRef }: { s: UIState; onTyped: (typed: boolean) => void; clear: React.RefObject<() => void>; compact: boolean; onSettings: () => void; onCourse: (c: CourseRef) => void; onEvent: (e: Listed) => void; onPulse: () => void; onDates: (k: Kind | null) => void; onNearest: () => void; rowRef: React.Ref<HTMLDivElement> }) {
  const row = useRef<HTMLDivElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const pending = useRef("");
  const [q, setQ] = useState("");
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
  const ds = useDeferredValue(s);
  const all = useMemo(() => (norm(dq) ? actions.search(dq) : []), [dq, ds]);
  const courses = useCourses(dq), book = useBookHits(dq), events = useEventHits(dq, s.buildings), dates = useDateHits(dq, s.academic);
  const hits = all.length + courses.hits.length + book.length + events.hits.length + (events.note ? 1 : 0) + (courses.pass ? 1 : 0) + dates.hits.length + (dates.asked ? 1 : 0), spots = all.filter(isSpot).length;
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
  const courseHits = <CourseHits {...courses} onSearch={setQ} onCourse={(c) => (onCourse(c), done())} />;
  const eventHits = <EventHits {...events} onMore={() => setQ(`${q} events`)} onEvent={(e) => (onEvent(e), done())} />;
  const dateHits = <DateHits {...dates} onDates={(k) => (onDates(k), done())} />;
  return (
    <Card elevation="med" padding={2} className={`ui-search${compact ? "" : " ui-overview"}`}>
      <VStack ref={row} onKeyDown={keys} gap={1}>
      <VStack ref={rowRef} gap={2}>
        {!compact && <HStack gap={2} vAlign="center">
          <StackItem size="fill"><CampusMenu current={s.campus} /></StackItem>
          <IconButton size={size} label="Settings" tooltip="Settings" icon={<Settings size={19} />} variant="ghost" onClick={onSettings} />
        </HStack>}
        <HStack gap={1} vAlign="center">
          <StackItem size="fill">
            <TextInput size="lg" label="Search rooms, buildings, places, courses and events" isLabelHidden type="search" startIcon="search" hasClear
              placeholder="Search campus, rooms, courses…" value={q} onChange={setQ} enterKeyHint="search" />
          </StackItem>
          {compact && <IconButton size={size} label="Settings" tooltip="Settings" icon={<Settings size={19} />} variant="ghost" onClick={onSettings} />}
        </HStack>
      </VStack>
      {!n && (
        // shown by CSS while the field has focus; mouse down keeps that focus, so a click lands before they hide
        <HStack gap={1} padding={1} wrap="wrap" className="ui-chips" onMouseDown={(e) => e.preventDefault()}>
          {/* not a search: the nearest by the walk (NearestPanel); the field lets go, so the chips fold away. Hidden on a route: its panel stays over Nearest */}
          {!s.route && <Button size={size} label="Nearby" icon={<Footprints size={16} />} onClick={() => (done(), onNearest())} />}
          {/* the same: how busy campus is through the day (PulsePanel) */}
          {CHIPS.map(([label, to, Icon]) => <Button key={label} size={size} label={label} icon={<Icon size={16} />} onClick={() => setQ(to)} />)}
          {!s.route && <Button size={size} label="Dates" icon={<CalendarClock size={16} />} onClick={() => (done(), onDates(null))} />}
          {!s.route && <Button size={size} label="How busy?" icon={<Gauge size={16} />} onClick={() => (done(), onPulse())} />}
        </HStack>
      )}
      {n && (
        <VStack isScrollable className="ui-results" ref={results}>
          {nothingMatches(q, dq, hits) ? (
            <VStack padding={4}><Text color="secondary">{q === s.linkMiss ? `The link's place “${q}” was not found. It may have been renamed or removed: try another search.` : `Nothing matches “${q}”. For a course, type its code, like CPSC 219.`}</Text></VStack>
          ) : (
            <List density="balanced" edge="flush">
              {dates.asked && dateHits}
              {events.asked && eventHits}
              {courses.first && courseHits}
              {all.map((x) => isSpot(x) ? <SpotItem key={spotKey(x)} r={x} onPick={() => (actions.pickRoom(x), done())} /> : (
                <ListItem key={x.id} label={x.name} description={x.sub} startContent={<Building2 size={18} />}
                  onClick={() => (actions.selectBuilding(x.id), done())} />
              ))}
              <BookHits hits={book} onPick={done} />
              {!courses.first && courseHits}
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
  const { canExplore, campus, drone } = ui.get();
  const lot = "kind" in place && place.kind === "lot" ? lotOf(parking ?? null, place) : undefined;
  return (
    <VStack gap={4}>
      <Header title={spotName(place)} sub={lot?.kinds.length ? "Parking" : spotSub(place)} onClose={actions.clearPlace} share={placeQuery(place)} />
      <VStack gap={4} data-peek="open">
        <HStack gap={1} wrap="wrap" data-peek>
          <Button size={size} label={onBack ? "Route here instead" : "Directions"} variant="primary" icon={<Navigation size={16} />} onClick={onDirections} />
          {!onBack && canExplore && !drone && campus === MAIN && <Button size={size} label="Explore here"
            icon={<Footprints size={16} />} onClick={() => actions.setExplore(true)} />}
          {onPark && parking && !("kind" in place && place.kind === "lot") && <IconButton size={size} label="Parking" tooltip="Find parking" icon={<SquareParking size={18} />} onClick={onPark} />}
          {exactSpot(place) && <Button size={size} label="I'm here" tooltip="Set your position to this place" icon={<MapPinCheck size={16} />} onClick={() => actions.imHere(place)} />}
          {!onBack && !("kind" in place && place.within && !place.floorId) && <Button size={size} label="Reach map" tooltip="See how far you can walk from here" icon={<Waypoints size={16} />} onClick={() => reach.open(place)} />}
          {onAdd && <Button size={size} label="Add stop" icon={<Plus size={16} />} onClick={onAdd} />}
          {onBack && <Button size={size} label="Back to route" onClick={onBack} />}
        </HStack>
        <PlaceFacts place={place} />
      </VStack>
      <OsmDetails place={place} />
      {!("kind" in place) && <RoomDetails room={place} />}
      <BookSection place={place} />
      {lot && <LotFacts lot={lot} p={parking!} />}
      <PlaceSources place={place} />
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
