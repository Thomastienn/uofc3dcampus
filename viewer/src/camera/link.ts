// Links in the URL, in normal mode too (like ?quality): open a building, floor or place, set the camera, and for screenshots
// and test runs switch things off and hide the overlay.
//   ?b=MS&floor=2        select a building, then a floor by level or id
//   ?place=MS 211        search and pick the first hit, as a user would
//   ?from=MS 211&to=ST 140   a route, each end as search text (the first hit); to repeated
//                        for more stops, in visiting order; &loop for a round trip. Places only, never route preferences.
//                        A place found by nothing fills the search box with its text (ui.linkMiss).
//   ?meet=coffee&from=MS&from=ENG 201   meet in the middle (route/meet/share.ts): a kind of place and where each one starts
//   #cam=x,z,dist,pitch,bearing   the view: ground target (world metres), its distance, the camera's height angle above it
//                        (degrees, 90 looks straight down) and the compass heading it looks along (0 north, 90 east);
//                        pitch and bearing may be left off. Applied after b and place, and again on each hash change.
//   ?numbers             open Campus in numbers (findings/NumbersPanel.tsx, read by ui/App.tsx)
//   ?whereami=k3x9qa     play "Where am I?" (explore/game/): the same text gives the same five spots, none gives new ones
//   ?year=2010           the campus as a past year (campus/years/): its buildings and counted cars. ?date= sets the season and the hours only
//   ?off=trees,room,shells       switch off layers, label and model kinds (`labels`, `models`: all of them) for this load, unsaved
//   ?shot                hide the loading screen, the overlay and the ?dev log, leaving the map and its tags
import { Vector3, type PerspectiveCamera } from "three";
import type { MapControls } from "three/addons/controls/MapControls.js";
import type { CameraEvent } from "./camera.ts";
import { setYear, THIS_YEAR } from "../campus/years/past.ts";
import { FIRST_YEAR, readYear } from "../campus/years/years.ts";
import { game } from "../explore/game/live.ts";
import { readSeed } from "../explore/game/rounds.ts";
import { isHall } from "../explore/places.ts";
import { meet } from "../route/meet/live.ts";
import { findStart, readMeet } from "../route/meet/share.ts";
import { MAX_STOPS } from "../route/stops/tour.ts";
import type { Actions } from "../ui/actions.ts";
import { layerStep } from "../ui/back.ts";
import { actions, isSpot, spotName, ui, type Hit, type Layer, type Spot } from "../ui/store.ts";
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
export const placeQuery = (s: Spot) => (isHere(s) ? "" : `?${new URLSearchParams({ place: spotName(s) })}`);

/** The query that opens route r: its places only, never preferences. A start at the user's location is left out: the
 *  link is then the destination alone (?place). */
export function routeQuery(r: { from: Spot; stops: Spot[]; to: Spot; loop: boolean }): string {
  if (isHere(r.from)) return placeQuery(r.to);
  const q = new URLSearchParams({ from: spotName(r.from) });
  for (const s of r.stops) q.append("to", spotName(s));
  return `?${q}${r.loop ? "&loop" : ""}`;
}

/** A route link's places as search finds them, the first hit as ?place does; miss: the first text found by nothing.
 *  shortcut: equal names (every Tim Hortons) find the one nearest the view, not the one shared; add the place's context
 *  to the text if that misleads. */
export function findRoute(l: RouteLink, search: Actions["search"]): { from: Hit; to: Hit[] } | { miss: string } {
  const from = search(l.from)[0];
  if (!from) return { miss: l.from };
  const to: Hit[] = [];
  for (const t of l.to) {
    const h = search(t)[0];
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
  /** dev/api.ts settled(): the view is drawn and nothing loads. */
  settled: () => Promise<void>;
  dev: boolean;
}

/** Sets ?shot and the #cam listeners now; apply() opens the rest once the buildings are in. */
export function viewLink({ camera, controls, y, go, redraw, settled, dev }: Deps) {
  const q = new URLSearchParams(location.search);
  if (q.has("shot")) document.documentElement.classList.add("shot");

  function setCam() {
    const v = readCam(location.hash);
    if (!v) return false;
    go("input");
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
    t = setTimeout(() => {
      const c = controls.target;
      history.replaceState(history.state, "", camHash(viewOf(c, camera.position, y(c.x, c.z))));
    }, 300);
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
  const missed = (text: string) => (console.warn(`link: nothing found for "${text}"`), routed(), ui.set({ linkMiss: text }));

  /** ?place: search and pick the first hit. */
  function place(text: string) {
    const hit = actions.search(text)[0];
    if (!hit) return missed(text);
    return isSpot(hit) ? actions.pickRoom(hit) : actions.selectBuilding(hit.id);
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
  const seed = readSeed(location.search);
  const whole = ["off", "explore", "shot", "year"].some((k) => q.has(k)) || !!readCam(location.hash) || seed !== null;
  const p = q.get("place"), r = readRoute(location.search), m = readMeet(location.search);
  let routed = () => {}, late: ReturnType<typeof setTimeout> | undefined;
  /** A route link's route is found, missed, failed or 15 s late: its graphs (2.6 MB) get the line alone. A link that needs the whole campus opens last: no wait. */
  const first = r && !whole ? new Promise<void>((done) => (routed = () => (clearTimeout(late), done()))) : Promise.resolve();
  let opened: Promise<void> | undefined, asked: Promise<void> | undefined;
  /** b and floor at once; ?place and a route once `found` settles (campus/loadSequence.ts: every search source is in or has failed), so
   *  the first hit is the one a full search gives and a miss is final. Opens once, however often it is called. */
  const open = (found: Promise<unknown>) => (opened ??= (async () => {
    if (r && !whole) late = setTimeout(routed, 15_000); // a route or a search source that never comes must not hold the map back for good
    building();
    if (!p && !r && !m) return;
    await found;
    if (m) {
      const starts = m.from.map((t) => findStart(t, actions.search));
      meet.open({ kind: m.kind, starts: starts.filter((h) => !!h) }); // whoever is found; the search box says who is not
      if (starts.includes(undefined)) missed(m.from[starts.indexOf(undefined)]);
    }
    if (p) place(p);
    // not awaited: a stop that is a building is walked to over the nav graphs, and the loading screen does not wait for those
    if (r) (asked = route(r)).catch(routed);
  })().catch((e) => { routed(); throw e; }));

  return {
    /** Save Settings switches: not while ?off is in the URL, as ?quality (ui/settings/graphics.ts). */
    keep: !q.has("off"),
    /** The URL opens a view that needs the whole campus (?off, ?year, ?explore, ?shot, #cam: screenshots and test runs; ?whereami, which plays in it): the
     *  loading screen waits for apply(). Any other link's waits for open() alone (campus/loadSequence.ts). */
    whole,
    /** The loading screen waits for more than the buildings, so campus/loadSequence.ts lifts it after 20 s whatever has come. */
    linked: whole || !!p || !!r || !!m,
    /** The map and the 3D buildings are fetched after this (campus/loadSequence.ts). */
    first,
    open,
    /** ?off and ?year (after `doors`: campus/closedLook.ts load), then b, floor, place and a route (open), then #cam over them; resolves once all are applied. */
    async apply(found: Promise<unknown>, doors: Promise<unknown>) {
      if (q.has("off")) switchOff();
      const year = readYear(location.search, THIS_YEAR);
      if (year !== null) await doors, await setYear(year); // the shutters are set against every building's walls first
      else if (q.has("year")) console.warn(`?year: ${FIRST_YEAR} to ${THIS_YEAR - 1} only`);
      await open(found), await asked;
      setCam();
      if (q.has("explore") && !r && ui.get().canExplore) {
        actions.setExplore(true);
        const code = q.get("explore")?.toUpperCase();
        if (isHall(code)) ui.get().explore?.hall(code);
      }
      if (seed !== null && !r && ui.get().canExplore) await game.start(seed);
    },
  };
}
