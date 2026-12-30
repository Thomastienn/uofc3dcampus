// Links in the URL, in normal mode too (like ?quality): open a building, floor or place, set the camera, and for screenshots
// and test runs switch things off and hide the overlay.
//   ?b=MS&floor=2        select a building, then a floor by level or id
//   ?place=MS 211        search and pick the first hit, as a user would; a shared place that is no room or building adds its spot and floor,
//                        ?place=Elevator (MS) @40,-12,MS/F03 (placeText.ts)
//   ?from=MS 211&to=ST 140   a route, each end written and found as ?place; to repeated
//                        for more stops, in visiting order; &loop for a round trip. Places only, never route preferences.
//                        A place found by nothing fills the search box with its text (ui.linkMiss).
//   ?find=coffee     a topic's or a search's places pinned and listed (ui/search/ShownPanel.tsx), nearest the map's centre first; &guess where they
//                        are guesses at what the words are for. A search that finds none fills the search box as above.
//   ?reach=MS 211&min=5   the reach map (route/reach/) from a place, written and found as ?place, never a building; &min the minutes on its slider, left out at 10
//   ?meet=<id>       a live meeting (route/meet/): its room holds who is in it and where
//   #cam=x,z,dist,pitch,bearing   the view: ground target (world metres), its distance, the camera's height angle above it
//                        (degrees, 90 looks straight down) and the compass heading it looks along (0 north, 90 east);
//                        pitch and bearing may be left off. Applied after b and place, and again on each hash change.
//                        A link that looks at an angle (pitch under 89) opens the 3D map where the user never picked 2D or 3D: a phone starts in 2D.
//   ?map=3D              the 3D or the flat (2D) map for this load, unsaved, whatever was picked
//   ?numbers             open Campus in numbers (findings/NumbersPanel.tsx, read by ui/App.tsx); =teaching: at its teaching award winners
//   ?year=2010           the campus as a past year (campus/years/): its buildings and counted cars. ?date= sets the season and the hours only
//   ?off=trees,room,shells       switch off layers, label and model kinds (`labels`, `models`: all of them) for this load, unsaved
//   ?shot                hide the loading screen, the overlay and the ?dev log, leaving the map and its tags
import { Vector3, type PerspectiveCamera } from "three";
import type { MapControls } from "three/addons/controls/MapControls.js";
import type { CameraEvent } from "./camera.ts";
import { setYear, THIS_YEAR } from "../campus/years/past.ts";
import { FIRST_YEAR, readYear } from "../campus/years/years.ts";
import { isHall } from "../explore/places.ts";
import { meet } from "../route/meet/live.ts";
import { REACH_MAX, REACH_START, reach } from "../route/reach/live.ts";
import { left, readMeet } from "../route/meet/share.ts";
import { MAX_STOPS } from "../route/tour.ts";
import type { Actions } from "../ui/actions.ts";
import { layerStep } from "../ui/back.ts";
import { searchUsed } from "../ui/search/used.ts";
import { findPlace, placeText, SPOT } from "./placeText.ts";
import { actions, isSpot, ui, type Hit, type Layer, type Spot } from "../ui/store.ts";
import { LABEL_KINDS, type Labels } from "../ui/settings/labels.ts";
import { MODEL_KINDS, type Models } from "../ui/settings/models.ts";

export interface CamView { x: number; z: number; dist: number; pitch: number; bearing: number }
/** The pitch of a look() (camera/topDown.ts offset): up 0.9, back 0.7. */
const PITCH = 52;
const RAD = Math.PI / 180;

/** #cam=x,z,dist[,pitch[,bearing]] from a location hash; null when missing or not numbers. */
export function readCam(hash: string): CamView | null {
  const v = new URLSearchParams(hash.replace(/^#/, "")).get("cam")?.split(",").map(Number) ?? [];
  if (v.length < 3 || v.length > 5 || !v.every(Number.isFinite) || v[2] <= 0) return null;
  const [x, z, dist, pitch = PITCH, bearing = 0] = v;
  return { x, z, dist, pitch, bearing };
}

/** The camera's offset from its target for view v (x east, z south). */
export function camOffset({ dist, pitch, bearing }: CamView): [number, number, number] {
  const h = dist * Math.cos(pitch * RAD);
  return [-h * Math.sin(bearing * RAD), dist * Math.sin(pitch * RAD), h * Math.cos(bearing * RAD)];
}

/** The view of a camera at pos looking at target, rounded for a link: the inverse of camOffset. */
export function viewOf(target: { x: number; z: number }, pos: { x: number; y: number; z: number }, groundY: number): CamView {
  const dx = pos.x - target.x, dy = pos.y - groundY, dz = pos.z - target.z;
  const dist = Math.hypot(dx, dy, dz), r = (n: number) => Math.round(n * 10) / 10;
  return { x: r(target.x), z: r(target.z), dist: r(dist), pitch: r(Math.asin(dy / dist) / RAD), bearing: r(((Math.atan2(-dx, dz) / RAD) + 360) % 360) };
}

export const camHash = (v: CamView) => `#cam=${[v.x, v.z, v.dist, v.pitch, v.bearing].join(",")}`;

/** ?off=a,b: the names in each group, a group's own name meaning all of it; unknown: names in none. */
export function readOff<G extends string>(search: string, groups: Record<G, string[]>) {
  const names = (new URLSearchParams(search).get("off") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const off = Object.fromEntries(Object.entries<string[]>(groups).map(([g, ks]) => [g, ks.filter((k) => names.includes(k) || names.includes(g))])) as Record<G, string[]>;
  const all = Object.entries<string[]>(groups).flatMap(([g, ks]) => [g, ...ks]);
  return { off, unknown: names.filter((n) => !all.includes(n)), valid: all };
}

/** ?floor=: a floor by id (MS/F02), the end of it (F02) or level (02, 2, B1), any case. */
export function findFloor<F extends { id: string; level: string }>(floors: F[], v: string): F | undefined {
  const same = (a: string) => a.toLowerCase() === v.toLowerCase() || (v.trim() !== "" && Number(a) === Number(v));
  return floors.find((f) => same(f.id) || same(f.id.split("/").pop()!) || same(f.level));
}

/** A route link: start, stops in visiting order (the last is the end) and round trip, as search text. */
export interface RouteLink { from: string; to: string[]; loop: boolean }

/** ?from, ?to (repeated, MAX_STOPS at most as on the panel) and ?loop; null without a from and a to. */
export function readRoute(search: string): RouteLink | null {
  const q = new URLSearchParams(search), from = q.get("from")?.trim(), to = q.getAll("to").map((t) => t.trim()).filter(Boolean);
  return from && to.length ? { from, to: to.slice(0, MAX_STOPS), loop: q.has("loop") } : null;
}

/** A link never carries the user's location (decision 4). */
const isHere = (s: Spot) => "kind" in s && s.kind === "here";

/** The query that opens place s; "" for the user's location. */
export const placeQuery = (s: Spot) => (isHere(s) ? "" : `?${new URLSearchParams({ place: placeText(s) })}`);

/** The query that pins what q finds; guess: as guesses at what q is for (UIState.shown). */
export const findQuery = ({ q, guess }: { q: string; guess?: boolean }) => `?${new URLSearchParams({ find: q.trim() })}${guess ? "&guess" : ""}`;

/** The query that opens the reach map from s, `max` minutes shown; "" for the user's location, and for a building's door: its link is the building's. */
export const reachQuery = (s: Spot, max: number) =>
  isHere(s) || ("kind" in s && s.kind === "entrance") ? "" : `?${new URLSearchParams({ reach: placeText(s), ...(max !== REACH_START && { min: `${max}` }) })}`;

/** ?min: the reach map's minutes, whole ones its slider has; else what it starts at. */
export function readMin(search: string): number {
  const n = Number(new URLSearchParams(search).get("min"));
  return Number.isInteger(n) && n >= 1 && n <= REACH_MAX ? n : REACH_START;
}

/** The query that opens route r: its places only, never preferences. A start at the user's location is left out: the
 *  link is then the destination alone (?place). */
export function routeQuery(r: { from: Spot; stops: Spot[]; to: Spot; loop: boolean }): string {
  if (isHere(r.from)) return placeQuery(r.to);
  const q = new URLSearchParams({ from: placeText(r.from) });
  for (const s of r.stops) q.append("to", placeText(s));
  return `?${q}${r.loop ? "&loop" : ""}`;
}

/** A route link's places as ?place finds them (placeText.ts); miss: the first text found by nothing. */
export function findRoute(l: RouteLink, search: Actions["search"]): { from: Hit; to: Hit[] } | { miss: string } {
  const from = findPlace(l.from, search, true);
  if (!from) return { miss: l.from };
  const to: Hit[] = [];
  for (const t of l.to) {
    const h = findPlace(t, search, true);
    if (!h) return { miss: t };
    to.push(h);
  }
  return { from, to };
}

interface Deps {
  camera: PerspectiveCamera;
  controls: MapControls;
  /** Ground height at x, z. */
  y: (x: number, z: number) => number;
  /** cameraModes go(): a link cancels a flight under way. */
  go: (e: CameraEvent) => void;
  redraw: () => void;
  /** camera/topDown.ts open(): 2D or 3D for this load. */
  openMap: (flat: boolean, asked: boolean) => void;
  /** dev/api.ts settled(): the view is drawn and nothing loads. */
  settled: () => Promise<void>;
  dev: boolean;
}

/** Sets ?shot and the #cam listeners now; apply() opens the rest once the buildings are in. */
export function viewLink({ camera, controls, y, go, redraw, settled, openMap, dev }: Deps) {
  const q = new URLSearchParams(location.search), map = q.get("map")?.toUpperCase();
  if (map === "2D" || map === "3D") openMap(map === "2D", true);
  if (q.has("shot")) document.documentElement.classList.add("shot");

  /** The view on screen, as a link's #cam. */
  const camNow = () => camHash(viewOf(controls.target, camera.position, y(controls.target.x, controls.target.z)));

  function setCam(hash = location.hash) {
    const v = readCam(hash);
    if (!v) return false;
    go("input");
    if (v.pitch < 89 && !map) openMap(false, false);
    controls.target.set(v.x, y(v.x, v.z), v.z);
    camera.position.copy(controls.target).add(new Vector3(...camOffset(v)));
    controls.update();
    redraw();
    return true;
  }
  // the ready flag (main.ts) drops until the new view is drawn: test runs go from view to view without a reload
  addEventListener("hashchange", (e) => {
    if (layerStep()) return history.replaceState(history.state, "", e.oldURL); // Back closed a card: its older entry holds an older view, keep the one on screen
    const { dataset } = document.documentElement;
    if (!setCam() || dataset.ready !== "1") return;
    delete dataset.ready;
    void settled().then(() => (dataset.ready = "1"));
  });
  // ?dev: the view is kept in the hash, to copy it
  let t: ReturnType<typeof setTimeout> | undefined;
  if (dev) controls.addEventListener("end", () => {
    clearTimeout(t);
    t = setTimeout(() => history.replaceState(history.state, "", camNow()), 300);
  });

  function switchOff() {
    const s = ui.get();
    const { off, unknown, valid } = readOff(location.search, { layers: Object.keys(s.layers), labels: Object.keys(LABEL_KINDS), models: Object.keys(MODEL_KINDS) });
    if (unknown.length) console.warn(`?off: unknown ${unknown.join(", ")}; valid: ${valid.join(", ")}`);
    for (const l of off.layers) actions.setLayer(l as Layer, false);
    const no = (ks: string[]) => Object.fromEntries(ks.map((k) => [k, false]));
    // ui/settings/apply.ts does not save these while ?off is in the URL
    if (off.labels.length) actions.setLabels({ ...s.labels, ...no(off.labels) } as Labels);
    if (off.models.length) actions.setModels({ ...s.models, ...no(off.models) } as Models);
  }

  /** A link's place found by nothing: the search box opens with its text and says so. */
  const missed = (text: string) => (console.warn(`link: nothing found for "${text}"`), routed(), ui.set({ linkMiss: text.replace(SPOT, "") }));

  /** ?place: search and pick it. */
  function place(text: string) {
    const hit = findPlace(text, actions.search);
    if (!hit) return missed(text);
    return isSpot(hit) ? actions.pickRoom(hit) : actions.selectBuilding(hit.id);
  }

  /** ?find: its places pinned. Guesses need what words mean, which loads once search is used. */
  async function find(text: string) {
    const guess = q.has("guess");
    if (guess && !ui.get().wording) await new Promise<void>((done) => {
      const off = ui.subscribe(() => ui.get().wording && (off(), done()));
      searchUsed();
    });
    const sure = guess ? null : actions.find(text);
    if (sure && !sure.maybe.length && !sure.hits.length) return missed(text); // showAll would pin what matches a part of the words
    actions.showAll(text, guess);
    if (!ui.get().shown?.spots.length) actions.clearShown(), missed(text);
  }

  /** ?reach: from the place, picked first, so its floor shows under the lines and its card is there once they are closed, as in the app. */
  function reachFrom(text: string) {
    const hit = findPlace(text, actions.search);
    if (!hit || !isSpot(hit)) return missed(text); // a building's card has no reach map
    actions.pickRoom(hit);
    go("input"); // or the room is framed again as the panel comes in, over the reach map's view
    reach.setMax(readMin(location.search));
    reach.open(hit);
  }

  /** ?from&to: the route, on the user's own preferences. A building found for an end is left and walked
   *  to by its best way in (ui/actions.ts ends). */
  async function route(l: RouteLink) {
    const found = findRoute(l, actions.search);
    if ("miss" in found) return missed(found.miss);
    const at = await actions.ends(found.from, found.to);
    if ("miss" in at) return missed([l.from, ...l.to][at.miss]);
    const { from, stops } = at;
    void (stops.length === 1 && !l.loop ? actions.route(from, stops[0]) : actions.tour(from, stops, true, l.loop)).then(routed, routed);
  }

  /** ?b and ?floor: the buildings are all they need. */
  function building() {
    const code = q.get("b")?.toUpperCase();
    if (!code) return;
    if (!ui.get().buildings.some((b) => b.id === code)) return console.warn(`?b: no building ${code}`);
    actions.selectBuilding(code);
    const fl = q.get("floor");
    const f = fl && findFloor(ui.get().building?.floors ?? [], fl);
    if (f) actions.showFloor(f.id);
    else if (fl) console.warn(`?floor: ${code} has no floor ${fl}`);
  }
  const whole = ["off", "explore", "shot", "year"].some((k) => q.has(k)) || !!readCam(location.hash);
  const p = q.get("place"), f = q.get("find")?.trim(), w = q.get("reach"), r = readRoute(location.search), m = readMeet(location.search) ?? left();
  let routed = () => {}, late: ReturnType<typeof setTimeout> | undefined;
  /** A route link's route is found, missed, failed or 15 s late: its graphs (2.6 MB) get the line alone. A link that needs the whole campus opens last: no wait. */
  const first = r && !whole ? new Promise<void>((done) => (routed = () => (clearTimeout(late), done()))) : Promise.resolve();
  let opened: Promise<void> | undefined, asked: Promise<void> | undefined;
  /** b and floor at once; ?place, ?find, ?reach and a route once `found` settles (campus/loadSequence.ts: every search source is in or has failed), so
   *  the first hit is the one a full search gives and a miss is final. Opens once, however often it is called. */
  const open = (found: Promise<unknown>) => (opened ??= (async () => {
    if (r && !whole) late = setTimeout(routed, 15_000); // a route or a search source that never comes must not hold the map back for good
    building();
    if (!p && !f && !w && !r && m === null) return;
    await found;
    if (m !== null) meet.join(m);
    if (p) place(p);
    if (w) reachFrom(w);
    if (f) await find(f);
    // not awaited: a stop that is a building is walked to over the nav graphs, and the loading screen does not wait for those
    if (r) (asked = route(r)).catch(routed);
  })().catch((e) => { routed(); throw e; }));

  return {
    /** Save Settings switches: not while ?off is in the URL, as ?quality (ui/settings/graphics.ts). */
    keep: !q.has("off"),
    /** The URL opens a view that needs the whole campus (?off, ?year, ?explore, ?shot, #cam: screenshots and test runs): the
     *  loading screen waits for apply(). Any other link's waits for open() alone (campus/loadSequence.ts). */
    whole,
    camNow,
    /** The view the app had when it reloaded into a new version by itself (offline/offline.ts), once: a reload by hand starts over. Not in the
     *  address, as a #cam there has the loading screen wait for the whole campus. */
    camBack() {
      const { cam, ...state } = history.state ?? {};
      if (cam && setCam(cam)) history.replaceState(state, "");
    },
    /** The loading screen waits for what the link opens too, so campus/loadSequence.ts lifts it after 20 s whatever has come. */
    linked: whole || q.has("b") || !!p || !!f || !!w || !!r || m !== null,
    /** The map past the first view and the 3D buildings are fetched after this (campus/loadSequence.ts). */
    first,
    open,
    /** ?off and ?year, then b, floor, place and a route (open), then #cam over them; resolves once all are applied. */
    async apply(found: Promise<unknown>) {
      if (q.has("off")) switchOff();
      const year = readYear(location.search, THIS_YEAR);
      if (year !== null) await setYear(year);
      else if (q.has("year")) console.warn(`?year: ${FIRST_YEAR} to ${THIS_YEAR - 1} only`);
      await open(found), await asked;
      setCam();
      if (q.has("explore") && !r && ui.get().canExplore) {
        actions.setExplore(true);
        const code = q.get("explore")?.toUpperCase();
        if (isHall(code)) ui.get().explore?.hall(code);
      }
    },
  };
}
