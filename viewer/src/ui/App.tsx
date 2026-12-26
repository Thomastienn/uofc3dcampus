import { BottomSheet } from "@astryxdesign/core/BottomSheet";
import { Card } from "@astryxdesign/core/Card";
import { Dialog } from "@astryxdesign/core/Dialog";
import { HStack } from "@astryxdesign/core/HStack";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import { ToggleButton, ToggleButtonGroup } from "@astryxdesign/core/ToggleButton";
import { VStack } from "@astryxdesign/core/VStack";
import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { backCloses } from "./back";
import { DirectionsPanel } from "../route/start/DirectionsPanel";
import { edited } from "../route/start/edited";
import { Header, size } from "./Header";
import { LOCATE_H, LocateMe } from "./LocateMe";
import { PanelGuard } from "./PanelGuard";
import { sheetStop } from "./sheetStop";
import { RoutePanel } from "../route/RoutePanel";
import { SearchBar } from "./search/SearchBar";
import { ShownPanel } from "./search/ShownPanel";
import { SettingsScreen } from "./settings/Settings";
import { actions, leavePreview, previewing, spotKey, still, ui, type Building, type BuildingRef, type Spot, type UIState } from "./store";
import { MAX_STOPS } from "../route/tour";
import { cardOver, meet } from "../route/meet/live";
import { MeetAsk } from "../route/meet/MeetAsk";
import { MeetChip } from "../route/meet/MeetChip";
import { MeetPanel } from "../route/meet/MeetPanel";
import { reach } from "../route/reach/live";
import { ReachPanel } from "../route/reach/ReachPanel";
import { OfflineNotice } from "../offline/OfflineUI";
import { DevPanel } from "../dev/DevPanel";
import { BuildingPanel } from "../campus/facts/BuildingPanel";
import { WhereToPark } from "../map/places/parking/ParkingPanel";
import { NearestPanel } from "../map/places/cards/NearestPanel";
import { PlacePanel } from "../map/places/cards/PlacePanel";
import { CoursePanel } from "../courses/CoursePanel";
import type { CourseRef } from "../courses/courses";
import type { OpenDegree } from "../courses/degrees/DegreeHits";
import { DegreePanel } from "../courses/degrees/DegreePanel";
import { PulsePanel } from "../courses/pulse/PulsePanel";
import { DatesPanel } from "../dates/DatesPanel";
import type { Kind } from "../dates/list";
import { NoticesPanel } from "../notices/NoticesPanel";
import { EventPanel } from "../events/EventPanel";
import type { Listed } from "../events/events";
import { NUMBERS, NumbersPanel } from "../findings/NumbersPanel";
import { StaffPanel } from "../staff/StaffPanel";
import type { Person } from "../staff/staff";
import { osm } from "../osm/live";
import { OsmPanel } from "../osm/OsmPanel";
import { OsmNote } from "../osm/OsmSwitch";
import { report } from "../report/live";
import { ReportDialog } from "../report/ReportDialog";
import { ExplorerHUD } from "../explore/controls/ExplorerHUD";
import { YearNote } from "../campus/years/YearSlider";
import "./map.css";

const SheetPanel = lazy(() => import("../route/sheet/SheetPanel"));

/** Printing keeps the answer the screen had: a sheet of paper is wide, and the desktop layout would draw a phone's panel anew, without what was typed in it. */
const media = (q: string) => {
  const m = matchMedia(q), paper = matchMedia("print");
  let was = m.matches;
  const sub = (f: () => void) => (m.addEventListener("change", f), () => m.removeEventListener("change", f));
  return () => useSyncExternalStore(sub, () => (paper.matches ? was : (was = m.matches)));
};
/** Phone layout: bottom sheet instead of the floating card. */
const useNarrow = media("(max-width: 640px)");
/** Room under a stop's last line (px), less than the stack gap there, so the next line stays hidden. */
const FOLD_PAD = 2, OPEN_PAD = 8;

const back = backCloses(window);
let shown = ui.get();
/** The state without each step of a preview (store.ts still); what shows them reads them itself (walkthrough/Steps.tsx useWalk). */
const settled = () => (shown = still(shown, ui.get()));

export function App() {
  const s = useSyncExternalStore(ui.subscribe, settled);
  const narrow = useNarrow();
  const [settings, setSettings] = useState(false);
  /** Whether the search field holds text (its results are open while it does), and how to empty it. The text itself stays in
   *  SearchBar: held here, each typed letter drew the whole overlay again. */
  const [typed, setTyped] = useState(false), clearQ = useRef(() => {});
  /** Directions being set up: the destination, waiting for a start. */
  const [dirTo, setDirTo] = useState<Spot | Building | null>(null);
  /** Another start, or one more stop, being picked for the route on screen ("From …" and Add stop in its panel). */
  const [edit, setEdit] = useState<"start" | "stop" | null>(null);
  useEffect(() => { if (!s.route) setEdit(null); }, [!s.route]);
  /** Car parks being listed for a place (Parking on its card). */
  const [parkTo, setParkTo] = useState<Spot | Building | null>(null);
  /** The place whose directions sheet is open (route/sheet/). */
  const [sheet, setSheet] = useState<Spot | Building | null>(null);
  /** Nearest washroom, water, food and so on being listed (the Nearest chip under the search field). */
  const [near, setNear] = useState(false);
  /** Nearest's start being changed ("From …" in its panel). */
  const [nearFrom, setNearFrom] = useState(false);
  useEffect(() => { if (!near) setNearFrom(false); }, [near]);
  useEffect(() => (setParkTo(null), setSheet(null), setNear(false)), [s.place, s.building?.id, !s.route]); // the lists are for the card they were opened on
  useEffect(() => { if (s.shown) setParkTo(null), setSheet(null), setNear(false), setDirTo(null), reach.close(); }, [s.shown]); // a topic picked over them wins
  /** A course picked in search: its card shows over whatever is open, until that changes. Directions to its study session are set up over it, and Back returns to it. */
  const [opened, setCourse] = useState<CourseRef | null>(null), course = dirTo ? null : opened;
  /** An event picked in search, the same way; its Directions are set up over it, and Back returns to it. */
  const [picked, setPicked] = useState<Listed | null>(null), event = dirTo ? null : picked;
  /** Someone of the staff directory picked in search, the same way; Show on the map closes their card. */
  const [person, setPerson] = useState<Person | null>(null);
  /** How busy campus is, opened from its chip over whatever is open, and the half hour picked in it; a course picked in it shows over it. */
  const [pulse, setPulse] = useState(false), [pulseAt, setPulseAt] = useState<number | null>(null);
  /** A degree picked in search, the same way, and the plan and year shown in it; a course picked in it shows over it, and Directions from that course over both. */
  const [chosen, setDegree] = useState<OpenDegree | null>(null), degree = dirTo ? null : chosen;
  /** The university's dates, opened the same way, and the kind shown; or its notices. */
  const [dates, setDates] = useState<{ kind: Kind | null } | "notices" | null>(null);
  useEffect(() => (setCourse(null), setPicked(null), setPerson(null), setPulse(false), setDegree(null), setDates(null)), [s.place, s.building?.id, !s.route, s.shown]);
  /** Campus in numbers, opened from its chip under the search field, the campus menu or its link. After the reset above, which also runs as the overlay mounts. */
  const [numbers, setNumbers] = useState(false);
  useEffect(() => setNumbers(false), [s.place, s.building?.id, !s.route, s.shown]);
  useEffect(() => { if (new URLSearchParams(location.search).has(NUMBERS)) setNumbers(true); }, []);
  const onNumbers = () => (setCourse(null), setPicked(null), setPerson(null), setPulse(false), setDegree(null), setDates(null), setDirTo(null), setNumbers(true));
  /** A spot tapped with the OpenStreetMap layer on (osm/layer.ts): what OSM has there shows over whatever is open, until that changes. */
  const mapped = useSyncExternalStore(osm.subscribe, osm.get), spot = mapped.data && mapped.pick;
  useEffect(osm.close, [course, picked, person, pulse, degree, dates, numbers, near, dirTo, parkTo, sheet, edit, s.place, s.building?.id, !s.route, s.shown]);

  /** The reach map (route/reach/): its panel stays while buildings and floors are looked at under its lines. */
  const walks = useSyncExternalStore(reach.subscribe, reach.get);
  /** Meet in the middle (route/meet/): under the card of a building or place opened from it, and under a route there. */
  const party = useSyncExternalStore(meet.subscribe, meet.get);
  const [visited, setVisited] = useState<string | null>(null), atMeet = party.on && !!s.building && s.building.id === visited;
  useEffect(() => setVisited((was) => cardOver(was, ui.get())), [s.building]);

  /** A place picked while a route is on: its card shows over the route, to route there instead or go back. */
  const over = s.route && s.place && spotKey(s.place) !== spotKey(s.route.to) ? s.route : null;
  /** The route's preview was opened by its button; a new route, or one more stop, starts without it. */
  const [previewed, setPreviewed] = useState(false), preview = previewing(s, previewed);
  useEffect(() => setPreviewed(false), [!s.route, !!over, edit]);
  // a GPS start is where you were then: route on from where you are now
  const start = (r: NonNullable<UIState["route"]>) => ("kind" in r.from && r.from.kind === "here" ? actions.here() ?? r.from : r.from);
  /** The place as one more stop of the route, where it takes one. */
  const addStop = over && over.stops.length < MAX_STOPS && !over.stops.some((x) => spotKey(x) === spotKey(s.place!))
    ? () => (actions.tour(start(over), [...over.stops, s.place!], over.listed, over.loop), actions.clearPlace()) : undefined;
  /** Route between two places, a building by its best way in; false when there is no way. Nothing starts if Directions closed meanwhile. */
  const dirNow = useRef(dirTo), editNow = useRef(edit);
  dirNow.current = dirTo;
  editNow.current = edit;
  const setOff = async (from: Spot | BuildingRef, to: Spot | Building) => {
    const at = await actions.ends(from, [to]);
    if ("miss" in at) return false;
    if (dirNow.current !== to) return true;
    void actions.route(at.from, at.stops[0]);
    setDirTo(null);
    return true;
  };
  /** The route on screen from another start, or with one more stop, its last; false when there is no way there. Nothing changes if the panel closed meanwhile. */
  const editRoute = async (x: Spot | BuildingRef) => {
    const r = s.route!, at = await (edit === "start" ? actions.ends(x, [r.stops[0]]) : actions.ends(r.to, [x]));
    if ("miss" in at) return false;
    if (editNow.current !== edit) return true;
    const now = ui.get().route;
    const to = now && now.stops === r.stops && edited(edit!, { from: start(now), stops: r.stops }, x, at);
    if (to) void actions.tour(to.from, to.stops, r.listed, r.loop);
    setEdit(null);
    return true;
  };
  const panel = spot ? <OsmPanel pick={spot} data={mapped.data!} />
    : course ? <CoursePanel course={course} onClose={() => setCourse(null)} onOpen={setCourse} onRoom={s.route ? actions.pickRoom : setDirTo} />
    : person ? <StaffPanel key={person.url + person.name} person={person} onClose={() => setPerson(null)} />
    : pulse ? <PulsePanel picked={pulseAt} onPick={setPulseAt} onClose={() => setPulse(false)} onCourse={(c) => (setDirTo(null), setCourse(c))} />
    : degree ? <DegreePanel key={degree.program.code} open={degree} onOpen={setDegree} onClose={() => setDegree(null)} onCourse={setCourse} />
    : dates === "notices" ? <NoticesPanel onClose={() => setDates(null)} />
    : dates ? <DatesPanel kind={dates.kind} onKind={(kind) => setDates({ kind })} onClose={() => setDates(null)} />
    : numbers ? <NumbersPanel onClose={() => setNumbers(false)} />
    : event ? <EventPanel event={event} onClose={() => setPicked(null)} onOpen={setPicked} onDirections={s.route ? undefined : setDirTo} />
    : over ? <PlacePanel place={s.place!} onDirections={() => actions.route(start(over), s.place!)} onAdd={addStop} onBack={actions.clearPlace} />
    : s.route && edit ? <DirectionsPanel edit={edit} to={s.route.to} onBack={() => setEdit(null)} onStart={editRoute} />
    : s.route ? <RoutePanel s={s} narrow={narrow} player={preview} onPreview={() => setPreviewed(true)} onEdit={setEdit} />
    : dirTo ? <DirectionsPanel to={dirTo} onBack={() => setDirTo(null)} onStart={(from) => setOff(from, dirTo)} />
    : near ? <NearestPanel s={s} asking={nearFrom} onAsk={setNearFrom} onClose={() => setNear(false)} onPick={(from, to) => (actions.route(from, to), setNear(false))} />
    : parkTo && s.parking ? <WhereToPark to={parkTo} s={s} onBack={() => setParkTo(null)} onPick={(lot, end) => (actions.route(lot, end), setParkTo(null))} />
    : sheet ? <Suspense fallback={<Header title="Directions sheet" back={() => setSheet(null)} />}><SheetPanel s={s} to={sheet} onBack={() => setSheet(null)} /></Suspense>
    : walks.from ? <ReachPanel s={s} r={walks} from={walks.from} />
    : s.place ? <PlacePanel key={spotKey(s.place)} place={s.place} parking={s.parking} onDirections={() => setDirTo(s.place)} onPark={() => setParkTo(s.place)} onSheet={() => setSheet(s.place)} />
    : s.shown ? <ShownPanel shown={s.shown} />
    : party.on && !atMeet ? <MeetPanel m={party} />
    : s.building ? <BuildingPanel key={s.building.id} b={s.building} facts={s.facts} narrow={narrow}
      onDirections={() => setDirTo(s.building)} onPark={s.parking ? () => setParkTo(s.building) : undefined} onSheet={() => setSheet(s.building)} onFind={setDirTo} onCourse={setCourse} />
    : null;
  const searchRef = useRef<HTMLDivElement>(null), panelRef = useRef<HTMLDivElement>(null);
  /** What the sheet shows: a new one opens at its own height again. A preview is one too, so a raised route card gives the map back. */
  const card = useMemo(() => ({}), [panel?.type, person, degree?.program, s.place, s.building?.id, preview]);
  /** Phones: the sheet's stops (px), 0 for none. `open`: down to the panel's last [data-peek="open"] part, the height it opens at, so
   *  the map stays readable. `fold`: down to its first [data-peek] part (a route's header and summary). */
  const [stops, setStops] = useState({ card, open: 0, fold: 0 });
  const { open, fold } = stops.card === card ? stops : { open: 0, fold: 0 };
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
        ? sheetStop(part.getBoundingClientRect().bottom - p!.getBoundingClientRect().top + parseFloat(getComputedStyle(p!.parentElement!).paddingTop) + pad) : 0);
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
    [spot, osm.close], [course, () => setCourse(null)], [person, () => setPerson(null)], [pulse, () => setPulse(false)], [degree, () => setDegree(null)], [dates, () => setDates(null)], [numbers, () => setNumbers(false)], [event, () => setPicked(null)], [over, actions.clearPlace],
    [s.route && edit, () => setEdit(null)], [preview, () => (setPreviewed(false), leavePreview())], [s.route, actions.clearRoute], [dirTo, () => setDirTo(null)],
    [dirTo && opened, () => setCourse(null)], [dirTo && picked, () => setPicked(null)], [dirTo && chosen, () => setDegree(null)], // under their Directions
    [near && nearFrom, () => setNearFrom(false)], [near, () => setNear(false)], [parkTo, () => setParkTo(null)], [sheet, () => setSheet(null)], [walks.from, reach.close], [!over && s.place, actions.clearPlace],
    [s.shown, actions.clearShown], [atMeet, () => actions.selectBuilding(null)], [party.on, meet.close], [s.building, () => actions.selectBuilding(null)],
  ];
  const close = () => cards.find(([open]) => open)?.[1]();
  /** While the user shares, something else may cover Meet: a chip says so and leads back (route/meet/MeetChip.tsx). */
  const covered = party.sharing && panel?.type !== MeetPanel;
  const backToMeet = () => cards.slice(0, cards.findIndex(([, close]) => close === meet.close)).forEach(([open, close]) => open && close());
  const guarded = panel && <PanelGuard of={[card, course, event, person, degree, spot]} onClose={close}>{panel}</PanelGuard>;
  const reporting = useSyncExternalStore(report.subscribe, report.get);
  const layers: typeof cards = [[reporting, report.close], [party.ask, () => meet.setAsk(false)], [s.explore, () => actions.setExplore(false)], [settings, () => setSettings(false)],
    [typed, () => (clearQ.current(), (document.activeElement as HTMLElement | null)?.blur())], ...cards];
  useEffect(() => back.show(layers.filter(([open]) => open).map(([, close]) => close)));
  if (s.explore) return <><ExplorerHUD game={s.explore} narrow={narrow} />{party.sharing && <MeetChip m={party} routed={false} onBack={() => (actions.setExplore(false), backToMeet())} explore />}</>;

  return (
    <>
      <VStack gap={2} className="ui-left">
        <SearchBar s={s} onTyped={setTyped} clear={clearQ} compact={narrow || !!panel} onSettings={() => setSettings(true)} onNumbers={onNumbers} onCourse={(c) => (setPulse(false), setDegree(null), setNumbers(false), setPerson(null), setDates(null), setDirTo(null), setCourse(c))}
          onEvent={(e) => (setCourse(null), setDegree(null), setNumbers(false), setPerson(null), setPulse(false), setDates(null), setDirTo(null), setPicked(e))}
          onPerson={(p) => (setCourse(null), setDegree(null), setNumbers(false), setPicked(null), setPulse(false), setDates(null), setDirTo(null), setPerson(p))}
          onPulse={() => (setCourse(null), setDegree(null), setNumbers(false), setPicked(null), setPerson(null), setDates(null), setPulseAt(null), setPulse(true))}
          onDegree={(d) => (setCourse(null), setNumbers(false), setPicked(null), setPerson(null), setPulse(false), setDates(null), setDirTo(null), setDegree(d))}
          onDates={(kind) => (setCourse(null), setDegree(null), setNumbers(false), setPicked(null), setPerson(null), setPulse(false), setDirTo(null), setDates({ kind }))}
          onNotices={() => (setCourse(null), setDegree(null), setNumbers(false), setPicked(null), setPerson(null), setPulse(false), setDirTo(null), setDates("notices"))}
          onNearest={() => (setCourse(null), setDegree(null), setNumbers(false), setPicked(null), setPerson(null), setPulse(false), setDates(null), setDirTo(null), setNear(true))}
          onMeet={() => (setCourse(null), setDegree(null), setNumbers(false), setPicked(null), setPerson(null), setPulse(false), setDates(null), setDirTo(null), setNear(false), setParkTo(null), reach.close(), actions.clearPlace(), actions.clearShown(), s.building && actions.selectBuilding(null), meet.start())} rowRef={searchRef} />
        {(s.loading || s.error) && <Status s={s} />}
        <YearNote s={s} />
        {covered && <MeetChip m={party} routed={!!s.route} onBack={backToMeet} />}
        <OfflineNotice o={s.offline} />
        {s.layers.osm && s.walk?.view !== "walk" && <OsmNote />}
        {!narrow && panel && <Card elevation="med" padding={4} className="ui-card"><VStack ref={panelRef}>{guarded}</VStack></Card>}
        {s.dev && <DevPanel s={s} narrow={narrow} />}
      </VStack>
      {s.building && <FloorSwitcher b={s.building} floor={s.floor} insets={narrow ? s.insets : null} />}
      <LocateMe s={s} bottom={narrow ? Math.min(s.insets.bottom, Math.max(0, innerHeight - s.insets.top - LOCATE_H - 8)) : null} />
      {/* a graphics change loads models: a modal over everything, Settings too, until it is done (auto quality waits too, settings/graphics.ts) */}
      <Dialog isOpen={s.switching !== null} onOpenChange={() => {}} purpose="required" width={320} padding={4}>
        <ProgressBar label="Switching graphics…" value={(s.switching ?? 1) * 100} hasValueLabel />
      </Dialog>
      {narrow && (
        // a route or a meeting closes only from its X: "form" stops a swipe at the peek instead of dropping it
        // openingHeight is ours (patches/), spread as the component's types do not have it
        <BottomSheet isOpen={!!panel && !settings} onOpenChange={(o) => !o && close()} label="Details" hasScrim={false} height="hug"
          snapPoints={[open, fold].filter(Boolean).map((h) => `${h}px`)} {...{ openingHeight: open }} padding={4}
          purpose={panel?.type === MeetPanel || (s.route && !over && !course && !dates && !numbers && !event && !person && !degree && !spot) ? "form" : "info"}>
          <VStack ref={panelRef}>{guarded ?? <Text>Nothing picked</Text>}</VStack>
        </BottomSheet>
      )}
      <SettingsScreen s={s} isOpen={settings} onClose={() => setSettings(false)} narrow={narrow} />
      <ReportDialog />
      <MeetAsk m={party} narrow={narrow} />
    </>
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
