// What the overlay (and the links, camera/link.ts) asks of the scene. main.ts makes them and binds them to store.ts `actions`.
import type { MapMode } from "../campus/modes/mapModes.ts";
import type { Clock, Theme } from "../life/clock.ts";
import type { Traffic } from "../life/movers/cars/rush.ts";
import type { Graphics, Quality } from "../quality.ts";
import type { Prefs } from "../route/nav";
import type { OutdoorMode, Pace } from "../route/prefs.ts";
import type { OnTheWay } from "../route/stops/search.ts";
import type { Sheet } from "../route/sheet/ways.ts";
import type { NearKind } from "../map/places/query/pool";
import type { Results } from "../search";
import type { Comfort } from "./settings/comfort.ts";
import type { Labels } from "./settings/labels.ts";
import type { Models } from "./settings/models.ts";
import type { Building, BuildingRef, Hit, Layer, Spot, View } from "./store.ts";

export interface Actions {
  /** spotsOnly: no buildings; best: only the hits matching as well as the first. */
  search(q: string, spotsOnly?: boolean, best?: boolean): Hit[];
  /** search, and what q may be for besides, by its phrase (search.ts): for a list someone picks from. */
  find(q: string): Results;
  /** When find has nothing: what q may be for, with typos also as if a word is misspelled, or else, with loose, what matches the most of its words. */
  guess(q: string, loose: boolean, typos: boolean): Results;
  /** What such a list shows for q, a guess too. */
  closest(q: string, spotsOnly?: boolean, best?: boolean): Hit[];
  pickRoom(r: Spot): void;
  /** Pin the best-matching rooms and places of the search for q on the map at once (map/places/shown.ts). guess: they are guesses at what q is for. */
  showAll(q: string, guess?: boolean): void;
  /** Pin only these of the shown spots, the ones open now; null: all of them again. */
  showOpen(open: Spot[] | null): void;
  /** The shown spots again, listed from where the user is now, in this order: the best place to go now first. */
  showBest(spots: Spot[]): void;
  clearShown(): void;
  /** The user is about to ask for a route: fetch and make what the first one needs, while they pick its start. */
  readyRoutes(): void;
  /** Resolves once the route is found, or found to have no way. */
  route(from: Spot, to: Spot): Promise<void>;
  /** `from` by the walk from each to `to` on the user's route preferences, nearest first (route/nav.ts nearest); those with no way there are left out.
   *  `to` a building: the walk to its way in nearest each; `end` is where that walk ends, to route there. */
  walksTo<T extends Spot>(from: T[], to: Spot | Building): Promise<{ place: T; walk: { meters: number; seconds: number; end: Spot } }[]>;
  /** The walk between two buildings on a day not known, when none counts as closed; null when there is no way. */
  walkBetween(a: BuildingRef, b: BuildingRef): Promise<{ meters: number; seconds: number } | null>;
  /** A few starts to offer for a route to `to` before anything is typed (route/start/suggest.ts). */
  starts(to: Spot | BuildingRef): Promise<Hit[]>;
  /** Where a route from `from` through `stops` starts and stops: at a building, its way in with the least walk (route/walks.ts), else the
   *  place itself. `miss`: the first of [from, ...stops] with no way to it, or none out of it. */
  ends(from: Spot | BuildingRef, stops: (Spot | BuildingRef)[]): Promise<{ from: Spot; stops: Spot[] } | { miss: number }>;
  /** The ways to a place from the train, a car park and its door, and their map, for a page to print (route/sheet/). */
  sheet(to: Spot | BuildingRef, stepFree: boolean): Promise<Sheet>;
  /** Every room and place of these kinds (search.ts ofKind), the candidates walksFrom ranks. */
  ofKind(kinds: NearKind[]): Spot[];
  /** The `n` of `to` with the least walk from `from` on the user's route preferences, nearest first (route/nav.ts nearestFew): floors
   *  and stairs count, the straight line does not. `from` a building: from its way in nearest each. `start` and `end` are where
   *  the walk starts and ends (a way in, for a building or a place known only by its building), to route between them. */
  walksFrom<T extends Spot>(from: Spot | BuildingRef, to: T[], n: number): Promise<{ place: T; walk: { meters: number; seconds: number; start: Spot; end: Spot } }[]>;
  /** A route through several stops (at most route/tour.ts MAX_STOPS), or a round trip; `listed`: in this order, else the shortest. */
  tour(from: Spot, stops: Spot[], listed: boolean, loop: boolean): Promise<void>;
  /** The `places` that add least to the walk from `from` through `stops`, each as a stop where it adds least and never after the last
   *  one, with the minutes the route through it will say (route/stops/search.ts). */
  detours: OnTheWay;
  /** The GPS fix as a start (routes snap it to the nearest corridor or walkway); null with no fix or off campus. */
  here(): Spot | null;
  /** Rooms near the GPS fix on your floor, numbered as their pins on the map (map/location/nearRooms.ts); [] when unsure. */
  nearYou(): Spot[];
  /** Where one stands at a search hit, a building's by a way in, in world metres (route/meet/); null when it has none yet. */
  standAt(h: Hit): Promise<{ x: number; z: number; floorId: string } | null>;
  clearNear(): void;
  /** Drops the route: back to the card, the pins and the view it was asked for from (campus/selection/before.ts). */
  clearRoute(): void;
  /** The route ahead is blocked or unsafe: route again from the walker, around the next stretch. */
  avoidAhead(): void;
  /** Save route preferences and pace; a route on screen is found again. */
  setRoutePrefs(prefs: Prefs, pace: Pace, mode?: OutdoorMode): void;
  /** The buildings (ids) the route on screen goes round where there is a way; it is found again. */
  goRound(around: string[]): void;
  /** Plan to leave at a time (ms), or null for now; a route on screen is found again for it. */
  setLeaveAt(at: number | null): void;
  /** Walk another way offered instead (RouteAlt.i), just this once: the preferences stay. */
  chooseRoute(i: number): void;
  /** Closes the place's card; opened over a route or a search's pins, back to them as they were. */
  clearPlace(): void;
  /** The place's card gives way to something opened from elsewhere: nothing under it comes back. */
  dropPlace(): void;
  /** Drops the place, the pins and the building, and closing a route brings none of them back. */
  clearMap(): void;
  selectBuilding(id: string | null): void;
  /** Fly to a campus (campus/sites.ts CAMPUSES) and start there next time. */
  setCampus(c: string): void;
  showFloor(id: string | null): void;
  setLayer(l: Layer, on: boolean): void;
  setLabels(l: Labels): void;
  setModels(m: Models): void;
  setClock(c: Clock): void;
  setTheme(t: Theme): void;
  setComfort(c: Comfort): void;
  /** Every setting of the Settings screen as on a first visit. */
  resetSettings(): void;
  setExplode(v: number): void;
  setDrone(on: boolean): void;
  setExplore(on: boolean, drop?: PointerEvent): void;
  zoom(inward: boolean): void;
  /** 2D (straight down) or 3D (tilted) map. */
  setTopDown(on: boolean): void;
  setMapMode(m: MapMode): void;
  /** Compass: back to north up, or from north up turn the map with the phone. */
  compass(): void;
  /** Turn the map with the phone, or stop and go back to north. */
  turnWithPhone(on: boolean): void;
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
  /** Start GPS (from a tap) and centre on the position; again to recentre, or, once centred, to turn the map with the phone and back to north up. */
  locate(): void;
  /** Stop GPS, the compass and the motion sensors, and all that follows them: the map turning with the phone, the walk along a route, sharing in Meet. */
  locateOff(): void;
  /** Follow the position without moving the map to it (from a tap, for the permission). */
  findMe(): void;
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
