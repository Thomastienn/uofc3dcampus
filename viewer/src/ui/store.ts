// Bridge between the three.js scene (main.ts and its modules) and the React overlay (App.tsx): the scene side writes state here, main.ts binds the actions;
// React reads the state with useSyncExternalStore and calls the actions. Kept free of three.js and React so either side can import it.

import type { Credit, PointKind } from "../map/places/amenities";
import type { Facts } from "../campus/facts/facts";
import type { MapMode } from "../campus/modes/mapModes.ts";
import type { Parking } from "../map/places/parking/parking";
import type { PlaceKind } from "../map/places/places";
import type { Prefs } from "../route/nav";
import type { NearKind } from "../search";
import type { RouteOption } from "../route/options.ts";
import type { GroundLine } from "../route/ground.ts";
import type { Stage } from "../route/walkthrough/walk.ts";
import { BEST, type OutdoorMode, type Pace } from "../route/prefs.ts";
import { sceneDate, type Clock, type Season } from "../life/clock.ts";
import type { AcademicDates } from "../campus/facts/hours/academic.ts";
import { stateAt, type HoursWarning, type OpenState } from "../campus/facts/hours/closed.ts";
import { outletAt, PLACES, type Dining } from "../campus/facts/hours/dining.ts";
import type { OsmFacts } from "../campus/facts/osmFacts.ts";
import { libraryAt, type Live } from "../libraryhours/place.ts";
import type { UnitState } from "../libraryhours/state.ts";
import type { Graphics, Quality } from "../quality.ts";
import type { Traffic } from "../life/movers/cars/rush.ts";
import type { Explorer } from "../explore/explore";
import { allLabels, type Labels } from "./settings/labels.ts";
import { PRESETS } from "../quality.ts";
import { allModels, type Models } from "./settings/models.ts";

/** osm: all of OpenStreetMap on campus (osm/). */
export type Layer = "ground" | "walls" | "shells" | "textures" | "graph" | "osm";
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
  /** The library item its panel opens on, when picked by that item's name (booking/BookHits.tsx). */
  eid?: number;
}

/** A named place that is not a room (bus stop, station, car park, artwork, sports field, food, shop, residence...), in world metres. */
export interface PoiRef {
  kind: "stop" | "station" | "lot" | "loop" | "water" | "microwave" | "here" | "entrance" | PlaceKind | PointKind; // entrance: a building's way in, where a walk to the building ends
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
  /** data/places.json id, for a place from it (its food outlet hours, campus/facts/hours/dining.ts PLACES). */
  placeId?: string;
  /** Where it was read from: the `what` of one of UIState.credits. */
  credit?: string;
  /** A walking loop's line, [x, z] (map/places/loops.ts draws it); x and z are a point on it. */
  path?: [number, number][];
}

/** What search finds and what the pin, Directions and routes take. */
export type Spot = RoomRef | PoiRef;
/** "AB 100" for a room, its name for a map place. */
/** A building search finds. */
export interface BuildingHit { id: string; name: string; sub: string }
/** What search lists: a building, room or place. */
export type Hit = Spot | BuildingHit;
export const isSpot = (h: Hit): h is Spot => !("id" in h);
export const spotName = (r: Spot) => ("kind" in r ? r.name : `${r.b} ${r.room}`);

/** Another way to the same place, e.g. "Warmer": the prefs that find it and what it walks. */
/** Another way offered beside the route (route/options.ts): `i` picks it (chooseRoute). */
/** `through`: the buildings it goes into that are closed when it gets there (a "card" way). */
export interface RouteAlt { i: number; kind: RouteOption["kind"]; meters: number; seconds: number; outside: number; stairs: number; locked: number; emergency: number; through: string[] }

export interface UIState {
  /** Progress while a floor plan renders; "" when idle. */
  loading: string;
  /** Share (0 to 1) of a graphics level change's models loaded, null when none is: while loading the map takes no input. */
  switching: number | null;
  /** Load failure or missing data, shown until the page reloads. */
  error: string;
  buildings: { id: string; name: string }[];
  /** The campus last picked or opened a building on (campus/sites.ts CAMPUSES); the map starts there. */
  campus: string;
  /** Selected building and its floors, top floor first. */
  building: { id: string; name: string; floors: { id: string; level: string }[] } | null;
  floor: string | null;
  /** Room or place picked in search or on the map. */
  place: Spot | null;
  /** A link's place (camera/link.ts) that search found nothing for: the search box opens with it; "" for none. */
  linkMiss: string;
  /** A search's spots pinned on the map all at once (Show all on map): its query and the spots pinned, nearest first. */
  shown: { q: string; spots: Spot[] } | null;
  /** A found route has its true length, the metres of it outside, the storeys taken by stairs, the doors on it that need a card, the emergency exits it leaves by, and the other ways offered until the walk starts.
   *  `stops`: the places it goes to, in visiting order (`to` is the last); `listed`: that order is the user's, not the shortest; `loop`: then back to `from`. */
  /** By the hours (campus/facts/hours/closed.ts), at leaveAt: `warnings` about buildings it goes into; `shut`: buildings it goes round
   *  as closed when it gets there; `buildings`: the ones it goes through, the destination's last.
   *  `ground`: what OpenStreetMap (fetched on `groundDay`) says of the walk outside (route/ground.ts).
   *  `stuck`: it still walks a stretch the user said to avoid, as there is no other way (route/nav.ts stillThrough). */
  route: { busy: boolean; msg: string; from: Spot; to: Spot; stops: Spot[]; listed: boolean; loop: boolean; meters?: number; seconds?: number; outside?: number; stairs?: number; locked?: number; emergency?: number; ground?: GroundLine[]; groundDay?: string; via?: string; alts?: RouteAlt[];
    warnings?: HoursWarning[]; shut?: string[]; buildings?: string[]; stuck?: boolean } | null;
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
  /** When the user plans to leave (ms since 1970), null for now; see routeClock. */
  leaveAt: number | null;
  /** `live`: GPS has put the walker on this route (route/walkthrough/follow.ts), so the panel shows where you are, not the preview player. */
  /** `here`: where the walker is; `next`: the building or floor after it, null once on the last. */
  walk: { playing: boolean; s: number; max: number; speed: number; view: View; here: Stage; next: Stage | null; walked: number; meters: number; live: boolean } | null;
  drone: boolean;
  canExplore: boolean;
  explore: Explorer | null;
  /** Map seen from straight above (camera/topDown.ts, saved across reloads); false: tilted 3D. */
  topDown: boolean;
  /** The map turns with the phone's compass heading; false once the user turns it or taps the compass. */
  headingUp: boolean;
  /** What the map is coloured by (campus/modes/); "none": the normal map. */
  mapMode: MapMode;
  /** The past year the map shows (campus/years/past.ts); null: today. */
  year: number | null;
  layers: Record<Layer, boolean>;
  /** Tag categories shown (Settings, saved across reloads). */
  labels: Labels;
  /** Model categories shown (Settings, saved across reloads). */
  models: Models;
  /** The Time of day and Season picks (life/clock.ts, saved across reloads). */
  clock: Clock;
  explode: number;
  /** The Graphics preset, or custom (quality.ts). */
  quality: Quality;
  /** The Graphics settings in use (stage.ts, saved across reloads when custom). */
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
  /** What OpenStreetMap adds to the cards (campus/facts/osmFacts.ts); null until loaded, or when the file is missing. */
  osm: OsmFacts | null;
  /** The university's car parks (map/places/parking/parking.ts); null until loaded, or when the file is missing. */
  parking: Parking | null;
  /** The scene's clock (life/light/daylight.ts): night turns the overlay dark, the season tints its grays; null season on very low. */
  mood: { night: boolean; season: Season | null };
  /** The live weather in a few words, "−8° · Snow" (life/conditions.ts); "" without it (calendar mode, offline). */
  weather: string;
  /** Offline use (offline/offline.ts): network up, a new build waiting, the cache's build ("" before the worker runs),
   *  buildings saved and their bytes on disk, wire bytes left for the whole campus, its download's share done (null: not running), and why it stopped. */
  offline: { online: boolean; update: boolean; version: string; buildings: number; bytes: number; left: number; progress: number | null; msg: string };
}

/** The selected building. */
export type Building = NonNullable<UIState["building"]>;

export interface Actions {
  /** spotsOnly: no buildings, for a route's start; best: only the hits matching as well as the first. */
  search(q: string, spotsOnly?: boolean, best?: boolean): Hit[];
  pickRoom(r: Spot): void;
  /** Pin the best-matching rooms and places of the search for q on the map at once (map/places/shown.ts). */
  showAll(q: string): void;
  clearShown(): void;
  /** Resolves once the route is found, or found to have no way. */
  route(from: Spot, to: Spot): Promise<void>;
  /** `from` by the walk from each to `to` on the user's route preferences, nearest first (route/nav.ts nearest); those with no way there are left out.
   *  `to` a building: the walk to its way in nearest each; `end` is where that walk ends, to route there. */
  walksTo<T extends Spot>(from: T[], to: Spot | Building): Promise<{ place: T; walk: { meters: number; seconds: number; end: Spot } }[]>;
  /** Every room and place of these kinds (search.ts ofKind), the candidates walksFrom ranks. */
  ofKind(kinds: NearKind[]): Spot[];
  /** The `n` of `to` with the least walk from `from` on the user's route preferences, nearest first (route/nav.ts nearestFew): floors
   *  and stairs count, the straight line does not. `from` a building: from its way in nearest each. `start` and `end` are where
   *  the walk starts and ends (a way in, for a building or a place known only by its building), to route between them. */
  walksFrom<T extends Spot>(from: Spot | Building, to: T[], n: number): Promise<{ place: T; walk: { meters: number; seconds: number; start: Spot; end: Spot } }[]>;
  /** A route through several stops (at most route/tour.ts MAX_STOPS), or a round trip; `listed`: in this order, else the shortest. */
  tour(from: Spot, stops: Spot[], listed: boolean, loop: boolean): Promise<void>;
  /** The GPS fix as a start (routes snap it to the nearest corridor or walkway); null with no fix or off campus. */
  here(): Spot | null;
  /** Rooms near the GPS fix on your floor, numbered as their pins on the map (map/location/nearRooms.ts); [] when unsure. */
  nearYou(): Spot[];
  clearNear(): void;
  clearRoute(): void;
  /** The route ahead is blocked or unsafe: route again from the walker, around the next stretch. */
  avoidAhead(): void;
  /** Save route preferences and pace; a route on screen is found again. */
  setRoutePrefs(prefs: Prefs, pace: Pace, mode?: OutdoorMode): void;
  /** Plan to leave at a time (ms), or null for now; a route on screen is found again for it. */
  setLeaveAt(at: number | null): void;
  /** Walk another way offered instead (RouteAlt.i), just this once: the preferences stay. */
  chooseRoute(i: number): void;
  clearPlace(): void;
  selectBuilding(id: string | null): void;
  /** Fly to a campus (campus/sites.ts CAMPUSES) and start there next time. */
  setCampus(c: string): void;
  showFloor(id: string | null): void;
  setLayer(l: Layer, on: boolean): void;
  setLabels(l: Labels): void;
  setModels(m: Models): void;
  setClock(c: Clock): void;
  setExplode(v: number): void;
  setDrone(on: boolean): void;
  setExplore(on: boolean, drop?: PointerEvent): void;
  zoom(inward: boolean): void;
  /** 2D (straight down) or 3D (tilted) map. */
  setTopDown(on: boolean): void;
  setMapMode(m: MapMode): void;
  /** Compass: back to north up, or from north up turn the map with the phone. */
  compass(): void;
  /** Attach the compass needle SVG element so camera/topDown.ts rotates it directly once per frame. */
  compassNeedle(el: SVGElement | null): void;
  setQuality(q: Quality): void;
  /** Change Graphics settings: the preset they match, else Custom. */
  setGraphics(g: Graphics): void;
  setTraffic(t: Traffic): void;
  setPlaying(on: boolean): void;
  scrub(s: number): void;
  nextSpeed(): void;
  setView(v: View): void;
  /** Start GPS (from a tap) and centre on the position; again to recentre. */
  locate(): void;
  /** "I'm here" on a place with an exact spot (poi.ts exactSpot): the user's position, and floor when known, start there (map/location/floorWatch.ts). */
  imHere(place: Spot): void;
  /** ?dev: start recording GPS, motion and floor tracking, or stop and download it. */
  record(): void;
  /** ?dev: fly to the next bus on the road. */
  nextBus(): void;
  /** ?dev: fly to the next animal out on the lawns. */
  nextAnimal(): void;
  /** ?dev: fly to the sidewalk plow, while snow lies. */
  goToPlow(): void;
}

let state: UIState = {
  loading: "",
  switching: null,
  error: "",
  buildings: [],
  campus: "",
  building: null,
  floor: null,
  place: null,
  linkMiss: "",
  shown: null,
  route: null,
  prefs: BEST,
  weatherSay: "",
  icy: false,
  outdoorMode: "weather",
  pace: "normal",
  leaveAt: null,
  walk: null,
  drone: false,
  canExplore: false,
  explore: null,
  topDown: false,
  headingUp: false,
  mapMode: "none",
  year: null,
  layers: { ground: true, walls: true, shells: true, textures: true, graph: true, osm: false },
  labels: allLabels(true),
  models: allModels(true),
  clock: { time: "auto", season: "auto" },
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
  osm: null,
  parking: null,
  mood: { night: false, season: null },
  weather: "",
  offline: { online: true, update: false, version: "", buildings: 0, bytes: 0, left: 0, progress: null, msg: "" },
};
const subs = new Set<() => void>();

export const ui = {
  get: () => state,
  set(patch: Partial<UIState>) {
    state = { ...state, ...patch };
    for (const f of subs) f();
  },
  subscribe(f: () => void) {
    subs.add(f);
    return () => void subs.delete(f);
  },
};
/** The route's preview is open: its player shows, and Back leaves it before the route. `opened`: by its button. The walk can also move
 *  without the button (Walk view scroll, keys), and goes away while the route is found again. Where GPS has the walker is no preview,
 *  unless one is played over it. */
export const previewing = ({ route, walk: w }: Pick<UIState, "route" | "walk">, opened: boolean) =>
  !!route && (w ? w.playing || (!w.live && (opened || w.s !== 0 || w.view !== "map")) : opened && route.busy);
/** The one clock for what is open: routes, the closed tint, shutters and Nearest. The planned leaveAt, else now (or ?time= / ?date=). */
export const routeClock = () => (ui.get().leaveAt !== null ? new Date(ui.get().leaveAt!) : sceneDate(location.search));
/** A building's hours rows (campus/facts/hours/closed.ts stateAt takes them); undefined until facts load or when it has none. */
export const hoursOf = (b: string) => ui.get().facts?.buildings[b]?.hours;
/** The building a spot is in, if known: a room's, or a map place's floor or `within`. */
export const buildingOf = (s: Spot) => ("kind" in s ? s.floorId?.split("/")[0] ?? s.within : s.b);
/** A spot's food outlet (data/dining.json), if it is one. */
export function outletOf(s: Spot) {
  const id = "kind" in s ? s.placeId : undefined;
  return id ? ui.get().dining?.outlets.find((x) => PLACES[x.location.commerceAttributes.url_key]?.includes(id)) : undefined;
}
/** A spot's hours at `at`: the library's own when it is one of the library's units (libraryhours/map.ts) and its live hours are
 *  in, else its food outlet's (data/dining.json), else its building's, unless that is `inside` (the user is in it already:
 *  leaving is free); unknown outdoors. `label`: a special period that closes the outlet ("Block Week"); `live`: the library read. */
export function openAt(s: Spot, at: Date, inside?: string): OpenState & Partial<UnitState> & { label?: string | null; building?: boolean; live?: Live } {
  const lib = "kind" in s && s.placeId ? libraryAt({ placeId: s.placeId }, at) : undefined;
  if (lib) return lib;
  const o = outletOf(s);
  const own = o && outletAt(o.location.aemAttributes.hoursOfOperation.schedule, at);
  if (own && own.state !== "unknown") return own;
  const b = buildingOf(s);
  return b && b !== inside ? { ...stateAt(hoursOf(b), at), building: true } : { state: "unknown", until: null };
}
/** More sources to credit, as each data file comes in. */
export const addCredits = (c: Credit[]) => ui.set({ credits: [...ui.get().credits, ...c] });

/** Set by main.ts before the overlay mounts. */
export let actions: Actions;
export const bind = (a: Actions) => void (actions = a);
/** Back to the route's summary, at its start. Played over a GPS walk, the preview only stops: the next fix puts the walker back. */
export function leavePreview() {
  actions.setPlaying(false);
  if (state.walk?.live) return;
  actions.setView("map"); // before the start: Follow would pick its floor
  actions.scrub(0);
}
