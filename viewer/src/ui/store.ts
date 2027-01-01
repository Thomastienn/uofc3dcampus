// Bridge between the three.js scene (main.ts and its modules) and the React overlay (App.tsx): the scene side writes state here, main.ts binds the actions;
// React reads the state with useSyncExternalStore and calls the actions. Kept free of three.js and React so either side can import it.

import type { FloorCredit } from "../../../schema/floorplan";
import type { Credit, PointKind } from "../map/places/amenities";
import type { Facts } from "../campus/facts/facts";
import type { MapMode } from "../campus/modes/mapModes.ts";
import type { Parking } from "../map/places/parking/parking";
import type { Holds, PlaceKind, Service, Tip } from "../map/places/places";
import type { Wording } from "../map/places/query/load.ts";
import type { Prefs } from "../route/nav";
import type { RouteOption } from "../route/options.ts";
import type { GroundLine } from "../route/ground.ts";
import type { Step } from "../route/steps.ts";
import type { Way } from "../route/tune/effect.ts";
import type { Stage } from "../route/walkthrough/walk.ts";
import { BEST, type OutdoorMode, type Pace } from "../route/prefs.ts";
import { asked, CLOCK, type Clock, type Season, type Theme } from "../life/clock.ts";
import type { AcademicDates } from "../campus/facts/hours/academic.ts";
import type { NoticesFile } from "../notices/list.ts";
import type { HoursWarning } from "../campus/facts/hours/closed.ts";
import type { Dining } from "../campus/facts/hours/dining.ts";
import type { FoundIndex } from "../findings/found.ts";
import type { OsmFacts } from "../campus/facts/osmFacts.ts";
import type { Graphics, Quality } from "../quality.ts";
import type { Traffic } from "../life/movers/cars/rush.ts";
import type { Explorer } from "../explore/explore";
import type { When } from "../courses/pulse/busy.ts";
import type { Actions } from "./actions.ts";
import { COMFORT, type Comfort } from "./settings/comfort.ts";
import { allLabels, type Labels } from "./settings/labels.ts";
import { PRESETS } from "../quality.ts";
import { allModels, type Models } from "./settings/models.ts";

/** osm: all of OpenStreetMap on campus (osm/). counts: where the City counted people and cars (findings/countLayer.ts). */
export type Layer = "ground" | "walls" | "shells" | "textures" | "graph" | "osm" | "counts";
export type View = "map" | "follow" | "walk";

/** A room as the UI knows it: building code and name, floor id and level, room label. */
export interface RoomRef {
  b: string;
  bName: string;
  f: string;
  level: string;
  room: string;
  /** Shown before building and floor, e.g. "All-gender washroom". */
  note?: string;
  /** A washroom's credit, the `what` of one of UIState.credits; none when no source names the washroom. */
  credit?: string;
  /** The library item its panel opens on, when picked by that item's name (booking/BookHits.tsx), and the day, where one was picked before it. */
  eid?: number;
  day?: string;
}

/** A named place that is not a room (bus stop, station, car park, artwork, sports field, food, shop, residence...), in world metres. */
export interface PoiRef {
  kind: "stop" | "station" | "lot" | "loop" | "closed" | "water" | "elevator" | "here" | "entrance" | "count" | PlaceKind | PointKind; // entrance: a building's way in, where a walk to the building ends
  name: string;
  /** What it is, e.g. "Bus stop 5408 · Routes 9, 20". */
  sub: string;
  x: number;
  z: number;
  /** Indoors: its floor, else outdoors. */
  floorId?: string;
  /** The label of the room it is, when its source names one: its card offers that room's booking (booking/BookSection.tsx). */
  room?: string;
  /** Known only to be somewhere in this building (its id), x and z its centre: a walk there ends at a way in. */
  within?: string;
  /** Where a walker turned back: the nav node they go to first (route/nav.ts Place). */
  first?: string;
  /** The findings' spot it is (findings/spots.ts; a residence's is its model's code), whose card says what they do. */
  spotId?: string;
  /** data/places.json id, for a place from it (its food outlet hours, campus/facts/hours/dining.ts PLACES). */
  placeId?: string;
  /** Where it was read from: the `what` of one of UIState.credits. */
  credit?: string;
  /** How many people it takes, for a room the event centre lets. */
  holds?: Holds;
  /** Something useful about it that most people do not know. */
  tip?: Tip;
  /** What its own page says of using it (scripts/places_su.py). */
  service?: Service;
  /** A walking loop's line, [x, z] (map/places/loops.ts draws it); x and z are a point on it. A closed area's outline too (closedAreas.ts). */
  path?: [number, number][];
}

/** What search finds and what the pin, Directions and routes take. */
export type Spot = RoomRef | PoiRef;
/** A building search finds. */
export interface BuildingHit { id: string; name: string; sub: string }
/** A building by id and name, whoever holds it: search, the selection, a link. */
export type BuildingRef = Pick<BuildingHit, "id" | "name">;
/** What search lists: a building, room or place. */
export type Hit = Spot | BuildingHit;
export const isSpot = (h: Spot | BuildingRef): h is Spot => !("id" in h);
/** "AB 100" for a room, its name for a map place. */
export const spotName = (r: Spot) => ("kind" in r ? r.name : `${r.b} ${r.room}`);

/** Another way offered beside the route (route/options.ts): `i` picks it (chooseRoute).
 *  `through`: the buildings it goes into that are closed when it gets there (a "card" way). */
export interface RouteAlt { i: number; kind: RouteOption["kind"]; meters: number; seconds: number; outside: number; stairs: number; locked: number; unsure: number; emergency: number; through: string[] }

export interface UIState {
  /** Progress while a floor plan renders; "" when idle. */
  loading: string;
  /** Share (0 to 1) of a graphics level change's models loaded, null when none is: while loading the map takes no input. */
  switching: number | null;
  /** Load failure or missing data, shown until the page reloads. */
  error: string;
  buildings: { id: string; name: string }[];
  /** Search finds all it ever will; before that, what it does not find may still be coming. */
  allFound: boolean;
  /** What people need in their own words, and what words mean; null until someone searched and both are in or have failed. */
  wording: Wording | null;
  /** The campus last picked or opened a building on (campus/sites.ts CAMPUSES); the map starts there. */
  campus: string;
  /** Selected building and its floors, top floor first. */
  building: { id: string; name: string; floors: { id: string; level: string; guessedStairs?: true; credits?: FloorCredit[] }[] } | null;
  floor: string | null;
  /** Room or place picked in search or on the map. */
  place: Spot | null;
  /** A link's place (camera/link.ts) that search found nothing for: the search box opens with it; "" for none. */
  linkMiss: string;
  /** A search's spots pinned on the map all at once (Show all on map): its query and its spots, nearest first; guess: they are guesses, as nothing has the query's words; open: only these are pinned, the ones open now; best: the best place to go now first instead (search/studyOrder.ts). */
  shown: { q: string; spots: Spot[]; guess?: boolean; open?: Spot[]; best?: boolean } | null;
  /** `areas`: the notes of the closed construction areas it crosses, as there is no other way.
   *  A found route has its true length, the metres of it outside, the storeys taken by stairs, the doors on it that need a card (`locked`) or that no source shows to be public (`unsure`) in words, the emergency exits it leaves by, and the other ways offered until the walk starts.
   *  `stops`: the places it goes to, in visiting order (`to` is the last); `listed`: that order is the user's, not the shortest; `loop`: then back to `from`. */
  /** By the hours (campus/facts/hours/closed.ts), at leaveAt: `warnings` about buildings it goes into; `shut`: buildings it goes round
   *  as closed when it gets there; `buildings`: the ones it goes through, the destination's last; `passed`: those of them it neither starts nor stops in.
   *  `ground`: what OpenStreetMap (fetched on `groundDay`) says of the walk outside (route/ground.ts).
   *  `steps`: the way in words; `guess`: the doors on it that stand where nothing draws one, in words (route/steps.ts); `short`: it uses the corridor nearest a room no way is mapped to (route/nav.ts).
   *  `stuck`: it still walks a stretch the user said to avoid, as there is no other way (route/nav.ts).
   *  `best`: the way Best takes there, `same` when it is this one (route/tune/effect.ts says how they differ); null when not looked for, as with several stops. */
  route: { busy: boolean; msg: string; from: Spot; to: Spot; stops: Spot[]; listed: boolean; loop: boolean; meters?: number; seconds?: number; outside?: number; stairs?: number; locked?: string; unsure?: string; emergency?: number; ground?: GroundLine[]; groundDay?: string; alts?: RouteAlt[];
    areas?: string[]; warnings?: HoursWarning[]; shut?: string[]; buildings?: string[]; passed?: string[]; stuck?: boolean; steps?: Step[]; guess?: string; short?: boolean; best?: (Way & { same: boolean }) | null } | null;
  /** Buildings the route goes round, as the user picked; forgotten with the route or a new destination (route/tune/around.ts). */
  around: string[];
  /** How routes are priced (route/prefs.ts), saved across reloads; setRoutePrefs re-runs the route. */
  prefs: Prefs;
  /** What the weather did to the route (route/prefs.ts weatherSay), shown in Route options; "" when nothing or set by hand. */
  weatherSay: string;
  /** Paths outside are icy now (life/weather.ts). */
  icy: boolean;
  /** Who sets inside or outside: the weather (or calendar), Fastest, or the user (prefs.ts OutdoorMode, presetPrefs). */
  outdoorMode: OutdoorMode;
  /** Walking pace for the minutes shown and for when a route gets to each building. */
  pace: Pace;
  /** When the user plans to leave (ms since 1970), null for now; see routeClock (campus/facts/hours/spotHours.ts). */
  leaveAt: number | null;
  /** "Show me the way" was pressed: the walk shows, not the plan (walking()). A new route from the user, or none found, starts without it (route/route.ts). */
  going: boolean;
  /** `live`: GPS has put the walker on this route (route/walkthrough/follow.ts), so the walk shows where you are, not the preview player. */
  /** `here`: where the walker is; `cum`: metres along the walk at each node of its path, which `steps` count by. */
  walk: { playing: boolean; s: number; max: number; cum: number[]; speed: number; view: View; here: Stage; walked: number; meters: number; live: boolean } | null;
  drone: boolean;
  canExplore: boolean;
  explore: Explorer | null;
  /** Map seen from straight above (camera/topDown.ts, saved across reloads); false: tilted 3D. */
  topDown: boolean;
  /** The map turns with the phone's compass heading; false once the user drags or turns it or taps the compass. */
  headingUp: boolean;
  /** The map is turned away from north up (camera/topDown.ts): a phone shows its compass button only then. */
  turned: boolean;
  /** What the map is coloured by (campus/modes/); "none": the normal map. */
  mapMode: MapMode;
  /** The past year the map shows (campus/years/past.ts); null: today. */
  year: number | null;
  layers: Record<Layer, boolean>;
  /** Tag categories shown (Settings, saved across reloads). */
  labels: Labels;
  /** Model categories shown (Settings, saved across reloads). */
  models: Models;
  /** The Time of day, Season and Weather picks (life/clock.ts, saved across reloads). */
  clock: Clock;
  /** Label size and the feel of Explore 3D (settings/comfort.ts, saved across reloads). */
  comfort: Comfort;
  /** Light or Dark whatever the hour, Device: as it is set, or Auto: as the scene's clock (life/clock.ts, saved across reloads). */
  theme: Theme;
  explode: number;
  /** The Graphics preset, or custom (quality.ts). */
  quality: Quality;
  /** The Graphics settings in use (settings/graphics.ts, saved across reloads when custom). */
  graphics: Graphics;
  /** This GPU and this site can show Ultra graphics. */
  ultra: boolean;
  /** How many cars drive (life/movers/cars/rush.ts, saved across reloads): auto follows the scene's clock. */
  traffic: Traffic;
  /** ?dev readout: the level in use and the last median frame time; "" until measured. */
  gfx: string;
  /** The GPU the browser draws with (ultra/gpu.ts): Ultra asks first on a weak one, and ?dev shows it, so a software (SwiftShader) run shows. */
  gpu: string;
  /** ?dev in the URL: graph layer, legend and counts. */
  dev: boolean;
  navKey: { label: string; color: string }[];
  navCount: string;
  /** Screen px the overlay covers at each edge; the camera centres its view in the rest. */
  insets: { top: number; bottom: number; left: number };
  /** Locate me: watching, a fix came in, a plain message when the dot cannot show, and the raw fix for the dev readout;
   *  the tracked floor ("ENG · Floor 2?", "" outdoors), and for ?dev the tracker state and the recorder's entry count (null: off). */
  gps: { on: boolean; fixed: boolean; msg: string; raw: string; floor: string; track: string; rec: number | null };
  /** Data sources to credit (amenities.json, places.json, building_info.json, parking.json). */
  credits: Credit[];
  /** Building facts and hours (campus/facts/facts.ts); null until loaded, or when the file is missing. */
  facts: Facts | null;
  /** Food outlet hours from the dining operator (campus/facts/hours/dining.ts); null until loaded, or when the file is missing. */
  dining: Dining | null;
  /** The registrar's academic dates (campus/facts/hours/academic.ts); null until loaded, or when the file is missing. */
  academic: AcademicDates | null;
  /** The university's notices and its newest building hours (notices/list.ts); null until loaded, or when the site has none. */
  notices: NoticesFile | null;
  /** What OpenStreetMap adds to the cards (campus/facts/osmFacts.ts); null until loaded, or when the file is missing. */
  osm: OsmFacts | null;
  /** The map modes made from findings (findings/load.ts); null until first asked for. */
  foundModes: FoundIndex["modes"] | null;
  /** The buildings joined indoors at the clock's hour, a list for each group (route/reach/joinedLayer.ts); null until the Indoor links map mode is first picked. */
  joined: string[][] | null;
  /** What the How busy map mode shows: which half hour, and each building's level then, 0 quiet to 2 busy
   *  (courses/pulse/busyLayer.ts); null until the mode is first picked. */
  busy: { when: When; levels: Record<string, number> } | null;
  /** The university's car parks (map/places/parking/parking.ts); null until loaded, or when the file is missing. */
  parking: Parking | null;
  /** The scene's clock (life/light/daylight.ts): night turns the overlay dark (isDark), the season tints its grays; null season with Sky and seasons off. */
  mood: { night: boolean; season: Season | null };
  /** The live weather in a few words, "−8° · Snow" (life/conditions.ts); "" without it (calendar mode, offline). */
  weather: string;
  /** Offline use (offline/offline.ts): network up, the cache's build ("" before the worker runs),
   *  buildings saved, the bytes on disk of what is saved and of the whole campus (all), wire bytes left for it, its download's share done (null: not running), and why it stopped. */
  offline: { online: boolean; version: string; buildings: number; bytes: number; all: number; left: number; progress: number | null; msg: string };
}

/** The selected building. */
export type Building = NonNullable<UIState["building"]>;

let state: UIState = {
  loading: "",
  switching: null,
  error: "",
  buildings: [],
  allFound: false,
  wording: null,
  campus: "",
  building: null,
  floor: null,
  place: null,
  linkMiss: "",
  shown: null,
  route: null,
  around: [],
  prefs: BEST,
  weatherSay: "",
  icy: false,
  outdoorMode: "weather",
  pace: "normal",
  leaveAt: null,
  going: false,
  walk: null,
  drone: false,
  canExplore: false,
  explore: null,
  topDown: false,
  headingUp: false,
  turned: false,
  mapMode: "none",
  year: null,
  layers: { ground: true, walls: true, shells: true, textures: true, graph: true, osm: false, counts: false },
  labels: allLabels(true),
  models: allModels(true),
  clock: CLOCK,
  theme: "auto",
  comfort: COMFORT,
  explode: 1,
  quality: "auto",
  graphics: PRESETS.high,
  ultra: false,
  traffic: "auto",
  gfx: "",
  gpu: "",
  dev: false,
  navKey: [],
  navCount: "",
  insets: { top: 0, bottom: 0, left: 0 },
  gps: { on: false, fixed: false, msg: "", raw: "", floor: "", track: "", rec: null },
  credits: [],
  facts: null,
  dining: null,
  academic: null,
  notices: null,
  osm: null,
  foundModes: null,
  joined: null,
  busy: null,
  parking: null,
  mood: { night: false, season: null },
  weather: "",
  offline: { online: true, version: "", buildings: 0, bytes: 0, all: 0, left: 0, progress: null, msg: "" },
};
const subs = new Set<() => void>();

export const ui = {
  get: () => state,
  set(patch: Partial<UIState>) {
    state = { ...state, ...patch };
    for (const f of subs) f();
  },
  /** The same, telling nobody: for what is read only when something opens, and set while the camera moves (telling React draws
   *  the whole overlay again, in the middle of the move). */
  note(patch: Partial<UIState>) {
    state = { ...state, ...patch };
  },
  subscribe(f: () => void) {
    subs.add(f);
    return () => void subs.delete(f);
  },
};
/** The route's walk shows (route/walkthrough/WalkCard.tsx), and Back leaves it before the route. A preview can also move without the
 *  button (Walk view scroll, keys), and the walk goes away while the route is found again. GPS alone opens nothing: the route may be
 *  planned for later, or from elsewhere and pass by the user. */
export const walking = ({ route, walk: w, going }: Pick<UIState, "route" | "walk" | "going">) =>
  !!route && (w ? going || w.playing || (!w.live && (w.s !== 0 || w.view !== "map")) : going && route.busy);
/** `was` again while the walker only goes on along the route (10 times a second in a preview), else `now`: for all of the
 *  overlay but the few parts that show it (walkthrough/Steps.tsx useWalk). Its start counts, as walking() asks for it. */
export function still(was: UIState, now: UIState): UIState {
  const a = was.walk, b = now.walk, same = <T extends object>(x: T, y: T, but: string[]) => (Object.keys(y) as (keyof T & string)[]).every((k) => x[k] === y[k] || but.includes(k));
  const onward = a === b || (!!a && !!b && (a.s === 0) === (b.s === 0) && same(a, b, ["s", "walked", "here"]));
  return onward && same(was, now, ["walk"]) ? was : now;
}
/** The overlay is dark: as picked, else at the scene's night. */
export const isDark = ({ theme, mood }: Pick<UIState, "theme" | "mood">) => (asked(theme) ?? (mood.night ? "dark" : "light")) === "dark";
/** The building a spot is in, if known: a room's, or a map place's floor or `within`. */
export const buildingOf = (s: Spot) => ("kind" in s ? s.floorId?.split("/")[0] ?? s.within : s.b);
/** One per spot: two help phones in one building stand at its centre, and React never takes away a row whose key another has. */
export const spotKey = (r: Spot) => ("kind" in r ? `${r.kind}/${r.name}/${r.x},${r.z}/${r.floorId ?? ""}${r.spotId ? `/${r.spotId}` : ""}` : `${r.f}/${r.room}`);
/** spotKey for buildings too: a building and the way in a walk to it ends at (route/graphs.ts waysIn) have the same key. */
export const hitKey = (h: Spot | BuildingRef) => {
  const b = !isSpot(h) ? h.id : "kind" in h && h.kind === "entrance" ? buildingOf(h) : null;
  return b ? `in/${b}/${isSpot(h) ? spotName(h) : h.name}` : spotKey(h as Spot);
};
/** More sources to credit, as each data file comes in. */
export const addCredits = (c: Credit[]) => ui.set({ credits: [...ui.get().credits, ...c] });

/** Set by main.ts before the overlay mounts. */
export let actions: Actions;
export const bind = (a: Actions) => void (actions = a);
/** From the route's plan to its walk. On the 2D map it starts close on the walker: with the whole route in view, a phone's rooms are too
 *  small to walk by. */
export function openWalk() {
  if (!walking(state) && state.topDown) actions.setView("follow");
  ui.set({ going: true });
}
/** Back to the route's plan, a preview at its start. Played over a GPS walk, the preview only stops: the next fix puts the walker back. */
export function leaveWalk() {
  const live = state.walk?.live, over = live && state.walk!.playing;
  actions.setPlaying(false);
  if (over) return;
  ui.set({ going: false });
  actions.setView("map"); // before the start: Follow would pick its floor
  if (!live) actions.scrub(0);
}
/** Location is off, the route stays: its walk goes on as a preview from there, and Locate me goes on with it. The plan stays too, its walk
 *  back at the start, as a preview part of the way along would open over it. */
export function gpsOff() {
  if (!state.walk?.live) return;
  if (!walking(state)) actions.scrub(0);
  ui.set({ walk: { ...state.walk!, live: false } });
}
