import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { readCard } from "../camera/cardLink";
import type { CardLink } from "../camera/cardLink";
import { findRoute } from "../camera/link";
import type { Listing, Miss, Opened } from "../camera/openCard";
import { SPOT } from "../camera/placeText";
import { backCloses } from "./back";
import { useCameFrom } from "./cameFrom";
import { edited } from "../route/start/edited";
import { keepPlace, scroller, toOpened } from "./card/scroller";
import { Header } from "./Header";
import { LOCATE_H, LocateMe } from "./LocateMe";
import { Apart } from "./later/Apart";
import { useSettled } from "./later/later";
import { PanelGuard } from "./later/PanelGuard";
import { AwardsPanel, BookPanel, BottomSheet, BuildingPanel, ClassesPanel, ClubsPanel, CoursePanel, CoursesPanel, DatesPanel, DegreePanel, DevPanel, DirectionsPanel, DirectoryPanel, EventPanel, EventsPanel, ExplorerHUD, FloorSwitcher, InstallCard, MeetAsk, MeetChip, MeetPanel, NearestPanel, NotesPanel, NoticesPanel, NumbersPanel, OsmNote, OsmPanel, PlacePanel, ProgramsPanel, PulsePanel, ReachPanel, ReportDialog, RoutePanel, SettingsScreen, SheetPanel, ShownPanel, StaffPanel, Switching, WhereToPark, WorkPanel, YearNote } from "./later/parts";
import { subscribe } from "./paced";
import { isSame, leftRaised, sheetStop, type Shows } from "./sheetStop";
import { noteLooked, notePlace, type RouteDone } from "./search/recent/recent";
import { SearchBar } from "./search/SearchBar";
import { actions, hitKey, isSpot, leaveWalk, spotKey, still, ui, walking, type Building, type BuildingRef, type Hit, type Spot, type UIState } from "./store";
import { MAX_STOPS } from "../route/tour";
import { cardOver, meet } from "../route/meet/live";
import { reach } from "../route/reach/live";
import { play } from "../campus/years/play";
import { install } from "../offline/install";
import { OfflineNotice } from "../offline/OfflineNotice";
import type { CourseRef } from "../courses/courses";
import { busy } from "../courses/pulse/live";
import type { OpenDegree } from "../courses/degrees/DegreeHits";
import type { Listed } from "../events/events";
import { NUMBERS } from "../findings/found";
import type { Near } from "../map/places/cards/NearestPanel";
import type { Person } from "../staff/staff";
import { osm } from "../osm/live";
import { report } from "../report/live";
import "./map.css";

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
/** How long the note that something did not open stays (ms). */
const MISSED = 5000;
/** Said of a link whose card did not come. */
const UNOPENED: Miss = { title: "This link did not open", sub: "Check your connection and try again." };

const back = backCloses(window);
let shown = ui.get();
/** The state without each step of a preview (store.ts still); what shows them reads them itself (walkthrough/Steps.tsx useWalk). */
const settled = () => (shown = still(shown, ui.get()));

export function App() {
  const s = useSyncExternalStore(subscribe, settled);
  const narrow = useNarrow();
  const [settings, setSettings] = useState(false);
  /** Something tapped did not come over the network (later/Apart.ts): said for a moment. */
  const [missed, setMissed] = useState(0), miss = (close: () => void) => () => (close(), setMissed((n) => n + 1));
  useEffect(() => { if (missed) { const t = setTimeout(() => setMissed(0), MISSED); return () => clearTimeout(t); } }, [missed]);
  const played = useSyncExternalStore(play.subscribe, () => play.get().status !== "off");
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
  const [near, setNear] = useState<Near | null>(null);
  /** Nearest's start being changed ("From …" in its panel). */
  const [nearFrom, setNearFrom] = useState(false);
  useEffect(() => { if (!near) setNearFrom(false); }, [near]);
  useEffect(() => setSheet(null), [s.place, s.building?.id, !s.route]); // it is for the card it was opened on
  useEffect(() => { if (s.shown) setSheet(null), setDirTo(null), reach.close(); }, [s.shown]); // a topic picked over them wins
  /** A course picked in search: its card shows over whatever is open, until that changes. */
  const [course, setCourse] = useState<CourseRef | null>(null);
  /** An event picked in search, the same way; its Directions are set up over it, and Back returns to it. */
  const [picked, setPicked] = useState<Listed | null>(null), event = dirTo ? null : picked;
  /** Someone of the staff directory picked in search, the same way, or a teacher on a course's card, over it. */
  const [person, setPerson] = useState<Person | null>(null);
  /** How busy campus is, opened from its chip over whatever is open, or from the map mode's legend; a course picked in it shows over it. */
  const { open: pulse, picked: hour } = useSyncExternalStore(busy.subscribe, busy.get), setPulse = busy.show;
  /** A degree picked in search, the same way, and the plan and year shown in it; a course picked in it shows over it. */
  const [degree, setDegree] = useState<OpenDegree | null>(null);
  /** The university's dates, opened the same way, and the kind shown; or its notices; or the student clubs, and what they are searched for; or what's on, an event picked in it showing over it; or the latest notes; or the programs, the awards and what they are searched for, or co-op and internships; or every course, the rooms to book, or the staff directory. */
  const [listing, setDates] = useState<Listing | null>(null), dates = dirTo ? null : listing;
  /** These close when a place or a route opens; Back from it opens them again (cameFrom.ts). */
  const [comeBack, forget] = useCameFrom(s, !!s.route, course || picked || person || pulse || degree || listing || near || parkTo ? { course, picked, person, pulse, hour, degree, listing, near, parkTo } : null,
    (c) => (setCourse(c?.course ?? null), setPicked(c?.picked ?? null), setPerson(c?.person ?? null), setPulse(!!c?.pulse), c?.pulse && busy.pick(c.hour), setDegree(c?.degree ?? null), setDates(c?.listing ?? null), setNear(c?.near ?? null), setParkTo(c?.parkTo ?? null)));
  /** Campus in numbers, opened from More under the search field or its link. After the reset above, which also runs as the overlay mounts. */
  const [numbers, setNumbers] = useState<boolean | "teaching">(false);
  useEffect(() => setNumbers(false), [s.place, s.building?.id, !s.route, s.shown]);
  useEffect(() => { const at = new URLSearchParams(location.search).get(NUMBERS); if (at !== null) setNumbers(at === "teaching" ? at : true); }, []);
  /** The card or list the page's link opens (camera/cardLink.ts), until it is open or something else is; lost: what to say where it opens none. */
  const [due, setDue] = useState(() => readCard(location.search)), dueNow = useRef(due), [lost, setLost] = useState<Miss | null>(null);
  dueNow.current = due;
  useEffect(() => {
    if (due && s.buildings.length) void import("../camera/openCard").then((m) => m.openCard(due)).catch(() => null).then((o) => {
      if (dueNow.current) setDue(null), show(o);
    });
  }, [!s.buildings.length]);
  /** What a card's link opened, over whatever is open; null: its file did not load. */
  const show = (o: Opened | null) => {
    const { course = null, degree = null, event = null, person = null, busy: pulse, list = null, miss = null } = o ?? { miss: UNOPENED };
    setNumbers(false), setDirTo(null), setCourse(course), setDegree(degree), setPicked(event), setPerson(person), setPulse(!!pulse), pulse && busy.pick(pulse.picked), setDates(list), setLost(miss);
  };
  /** A card opened again from Recent; only the last one asked for shows. */
  const askedCard = useRef<CardLink>(null);
  const onCard = (l: CardLink) => {
    askedCard.current = l;
    void import("../camera/openCard").then((m) => m.openCard(l)).catch(() => null).then((o) => {
      if (askedCard.current !== l) return;
      if (o && !o.miss) return show(o);
      onList(null), requestAnimationFrame(() => show(o)); // closing a card takes away what was said before (setLost below)
    });
  };
  // a place opened by any tap; one picked in search is noted already, and one under Directions is the route's
  useEffect(() => { if (s.place && !dirTo)notePlace(s.place, noteLooked); }, [s.place && spotKey(s.place)]);
  const onNumbers = (at: true | "teaching" = true) => (setCourse(null), setPicked(null), setPerson(null), setPulse(false), setDegree(null), setDates(null), setDirTo(null), setNumbers(at));
  const onList = (l: typeof listing) => (setCourse(null), setDegree(null), setNumbers(false), setPicked(null), setPerson(null), setPulse(false), setDirTo(null), setDates(l));
  /** The Events card, from its button among the map's controls or from search. */
  const onEvents = () => (setCourse(null), setDegree(null), setNumbers(false), setPicked(null), setPerson(null), setPulse(false), setDirTo(null), setDates({ events: {} }));
  const onPulse = () => (osm.close(), setCourse(null), setDegree(null), setNumbers(false), setPicked(null), setPerson(null), setDates(null), setPulse(true));
  /** A spot tapped with the OpenStreetMap layer on (osm/layer.ts): what OSM has there shows over whatever is open, until that changes. */
  const mapped = useSyncExternalStore(osm.subscribe, osm.get), spot = mapped.data && mapped.pick;
  useEffect(() => (osm.close(), setLost(null)), [course, picked, person, pulse, degree, dates, numbers, near, dirTo, parkTo, sheet, edit, s.place, s.building?.id, !s.route, s.shown]);

  /** The reach map (route/reach/): its panel stays while buildings and floors are looked at under its lines. */
  const walks = useSyncExternalStore(reach.subscribe, reach.get);
  /** Meet in the middle (route/meet/): under the card of a building or place opened from it, and under a route there. */
  const party = useSyncExternalStore(meet.subscribe, meet.get);
  const [visited, setVisited] = useState<string | null>(null), atMeet = party.on && !!s.building && s.building.id === visited;
  useEffect(() => setVisited((was) => cardOver(was, ui.get())), [s.building]);

  /** A place picked while a route is on: its card shows over the route, to route there instead or go back. */
  const over = s.route && s.place && spotKey(s.place) !== spotKey(s.route.to) ? s.route : null;
  /** The route's walk shows, not its plan. */
  const walk = walking(s);
  // a GPS start is where you were then: route on from where you are now
  const start = (r: NonNullable<UIState["route"]>) => ("kind" in r.from && r.from.kind === "here" ? actions.here() ?? r.from : r.from);
  /** The place as one more stop of the route, where it takes one. */
  const addStop = over && over.stops.length < MAX_STOPS && !over.stops.some((x) => spotKey(x) === spotKey(s.place!))
    ? () => (actions.tour(start(over), [...over.stops, s.place!], over.listed, over.loop), actions.clearPlace()) : undefined;
  /** A route done again from Recent, for as long as its destination is dirTo. from: null for where the user is. n: a new one each time, so its panel starts afresh. */
  const [again, setAgain] = useState<{ to: Spot | Building; from: Hit | null; stops: Hit[]; loop: boolean; listed: boolean; n: number } | null>(null), redo = again?.to === dirTo ? again : null;
  useEffect(() => { if (!dirTo) setAgain(null); }, [dirTo]); // or Directions to the same building later would take its start and stops
  // a place or building picked over Directions opens its card, as anything else found by search does
  useEffect(() => { const at = s.place ?? s.building; if (dirTo && at && hitKey(at) !== hitKey(dirTo)) setDirTo(null); }, [s.place, s.building?.id]);
  /** Directions start it by themselves. Gives the place that is not found any more, else null. */
  const onRoute = (l: RouteDone["route"]) => {
    const found = findRoute({ ...l, from: l.from || l.to[0] }, actions.search);
    if ("miss" in found) return found.miss.replace(SPOT, "");
    onList(null), forget(), actions.clearMap(), actions.clearRoute(); // the map as it was is not to come back over this one
    const end = found.to.at(-1)!;
    isSpot(end) ? actions.pickRoom(end) : actions.selectBuilding(end.id);
    const to = isSpot(end) ? end : ui.get().building!;
    setAgain({ to, from: l.from ? found.from : null, stops: found.to.slice(0, -1), loop: l.loop, listed: l.listed ?? true, n:(again?.n ?? 0) + 1 }), setDirTo(to);
    return null;
  };
  /** Route between two places, a building by its best way in; false when there is no way. Nothing starts if Directions closed meanwhile. */
  const dirNow = useRef(dirTo), editNow = useRef(edit);
  dirNow.current = dirTo;
  editNow.current = edit;
  const setOff = async (from: Spot | BuildingRef, to: Spot | Building) => {
    const at = await actions.ends(from, [...redo?.stops ?? [], to]);
    if ("miss" in at) return false;
    if (dirNow.current !== to) return true;
    void (at.stops.length > 1 || redo?.loop ? actions.tour(at.from, at.stops, redo?.listed ?? true, !!redo?.loop) : actions.route(at.from, at.stops[0]));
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
  /** Closes a card opened from a list or another card, and what is under it; its Back leads there. */
  const leave = () => onList(null);
  /** The Close of a step from a place's or building's card (directions, parking, its sheet): that card goes too. */
  const shut = (step: (v: null) => void) => () => { step(null); if (s.place) actions.clearPlace(); else actions.selectBuilding(null); };
  const wanted = spot ? <OsmPanel pick={spot} data={mapped.data!} />
    : person ? <StaffPanel key={person.url + person.name} person={person} teaches={!!course} onBack={course || dates ? () => setPerson(null) : undefined} onClose={leave} />
    : course ? <CoursePanel course={course} onBack={course.from || pulse || degree || dates ? () => setCourse(course.from ?? null) : undefined} onClose={leave} onOpen={setCourse} onPerson={setPerson} />
    : pulse ? <PulsePanel onClose={() => setPulse(false)} onCourse={(c) => (setDirTo(null), setCourse(c))} />
    : degree ? <DegreePanel key={degree.program.code} open={degree} onOpen={setDegree} onBack={dates ? () => setDegree(null) : undefined} onClose={leave} onCourse={setCourse} />
    : event ? <EventPanel event={event} allFound={s.allFound} onBack={dates ? () => setPicked(null) : undefined} onClose={leave} onOpen={setPicked} onDirections={s.route ? undefined : setDirTo} />
    : dates === "notices" ? <NoticesPanel onClose={() => setDates(null)} />
    : dates === "notes" ? <NotesPanel allFound={s.allFound} onClose={() => setDates(null)} />
    : dates && "work" in dates ? <WorkPanel at={dates} onAt={setDates} onClose={() => setDates(null)} />
    : dates && "mine" in dates ? <ClassesPanel allFound={s.allFound} picked={dates.mine} onPick={(mine) => setDates({ mine })} onClose={() => setDates(null)} onCourse={setCourse} onDirections={s.route ? undefined : setDirTo} />
    : dates && "events" in dates ? <EventsPanel at={dates.events} onAt={(events) => setDates({ events })} allFound={s.allFound} onClose={() => setDates(null)} onOpen={setPicked} />
    : dates && "book" in dates ? <BookPanel find={dates.book} onFind={(book) => setDates({ book })} onClose={() => setDates(null)} />
    : dates && "courses" in dates ? <CoursesPanel at={dates.courses} onAt={(courses) => setDates({ courses })} onCourse={setCourse} onPrograms={(from) => setDates({ programs: { kind: null }, from })} onClose={() => setDates(null)} />
    : dates && "staff" in dates ? <DirectoryPanel at={dates.staff} onAt={(staff) => setDates({ staff })} onPerson={setPerson} onClose={() => setDates(null)} />
    : dates && "club" in dates ? <ClubsPanel at={dates} onAt={setDates} onEvent={setPicked} routed={!!s.route} onClose={() => setDates(null)} />
    : dates && "programs" in dates ? <ProgramsPanel at={dates.programs} onAt={(programs) => setDates({ ...dates, programs })} onDegree={setDegree} onBack={dates.from && (() => setDates({ courses: dates.from! }))} onClose={() => setDates(null)} />
    : dates && "awards" in dates ? <AwardsPanel key={dates.award?.id ?? dates.awards} find={dates.awards} pick={dates.picked} award={dates.award} onDates={() => setDates({ kind: "awards" })} onClose={() => setDates(null)} />
    : dates ? <DatesPanel kind={dates.kind} onKind={(kind) => setDates({ kind })} onClose={() => setDates(null)} />
    : numbers ? <NumbersPanel key={`${numbers}`} teaching={numbers === "teaching"} onClose={() => setNumbers(false)} />
    : lost ? <Header {...lost} onClose={() => setLost(null)} />
    : over ? <PlacePanel place={s.place!} onDirections={() => actions.route(start(over), s.place!)} onAdd={addStop} onBack={actions.clearPlace} onReturn={comeBack} />
    : s.route && edit ? <DirectionsPanel edit={edit} to={s.route.to} onBack={() => setEdit(null)} onStart={editRoute} />
    : s.route ? <RoutePanel s={s} onEdit={setEdit} />
    : dirTo ? <DirectionsPanel key={redo?.n ?? 0} to={dirTo} again={redo} onBack={() => setDirTo(null)} onClose={shut(setDirTo)} onStart={(from) => setOff(from, dirTo)} />
    : near ? <NearestPanel s={s} near={near} onNear={setNear} asking={nearFrom} onAsk={setNearFrom} onClose={() => setNear(null)} onPick={(from, to) => void actions.route(from, to)} />
    : parkTo && s.parking ? <WhereToPark to={parkTo} s={s} onBack={() => setParkTo(null)} onClose={shut(setParkTo)} onPick={(lot, end) => void actions.route(lot, end)} />
    : sheet ? <SheetPanel s={s} to={sheet} onBack={() => setSheet(null)} onClose={shut(setSheet)} />
    : walks.from ? <ReachPanel s={s} r={walks} from={walks.from} />
    : s.place ? <PlacePanel key={spotKey(s.place)} place={s.place} parking={s.parking} onDirections={() => setDirTo(s.place)} onPark={() => setParkTo(s.place)} onSheet={() => setSheet(s.place)} onReturn={comeBack} />
    : s.shown ? <ShownPanel key={s.shown.q} shown={s.shown} onReturn={comeBack} />
    : party.on && (party.id || !party.ask) && !atMeet ? <MeetPanel m={party} /> // before there is a meeting, its question stands alone
    : s.building ? <BuildingPanel key={s.building.id} b={s.building} facts={s.facts} narrow={narrow}
      onDirections={() => setDirTo(s.building)} onPark={s.parking ? () => setParkTo(s.building) : undefined} onSheet={() => setSheet(s.building)} onCourse={setCourse} onReturn={comeBack} />
    : null;
  const returns = comeBack && (wanted?.type === PlacePanel || wanted?.type === ShownPanel || wanted?.type === BuildingPanel);
  // a panel opens once its code is in, with all it shows: opened empty, the card or sheet would jump to its size
  const cardIn = useSettled(wanted?.type), sheetIn = useSettled(narrow && wanted ? BottomSheet : null), panel = cardIn && sheetIn ? wanted : null;
  const searchRef = useRef<HTMLDivElement>(null), panelRef = useRef<HTMLDivElement>(null);
  /** What the sheet shows: a new one opens at its own height again. The walk is one too, so a raised route card gives the map back. */
  const [lowered, setLowered] = useState(0); // counted up to put a raised sheet back down
  const shows: Shows = [panel?.type, person, course && `${course.subject} ${course.number}`, degree?.program, s.place, s.building?.id, walk], card = useMemo(() => ({}), [...shows, lowered]);
  // a place or course opened from far down a card starts at its own name; the lists put back their scroll themselves
  useLayoutEffect(() => { if (panel?.type === PlacePanel || panel?.type === BuildingPanel || panel?.type === CoursePanel) scroller(panelRef.current)?.scrollTo(0, 0); }, [card]);
  /** Phones: the sheet's stops (px), 0 for none. `open`: down to the panel's last [data-peek="open"] part, the height it opens at, so
   *  the map stays readable. `fold`: down to its first [data-peek] part (a route's header and summary). */
  const [stops, setStops] = useState({ card, open: 0, fold: 0 });
  const { open, fold } = stops.card === card ? stops : { open: 0, fold: 0 };
  /** The cards left with the sheet raised, which Back raises again. Read before the sheet is measured for the new card, below. */
  const raised = useRef<Shows[]>([]), was = useRef(shows);
  useLayoutEffect(() => {
    raised.current = leftRaised(raised.current, was.current, shows, ui.get().insets.bottom > stops.open + 1);
    was.current = shows;
  }, [card]);
  /** A raised sheet would cover the topics and the results. */
  const onSearch = () => { if (s.insets.bottom > open + 1) setLowered((n) => n + 1); };
  // tell the scene which screen edges the overlay covers, so the camera centres in the rest
  useLayoutEffect(() => {
    const p = panelRef.current, sheet = narrow && panel ? p?.closest<HTMLElement>(".astryx-bottom-sheet") : null;
    const measure = () => {
      // both against the box they sit in, not the screen: an iPhone's keyboard slides the page up, and nothing measures again once it is back
      const search = narrow ? searchRef.current : null;
      const top = search ? search.getBoundingClientRect().bottom - search.closest(".overlay")!.getBoundingClientRect().top : 0;
      // the sheet's top as drawn, so locate me and the camera follow it when folded or dragged; ignore an unpresented (0-height) sheet
      const rect = sheet?.getBoundingClientRect();
      const bottom = rect && rect.height > 0 ? Math.max(0, sheet!.closest("dialog")!.getBoundingClientRect().bottom - rect.top) : 0;
      const insets = { top, bottom, left: !narrow && p ? p.getBoundingClientRect().right + 16 : 0 };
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
  /** Whether the focus is in the card, and under which title. Where another title takes the place of what held it, that takes the focus: a keyboard goes on from there, and a screen reader says it. */
  const focus = useRef({ held: false, title: "" }), holds = { onFocus: () => void (focus.current.held = true), onBlur: () => void (focus.current.held = false), onClick: (e: React.MouseEvent) => (toOpened(e), keepPlace(e)) };
  useEffect(() => {
    const now = panelRef.current?.querySelector<HTMLElement>("h2"), title = now?.textContent ?? "", { held, title: was } = focus.current;
    if (!wanted) focus.current.held = false; // or the next card, opened from the map, would take the focus from it
    if (!now) return;
    focus.current.title = title;
    if (held && title !== was && document.activeElement === document.body) now.focus({ preventScroll: true });
  });
  /** The course on screen, then each it was opened from. */
  const courses: CourseRef[] = [];
  for (let c = course; c; c = c.from ?? null) courses.push(c);
  /** What is open, the top layer first, each with what closes it. */
  const cards: [open: unknown, close: () => void][] = [
    [spot, osm.close], [person, () => setPerson(null)], ...courses.map((c): [unknown, () => void] => [c, () => setCourse(c.from ?? null)]), [pulse,() => setPulse(false)], [degree, () => setDegree(null)], [event, () => setPicked(null)], [dates, () => setDates(null)], [numbers, () => setNumbers(false)], [lost, () => setLost(null)], [over, actions.clearPlace],
    [s.route && edit, () => setEdit(null)], [walk && s.walk?.live && s.walk.playing, leaveWalk], [walk, leaveWalk], [s.route, actions.clearRoute], [dirTo, () => setDirTo(null)],
    [dirTo && picked, () => setPicked(null)], [dirTo && listing, () => setDates(null)], // under their Directions
    [near && nearFrom, () => setNearFrom(false)], [near, () => setNear(null)], [parkTo, () => setParkTo(null)], [sheet, () => setSheet(null)], [walks.from, reach.close], [!over && s.place, actions.clearPlace],
    [s.shown, actions.clearShown], [atMeet, () => actions.selectBuilding(null)], [party.on, meet.close], [s.building, () => actions.selectBuilding(null)],
  ];
  const close = () => cards.find(([open]) => open)?.[1]();
  /** A sheet swiped away: as its Close does. */
  const dismiss = () => (!spot && (person || course || degree || event) ? leave() : close());
  /** While the user shares, something else may cover Meet: a chip says so and leads back (route/meet/MeetChip.tsx). */
  const covered = party.sharing && panel?.type !== MeetPanel;
  const backToMeet = () => (forget(), actions.clearMap(), cards.slice(0, cards.findIndex(([, close]) => close === meet.close)).forEach(([open, close]) => open && close()));
  const guarded = panel && <PanelGuard of={[card, course, event, person, degree, spot]} onClose={close}>{panel}</PanelGuard>;
  const reporting = useSyncExternalStore(report.subscribe, report.get);
  const layers: typeof cards = [[reporting, report.close], [party.ask, () => meet.setAsk(false)], [s.explore, () => actions.setExplore(false)], [settings, () => setSettings(false)],
    [typed, () => (clearQ.current(), (document.activeElement as HTMLElement | null)?.blur())], [returns, comeBack!], ...cards];
  useEffect(() => {
    const open = layers.filter(([open]) => open).map(([, close]) => close);
    if (open.length) setDue(null); // something is open before the link's card came: that stays
    back.show(open);
  });
  const offered = useSyncExternalStore(install.subscribe, install.offered), offer = offered && narrow && !wanted && !s.building && !typed;
  if (s.explore) return (
    <>
      <div className="ui-ios-top" aria-hidden />
      <Apart when onFail={miss(() => actions.setExplore(false))}><ExplorerHUD game={s.explore} narrow={narrow} /></Apart>
      <Apart when={party.sharing}>{party.sharing && <MeetChip m={party} routed={false} onBack={() => (actions.setExplore(false), backToMeet())} explore />}</Apart>
    </>
  );
  const osmOn = s.layers.osm && s.walk?.view !== "walk", years = s.year !== null || played, floors = !!s.building && (!narrow || (s.walk?.view ?? "map") === "map");

  return (
    <>
      <div className="ui-ios-top" aria-hidden />
      <VStack gap={2} className="ui-left">
        <SearchBar s={s} onTyped={setTyped} onUse={onSearch} clear={clearQ} compact={narrow || !!panel} onSettings={() => setSettings(true)} onNumbers={onNumbers} onTeaching={() => onNumbers("teaching")} onCourse={(c) => (setPulse(false), setDegree(null), setNumbers(false), setPerson(null), setDates(null), setDirTo(null), setCourse(c))}
          onEvent={(e) => (setCourse(null), setDegree(null), setNumbers(false), setPerson(null), setPulse(false), setDates(null), setDirTo(null), setPicked(e))}
          onPerson={(p) => (setCourse(null), setDegree(null), setNumbers(false), setPicked(null), setPulse(false), setDates(null), setDirTo(null), setPerson(p))}
          onPulse={onPulse}
          onDegree={(d) => (setCourse(null), setNumbers(false), setPicked(null), setPerson(null), setPulse(false), setDates(null), setDirTo(null), setDegree(d))}
          onDates={(kind) => (setCourse(null), setDegree(null), setNumbers(false), setPicked(null), setPerson(null), setPulse(false), setDirTo(null), setDates({ kind }))}
          onNotices={() => (setCourse(null), setDegree(null), setNumbers(false), setPicked(null), setPerson(null), setPulse(false), setDirTo(null), setDates("notices"))}
          onNotes={() => (setCourse(null), setDegree(null), setNumbers(false), setPicked(null), setPerson(null), setPulse(false), setDirTo(null), setDates("notes"))}
          onEvents={onEvents} onCard={onCard} onRoute={onRoute}
          onClubs={(club) => onList({ club })} onPrograms={(kind) => onList({ programs: { kind } })} onAwards={(awards) => onList({ awards })} onWork={() => onList({ work: "" })} onMine={() => onList({ mine: "" })} onCourses={() => onList({ courses: { q: "" } })} onBook={() => onList({ book: "" })} onStaff={(q) => onList({ staff: { q } })}
          onNearest={() => (setCourse(null), setDegree(null), setNumbers(false), setPicked(null), setPerson(null), setPulse(false), setDates(null), setDirTo(null), setNear({}))}
          onMeet={() => (setCourse(null), setDegree(null), setNumbers(false), setPicked(null), setPerson(null), setPulse(false), setDates(null), setDirTo(null), setNear(null), setParkTo(null), reach.close(), forget(), actions.clearMap(), meet.start())} rowRef={searchRef} />
        {(s.loading || s.error || missed > 0 || due || (wanted && !panel)) && <Status error={s.error || (missed > 0 && "This did not open. Check your connection and try again.")} loading={s.loading || "Loading…"} />}
        <Apart when={years}>{years && <YearNote s={s} />}</Apart>
        <Apart when={covered}>{covered && <MeetChip m={party} routed={!!s.route} onBack={backToMeet} />}</Apart>
        <OfflineNotice o={s.offline} />
        <Apart when={offer}>{offer && <InstallCard />}</Apart>
        <Apart when={osmOn}>{osmOn && <OsmNote />}</Apart>
        {!narrow && panel && <Card elevation="med" padding={4} className="ui-card"><VStack ref={panelRef} {...holds}>{guarded}</VStack></Card>}
        <Apart when={s.dev}><DevPanel s={s} narrow={narrow} /></Apart>
      </VStack>
      {/* a phone's follow and walk views change floors by themselves; their map view has the list */}
      <Apart when={floors}>{floors && s.building && <FloorSwitcher b={s.building} floor={s.floor} insets={narrow ? s.insets : null} />}</Apart>
      <LocateMe s={s} onEvents={onEvents} onPulse={onPulse} bottom={narrow ? Math.min(s.insets.bottom, Math.max(0, innerHeight - s.insets.top - LOCATE_H - 8)) : null} />
      <Apart when={s.switching !== null}><Switching done={s.switching} /></Apart>
      {narrow && <Apart when={panel} onFail={miss(close)}>
        {/* a route or a meeting closes only from its X: "form" stops a swipe at the peek instead of dropping it
          * openingHeight is ours (patches/), spread as the component's types do not have it */}
        <BottomSheet isOpen={!!panel && !settings} onOpenChange={(o) => !o && dismiss()} label="Details" hasScrim={false} height="hug"
          snapPoints={[open, fold].filter(Boolean).map((h) => `${h}px`)} {...{ openingHeight: open && (raised.current.some((x) => isSame(x, shows)) ? innerHeight : open) }} padding={4}
          purpose={panel?.type === MeetPanel || (s.route && !over && !course && !dates && !numbers && !event && !person && !degree && !spot) ? "form" : "info"}>
          <VStack ref={panelRef} {...holds}>{guarded ?? <Text>Nothing picked</Text>}</VStack>
        </BottomSheet>
      </Apart>}
      <Apart when={settings} onFail={miss(() => setSettings(false))}><SettingsScreen s={s} isOpen={settings} onClose={() => setSettings(false)} narrow={narrow} /></Apart>
      <Apart when={reporting} onFail={miss(report.close)}><ReportDialog /></Apart>
      <Apart when={party.ask} onFail={miss(() => meet.setAsk(false))}><MeetAsk m={party} narrow={narrow} /></Apart>
    </>
  );
}

const Status = ({ error, loading }: { error: string | false; loading: string }) => (
  <Card elevation="low" padding={2} className="ui-status">
    <HStack gap={2} vAlign="center">
      {error ? <Text>{error}</Text> : <><Spinner size="sm" /><Text color="secondary">{loading}</Text></>}
    </HStack>
  </Card>
);
