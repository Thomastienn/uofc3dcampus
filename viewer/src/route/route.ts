// Routing: the nav graphs, one route finder over the loaded campus, the route line, and the overlay's route readout.
import * as THREE from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import type { BoxProp, NavGraph, NavNode } from "../../../schema/floorplan";
import type { Built, CampusScene } from "../campus/scene";
import type { Stage } from "../stage";
import { buildingOf, spotName, ui, type Building, type PoiRef, type Spot } from "../ui/store";
import { closedOnWay, stateAt, warnings } from "../campus/facts/hours/closed";
import { hoursOf, routeClock } from "../campus/facts/hours/spotHours";
import { merge, navigator, nearest, nearestFew, OUTSIDE_MIN, stillThrough, type Place, type Prefs } from "./nav";
import { sceneDate, season } from "../life/clock";
import { routeWeather, onClock } from "../life/hooks";
import { defaultPrefs, fastestOutdoor, icy, minutes, PACES, readRoute, ROUTE_KEY, savedMode, toK, weatherLean, weatherSay, type OutdoorMode, type Pace } from "./prefs";
import { OPTIONS, routeOptions, SAME, shared, type RouteOption } from "./options";
import { smooth } from "./smooth";
import { groundSay, stepsSay } from "./ground";
import { climb, climbing, floorChanges, type RouteNode } from "./climb";
import { STOREY } from "../interior/propMeshes";
import type { Track } from "./walkthrough/walk";
import { trip } from "./tour";
import { reachLayer } from "./reach/layer";
import { reach } from "./reach/live";

/** NavGraph per building and "campus" (walkways, bridges) from scripts/build_graph.py, fetched once. */
const navs = new Map<string, Promise<NavGraph>>();
export const navGraph = (id: string) =>
  navs.get(id) ?? navs.set(id, fetch(`/graph/${id}.json`).then((r) => r.json()).catch((error) => {
    navs.delete(id); // A later teleport or route can retry after a dropped connection.
    throw error;
  })).get(id)!;
const empty: NavGraph = { nodes: [], edges: [] };
const WAYS_IN = 3;
/** A building's ways in: its ends of the campus graph's edges (doors onto walkways, links to the next building). */
async function waysIn(b: { id: string; name: string }): Promise<PoiRef[]> {
  const [g, c] = await Promise.all([navGraph(b.id), navGraph("campus")]), at = new Map(g.nodes.map((n) => [n.id, n]));
  return [...new Set(c.edges.flatMap((e) => [e.from, e.to]))].flatMap((id) => {
    const n = at.get(id);
    return n ? [{ kind: "entrance" as const, name: b.name, sub: "Way in", x: n.point[0], z: n.point[1], floorId: n.floorId }] : [];
  });
}
const ROUTE_Y = 0.5; // above the nav overlay
const AVOID_M = 40; // "Avoid ahead" avoids this much of the route ahead of the walker
const SETTLE_M = 20; // the walker this far along (preview or GPS, which jumps 15-40 m indoors): the other ways go
const HIT_PX = 16; // a tap this close to another way's line picks it
/** The route's colour, and paler where it runs on another floor than the one shown. */
const ROUTE = new THREE.Color(0xc2410c), FADED = ROUTE.clone().lerp(new THREE.Color(0xffffff), 0.6);

/** Distance in px from (x, y) to the segment a-b. */
function toSegment(x: number, y: number, [ax, ay]: number[], [bx, by]: number[]) {
  const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
}

/** What a route hands on: its walk-through, and the map's selection and camera. */
interface RouteHooks {
  startWalk(nodes: NavNode[], meters: number): void;
  endWalk(): void;
  select(id: string | null, frame: boolean): void;
  showFloor(floorId: string): void;
  /** Fetch a building's floors (Built.fill, with the view's settings), for their walls. */
  fill(b: Built): Promise<void>;
  look(at: THREE.Vector3, dist: number, ms: number): void;
  /** Each floor's stair props (interior/propMeshes.ts), for the route up their flights. */
  stairs: () => Promise<(floorId: string) => BoxProp[]>;
}

export function router({ scene, camera, labels, y, redraw }: Stage, campus: CampusScene, hooks: RouteHooks) {
  const routePts = (nodes: NavNode[]) => nodes.map((n): [number, number, number] => [n.point[0], campus.nodeY(n) + ROUTE_Y, n.point[1]]);
  /** One route finder over every loaded building joined by the campus graph, built on first use. */
  let osmDay = ""; // the day the campus graph's OSM tags were fetched
  let finder: Promise<ReturnType<typeof navigator>> | null = null;
  const campusFinder = () =>
    (finder ??= Promise.all([...campus.ids(), "campus"].map((id) => navGraph(id).catch(() => (console.warn(id, "no graph"), empty))))
      .then((gs) => ((osmDay = gs.at(-1)!.osmDay ?? ""), navigator(merge(gs), () => (mode === "fastest" ? 1 : icy(routeWeather()))))));
  // width in px; drawn over walls (map view, see viewChanged); its colour per point (fade below)
  const routeMat = new LineMaterial({ color: 0xffffff, vertexColors: true, linewidth: 5, depthTest: false });
  const stepMat = new LineMaterial({ color: 0xffffff, linewidth: 3, dashed: true, dashSize: 0.35, gapSize: 0.35, depthTest: false }); // rungs up the stairs
  const otherMat = new LineMaterial({ color: 0x8b95a5, linewidth: 5, depthTest: false }); // the ways not picked, under the route
  /** The ways offered (route/options.ts) with their lines and time chips; `chosen` is walked. Once the walk starts only it is left, chipless.
   *  `path`: its nodes as drawn and walked, smoothed (smooth.ts). */
  let ways: { o: RouteOption; path: NavNode[]; line: Line2; chip: CSS2DObject | null; at: NavNode }[] = [];
  let chosen = 0, chipPace = "";
  const dropWay = (w: (typeof ways)[number]) => (w.line.removeFromParent(), w.line.geometry.dispose(), w.chip?.removeFromParent());
  /** The chosen way's climb marks: a tag where it changes floor ("Stairs ↑ Floor 3"), and white rungs up its stair flights. */
  let marks: { tags: CSS2DObject[]; steps: LineSegments2 | null } = { tags: [], steps: null };
  /** The chosen way's path index where each stop is reached, in visiting order; a round trip's last is the start again. */
  let reached: number[] = [];
  const dropMarks = () => (marks.tags.forEach((t) => t.removeFromParent()), marks.steps?.removeFromParent(), marks.steps?.geometry.dispose(),
    (marks = { tags: [], steps: null }));
  /** Drop the route lines and the walk: back to the plain map. */
  const dropRoute = () => (ways.forEach(dropWay), dropMarks(), (ways = []), hooks.endWalk(), redraw());

  function drawMarks() {
    dropMarks();
    const w = ways[chosen];
    if (!w) return;
    const pts = routePts(w.path), seg = climbing(w.path).flatMap((k) => [...pts[k - 1], ...pts[k]]);
    if (seg.length) {
      marks.steps = new LineSegments2(new LineSegmentsGeometry().setPositions(seg), stepMat).computeLineDistances();
      marks.steps.renderOrder = 11;
      scene.add(marks.steps);
    }
    const tag = (cls: string, text: string, n: NavNode) => {
      const el = document.createElement("div");
      el.className = `tag ${cls}`;
      el.textContent = text;
      const t = new CSS2DObject(el);
      t.position.set(...routePts([n])[0]);
      scene.add(t);
      return t;
    };
    marks.tags = floorChanges(w.o.nodes).map(({ at, end, by }) => {
      const a = campus.floor(w.o.nodes[at].floorId), b = campus.floor(w.o.nodes[end].floorId);
      return tag("route-climb", `${by === "elevator" ? "Elevator" : "Stairs"} ${a && b && b.order < a.order ? "↓" : "↑"} Floor ${b?.level ?? "?"}`, w.o.nodes[at]);
    });
    marks.tags.push(...w.o.locked.map((n) => tag("route-locked", "Card needed", n)), ...w.o.emergency.map((n) => tag("route-locked", "Emergency exit", n)));
    const stepFree = ui.get().prefs.stairs === Infinity;
    for (const g of w.o.ground) {
      if (g.kind === "steps") marks.tags.push(tag("route-climb", stepsSay(g), g.at));
      if (g.kind === "barrier" && stepFree) marks.tags.push(tag("route-locked", g.why[0].toUpperCase() + g.why.slice(1), g.at));
    }
    // several stops: each one's number in the visiting order
    const stops = ui.get().route?.stops ?? [];
    if (stops.length > 1) marks.tags.push(...stops.map((_, k) => tag("route-stop", `${k + 1}`, w.path[reached[k]])));
  }
  /** Off the shown floor (another floor of a building; outdoors never), the route line pales. */
  let fadedFor: string | null = null;
  function fade() {
    const f = (fadedFor = ui.get().floor);
    const off = (n: RouteNode) => !!f && !!campus.floor(n.floorId) && n.floorId !== f && n.lift?.floorId !== f;
    for (const w of ways) w.line.geometry.setColors(w.path.flatMap((n) => (off(n) ? FADED : ROUTE).toArray()));
    redraw();
  }
  ui.subscribe(() => ways.length && ui.get().floor !== fadedFor && fade());
  let routeToken = 0;
  /** The route's leave time (routeClock) and the buildings it goes round as closed when it gets there (campus/facts/hours/closed.ts). */
  let leave = new Date(), shut = new Set<string>();
  /** Of `shut`, those the way with nothing closed goes into: what the route really goes round (shut holds every building closed then). */
  let round = new Set<string>();
  const into = (r: { entries: { b: string }[] } | null) => new Set(r?.entries.map((e) => e.b).filter((b) => shut.has(b)));
  /** Other ways are offered (till the walk starts): kept apart from `ways`, which is empty while a route is found again. */
  let offered = false;
  /** Nav node ids the user said to avoid on the way to `avoidTo` (nav.ts AVOID); forgotten with the route or a new destination. */
  const avoid = new Set<string>();
  let avoidTo = new Set<string>();

  /** Where the route finder starts or ends for a room or map place; null for a room not loaded. */
  function navPlace(s: Spot): Place | null {
    if ("kind" in s) return { id: "", floorId: s.floorId && campus.floor(s.floorId) ? s.floorId : "outdoor", x: s.x, z: s.z }; // snaps to the nearest corridor or outdoor node
    const r = campus.resolve(s);
    return r && { id: r[2][3], floorId: r[1].id, x: r[2][1], z: r[2][2] };
  }

  /** Where a walk to or from s may end, each with its place for the finder: a building's ways in (a Building, or a place
   *  known only to be `within` one), else s itself. */
  async function endsOf(s: Spot | Building): Promise<{ end: Spot; at: Place }[]> {
    const b = "floors" in s ? s : "kind" in s && s.within ? { id: s.within, name: s.name } : null;
    const ins = b ? await waysIn(b).catch(() => []) : []; // a building with no graph: the place's own spot
    return (ins.length || "floors" in s ? ins : [s]).flatMap((end) => { const at = navPlace(end); return at ? [{ end, at }] : []; });
  }
  /** `spots` by the walk from each to `other` (`back`: from `other` to each) on the user's Prefs, nearest first (nav.ts
   *  nearest); `n`: only the n nearest (nav.ts nearestFew). `own` and `end`: where the walk meets the spot and `other`. */
  async function walks<T extends Spot>(spots: T[], other: Spot | Building, back: boolean, n?: number) {
    const [ends, find, own] = await Promise.all([endsOf(other), campusFinder(), Promise.all(spots.map(endsOf))]), { prefs } = ui.get();
    const mine = new Map(spots.map((s, i) => [s, own[i]])), far = (a: Place, b: Place) => Math.hypot(a.x - b.x, a.z - b.z);
    // shortcut: buildings closed at the start, not when each walk gets there; fine for walks of a few minutes
    const at = routeClock(), closedNow = new Set(Object.keys(ui.get().facts?.buildings ?? {}).filter((b) => stateAt(hoursOf(b), at).state === "closed"));
    // shortcut: only the WAYS_IN ways in nearest in a straight line are walked (a search each); walk them all if a building's best door is ever missed
    const near = (es: typeof ends, p: Place) => (es.length > WAYS_IN ? [...es].sort((a, b) => far(a.at, p) - far(b.at, p)).slice(0, WAYS_IN) : es);
    const walk = (s: T) => {
      let best: (NonNullable<ReturnType<typeof find>> & { own: Spot; end: Spot }) | null = null;
      const m = mine.get(s)!, own = buildingOf(s);
      // the spot's own building is the way in, not one to go round: else a spot in a closed building ranks last by CLOSED alone
      const closed = own && closedNow.has(own) ? new Set([...closedNow].filter((b) => b !== own)) : closedNow;
      for (const a of ends.length ? near(m, ends[0].at) : []) for (const b of near(ends, a.at)) {
        const w = back ? find(b.at, a.at, prefs, undefined, undefined, closed) : find(a.at, b.at, prefs, undefined, undefined, closed);
        if (w && (!best || w.cost < best.cost)) best = { ...w, own: a.end, end: b.end };
      }
      return best;
    };
    if (n === undefined) return nearest(spots, walk);
    const line = (s: T) => Math.min(Infinity, ...mine.get(s)!.flatMap((a) => ends.map((b) => far(a.at, b.at))));
    return nearestFew(spots, line, walk, n, Math.min(1, 1 + Math.max(prefs.outdoor, OUTSIDE_MIN - 1)));
  }

  /** From fromRef through every stop. One stop: `offer` up to OPTIONS ways to pick from (a new destination), else just the
   *  best. More stops, or `loop` (back to the start at the end): one trip (route/tour.ts), the stops as `listed` or in the shortest order. */
  async function routeTo(fromRef: Spot, stops: Spot[], offer = true, listed = false, loop = false) {
    const t = ++routeToken;
    offered = offer;
    const names = stops.map(spotName);
    if (!names.every((n) => avoidTo.has(n))) avoid.clear(); // a stop passed keeps what is avoided; a new one starts over
    avoidTo = new Set([...names, ...(loop ? [spotName(fromRef)] : [])]); // a round trip's start is a stop once the walk goes on from its middle (resume)
    dropRoute();
    const pts = [fromRef, ...stops].map(navPlace);
    const say = (msg: string, busy = false) => ui.set({ route: { busy, msg, from: fromRef, to: stops[stops.length - 1], stops, listed, loop } });
    if (!pts.every((p) => !!p)) return say("That room is not loaded yet.");
    say("Finding a route…", true);
    let opts: RouteOption[], legs: NavNode[][] | undefined;
    try {
      const find = await campusFinder(), { prefs, pace } = ui.get();
      if (t !== routeToken) return; // a newer route was asked for while this one waited
      leave = routeClock();
      const all = Object.keys(ui.get().facts?.buildings ?? {});
      if (stops.length === 1 && !loop) {
        shut = closedOnWay((c) => find(pts[0], pts[1], prefs, avoid, undefined, c), hoursOf, leave, pace, all);
        opts = routeOptions((p, detour) => find(pts[0], pts[1], p, avoid, detour, shut), prefs, offer ? OPTIONS : 1);
        // for card holders: the way through what is closed then, when it is another way than those offered
        const free = shut.size ? find(pts[0], pts[1], prefs, avoid) : null, card = offer && opts.length ? free : null;
        round = into(free);
        if (card && opts.every((o) => shared(card, o) < SAME)) opts.push({ ...card, kind: "card" });
      } else {
        await new Promise((r) => setTimeout(r)); // the order needs a route between every two stops: the spinner shows first
        if (t !== routeToken) return;
        const tripOn = (c: ReadonlySet<string>) => trip((i, j) => find(pts[i], pts[j], prefs, avoid, undefined, c), pts.length, listed, loop);
        shut = closedOnWay(tripOn, hoursOf, leave, pace, all);
        const tr = tripOn(shut);
        round = into(shut.size ? tripOn(new Set()) : null);
        opts = tr ? [{ ...tr, kind: "best" }] : [];
        if (tr) (legs = tr.legs), (stops = tr.order.map((i) => stops[i - 1])), say("Finding a route…", true); // the stops as visited
      }
    } catch (e) {
      console.error(e);
      if (t === routeToken) say("No navigation graph (run scripts/build_graph.py).");
      return;
    }
    if (!opts.length) return say("No route between these places.");
    // the route's buildings' walls, to smooth its line by: their floors are needed for the walk anyway
    const blds = new Set(opts.flatMap((o) => o.nodes.map((n) => campus.buildingOf(n.floorId)).filter((b) => !!b)));
    const [stairs] = await Promise.all([hooks.stairs().catch(() => () => []), // without props a stair keeps the straight hop
      ...[...blds].map((b) => hooks.fill(b).catch(() => undefined))]); // without walls a floor keeps the graph's path
    if (t !== routeToken) return;
    // Fastest picked by icy walking time, so it shows it too; shortcut: slip timed at normal pace, a slow or fast pace is off by seconds
    if (mode === "fastest") for (const o of opts) o.seconds += (fastestOutdoor(routeWeather()) * o.outside / PACES.normal) * 60;
    ways = opts.map((o, i) => {
      // each leg smoothed on its own, so the line still goes to every stop
      const path: RouteNode[] = [];
      reached = (legs ?? [o.nodes]).map((l, k) =>
        path.push(...climb(smooth(l, (id) => campus.floor(id)?.walls), stairs, (n) => campus.nodeY(n, 1), STOREY).slice(k ? 1 : 0)) - 1);
      const line = new Line2(new LineGeometry().setPositions(routePts(path).flat()), routeMat);
      scene.add(line);
      if (opts.length < 2) return { o, path, line, chip: null, at: o.nodes[0] };
      // the chip sits midway along the part only this way walks
      const others = new Set(opts.flatMap((x, k) => (k === i ? [] : x.nodes.map((n) => n.id))));
      const own = o.nodes.filter((n) => !others.has(n.id)), n = own[own.length >> 1] ?? o.nodes[o.nodes.length >> 1];
      const el = document.createElement("div");
      el.className = "tag route-chip";
      const chip = new CSS2DObject(el);
      chip.position.set(...routePts([n])[0]);
      scene.add(chip);
      return { o, path, line, chip, at: n };
    });
    chipPace = "";
    choose(0);
    const xs = opts.flatMap((o) => o.nodes.map((n) => n.point[0])), zs = opts.flatMap((o) => o.nodes.map((n) => n.point[1]));
    const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    const one = new Set(opts.flatMap((o) => o.nodes.map((n) => campus.buildingOf(n.floorId)?.id ?? "outside"))).size === 1;
    const h = one ? campus.nodeY(opts[0].nodes[0]) : y((x0 + x1) / 2, (z0 + z1) / 2);
    hooks.look(new THREE.Vector3((x0 + x1) / 2, h, (z0 + z1) / 2), Math.max(x1 - x0, z1 - z0, 40), 1200);
  }

  /** Walk way i: its line on top in the route colour, its readout, and the other ways listed beside it. */
  function choose(i: number) {
    const w = ways[i];
    if (!w) return;
    chosen = i;
    ways.forEach((x, k) => ((x.line.material = k === i ? routeMat : otherMat), (x.line.renderOrder = k === i ? 10 : 9), x.chip?.element.classList.toggle("picked", k === i)));
    hooks.endWalk();
    hooks.startWalk(w.path, w.o.meters);
    const r = ui.get().route!, { meters, seconds, outside, stairs, nodes } = w.o, locked = w.o.locked.length, emergency = w.o.emergency.length;
    const floorIds = [...new Set(nodes.map((n) => n.floorId))];
    const legs = nodes.map((n) => campus.buildingOf(n.floorId)?.id ?? "outside").filter((v, i, a) => v !== a[i - 1]);
    const blds = legs.filter((b) => b !== "outside").filter((b, i, a) => b !== a[i - 1]); // the way outside between them is its own line
    const alts = ways.flatMap((x, k) => (k === i ? [] : [{ i: k, kind: x.o.kind, meters: x.o.meters, seconds: x.o.seconds, outside: x.o.outside, stairs: x.o.stairs, locked: x.o.locked.length, emergency: x.o.emergency.length,
      through: [...new Set(x.o.entries.map((e) => e.b).filter((b) => shut.has(b) && !w.o.entries.some((e) => e.b === b)))] }])); // what this way's warnings already say is left out
    ui.set({ route: { ...r, busy: false, msg: "", stuck: stillThrough(nodes, avoid), meters, seconds, outside, stairs, locked, emergency, ground: groundSay(w.o.ground, ui.get().prefs.stairs === Infinity), groundDay: osmDay, alts,
      via: blds.length > 1 ? blds.join(" › ") : legs.length === 1 && floorIds.length > 1 ? `${floorIds.length} floors` : "",
      warnings: warnings(w.o.entries, hoursOf, leave, ui.get().pace), shut: [...round].filter((b) => !legs.includes(b)), buildings: [...new Set(blds)] } });
    hooks.select(legs.length === 1 && legs[0] !== "outside" ? legs[0] : null, false);
    if (floorIds.length === 1) hooks.showFloor(floorIds[0]);
    drawMarks();
    fade();
  }

  /** The walk started (played, moved along, or a route view): only the chosen way stays, with no chip. */
  function settle() {
    ways.forEach((w, k) => (k === chosen ? (w.chip?.removeFromParent(), (w.chip = null)) : dropWay(w)));
    ways = ways.slice(chosen, chosen + 1);
    chosen = 0;
    offered = false;
    const r = ui.get().route;
    if (r) ui.set({ route: { ...r, alts: undefined } });
    redraw();
  }
  ui.subscribe(() => {
    const { walk: w, pace } = ui.get();
    if (ways.length < 2) return;
    if (w && (w.playing || w.view !== "map" || w.s > SETTLE_M)) return settle();
    if (pace === chipPace) return;
    chipPace = pace;
    for (const x of ways) x.chip!.element.textContent = `${minutes(x.o.meters, pace, x.o.seconds)} min`;
  });

  const v = new THREE.Vector3();
  /** Way index whose line is nearest a click, within HIT_PX; the chosen one wins where lines overlap. */
  function lineAt(e: MouseEvent) {
    const r = labels.domElement.getBoundingClientRect();
    const px = (p: number[]) => {
      v.set(p[0], p[1], p[2]).applyMatrix4(camera.matrixWorldInverse);
      if (v.z >= 0) return null; // behind the camera
      v.applyMatrix4(camera.projectionMatrix);
      return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height];
    };
    const dist = (w: (typeof ways)[number]) => {
      const pts = routePts(w.path).map(px);
      let d = Infinity;
      for (let k = 1; k < pts.length; k++) if (pts[k - 1] && pts[k]) d = Math.min(d, toSegment(e.clientX, e.clientY, pts[k - 1]!, pts[k]!));
      return d;
    };
    let best = chosen, bd = dist(ways[chosen]);
    ways.forEach((w, k) => {
      const d = k === chosen ? Infinity : dist(w);
      if (d < bd - 1) (best = k), (bd = d);
    });
    return bd <= HIT_PX ? best : -1;
  }
  // mouse over another way's line: the hand, as it is tappable (chips get it from .tag)
  labels.domElement.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const i = ways.length > 1 ? lineAt(e) : -1;
    labels.domElement.style.cursor = i >= 0 && i !== chosen ? "pointer" : "";
  });

  /** Outdoor saved (set by hand) is kept; else it follows the weather (the calendar without it) or Fastest, and is never saved. */
  let mode: OutdoorMode = "weather", iced = 1;
  const auto = () => {
    const w = routeWeather(), d = defaultPrefs(season(sceneDate(location.search)) === "winter");
    return mode === "fastest" ? { ...d, outdoor: fastestOutdoor(w) } : w ? { ...d, outdoor: toK(weatherLean(w)) } : d;
  };
  try {
    const saved = localStorage.getItem(ROUTE_KEY);
    mode = savedMode(saved);
    ui.set(readRoute(() => saved, auto()));
  } catch {} // storage blocked: the defaults
  /** The weather or the clock changed: say so, and find the route again if its pricing moved (true then). */
  function weatherChanged(): boolean {
    const w = routeWeather(), { prefs } = ui.get(), outdoor = mode === "hand" ? prefs.outdoor : auto().outdoor;
    const ic = mode === "fastest" ? 1 : icy(w);
    ui.set({ weatherSay: w ? weatherSay(w, mode) : "", icy: !!w?.icy, outdoorMode: mode });
    if (outdoor === prefs.outdoor && ic === iced) return false;
    iced = ic;
    ui.set({ prefs: { ...prefs, outdoor } });
    const r = ui.get().route;
    if (r) routeTo(r.from, r.stops, ways.length > 1, r.listed, r.loop);
    return !!r;
  }
  onClock(() => void weatherChanged());
  weatherChanged(); // ?weather= came before the router did

  /** A new route from `from` (the walker, or the user off the route) on to the stops not yet reached at path node i, in
   *  the order they were to be visited; a round trip still ends at its start. */
  function resume(from: Spot, i: number) {
    const r = ui.get().route!, all = [...r.stops, ...(r.loop ? [r.from] : [])], left = all.filter((_, k) => reached[k] > i);
    return routeTo(from, left.length ? left : all.slice(-1), false, true);
  }

  reachLayer({ scene, redraw }, campus, campusFinder, navPlace, hooks.look);

  return {
    to: (from: Spot, to: Spot) => routeTo(from, [to]),
    /** Several stops, or a round trip; `listed`: visit them in this order, else in the shortest. */
    tour: (from: Spot, stops: Spot[], listed: boolean, loop: boolean) => routeTo(from, stops, true, listed, loop),
    /** The user left the route: a new one from where they are (`from`), for a walker at path node i. */
    resume,
    /** Map view: a tap on another way's line or time chip walks that way; false when it missed them (a tag under it wins). */
    pick(e: MouseEvent) {
      if (ways.length < 2) return false;
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>(".tag");
      let i = el ? ways.findIndex((w) => w.chip?.element === el) : lineAt(e);
      if (i < 0 || i === chosen) return i === chosen && !!el; // a chip: taken; the chosen line: on to the map's own pick
      choose(i);
      return true;
    },
    choose,
    /** Closes the reach map (reach/); false when it was not open. */
    closeReach: () => !!reach.get().from && (reach.close(), true),
    /** New route preferences or pace: remembered, and the current route found again on new prefs, or at a new pace (it changes
     *  when the route gets to each building, so which are open). */
    /** `to`: the outdoor mode a preset picked (prefs.ts presetPrefs); without it, moving the outdoor slider makes it the user's. */
    setPrefs(prefs: Prefs, pace: Pace, to?: OutdoorMode) {
      const { prefs: old, pace: was } = ui.get();
      mode = to ?? (prefs.outdoor !== old.outdoor ? "hand" : mode);
      ui.set({ prefs, pace });
      try {
        localStorage.setItem(ROUTE_KEY, JSON.stringify({ prefs: mode === "hand" ? prefs : { ...prefs, outdoor: undefined }, pace,
          fastest: mode === "fastest" || undefined })); // undefined: not saved
      } catch {} // storage blocked: they work, just not remembered
      if (weatherChanged()) return; // outdoor and the line follow the mode; routed again if outdoor or ice moved
      const now = ui.get().prefs, r = ui.get().route;
      if (r && (old.outdoor !== now.outdoor || old.stairs !== now.stairs || old.rooms !== now.rooms || was !== pace)) routeTo(r.from, r.stops, offered, r.listed, r.loop);
    },
    /** Plan to leave at `at` (ms), null for now: the current route found again for that time. */
    setLeaveAt(at: number | null) {
      ui.set({ leaveAt: at });
      const r = ui.get().route;
      if (r) routeTo(r.from, r.stops, offered, r.listed, r.loop);
    },
    /** Drop the route and its readout. */
    clear: () => (dropRoute(), avoid.clear(), ui.set({ route: null, leaveAt: null })), // a planned time shows only on a route: none left behind
    /** The route ahead is blocked or unsafe: avoid its next AVOID_M from the walker, and route again from there. */
    avoidAhead(w: { nodes: NavNode[]; track: Track; s: number }) {
      const r = ui.get().route;
      if (!r || r.busy) return;
      const { i, p } = w.track.at(w.s);
      // at least one edge, even when the next node is farther than AVOID_M
      const ids = new Set<string>();
      for (let k = i; k < w.nodes.length && (k <= i + 1 || w.track.cum[k] <= w.s + AVOID_M); k++) ids.add(w.nodes[k].id.split("~")[0]);
      // the walk is the smoothed path (smooth.ts), which skips graph nodes: avoid every graph node of the route over that stretch
      const raw = ways[chosen]?.o.nodes ?? [], at = raw.flatMap((n, k) => (ids.has(n.id) ? [k] : []));
      for (let k = at[0] ?? 0; k <= (at[at.length - 1] ?? -1); k++) avoid.add(raw[k].id);
      const name = "kind" in r.from && r.from.kind === "here" ? r.from.name : "Where you are";
      if (w.s < 1) return routeTo(r.from, r.stops, false, r.listed, r.loop);
      return resume({ kind: "here", name, sub: "On the route", x: p[0], z: p[2], floorId: w.nodes[i].floorId }, i);
    },
    /** `from` by the walk from each to `to` on the user's Prefs, nearest first (nav.ts nearest); [] for a room not loaded. */
    walksTo: <T extends Spot>(from: T[], to: Spot | Building) => walks(from, to, false),
    /** The `n` of `to` nearest by the walk from `from` to each on the user's Prefs; `start` and `end`: where that walk starts and ends. */
    walksFrom: async <T extends Spot>(from: Spot | Building, to: T[], n: number) =>
      (await walks(to, from, true, n)).map(({ place, walk }) => ({ place, walk: { ...walk, start: walk.end, end: walk.own } })),
    /** Forget the finder: a route asked for while loading only knew the buildings in by then. */
    reset: () => void (finder = null),
    /** Route line again at the current floor spacing (a scale would also stretch the ground heights). */
    restack() {
      for (const w of ways) {
        w.line.geometry.dispose();
        w.line.geometry = new LineGeometry().setPositions(routePts(w.path).flat());
        w.chip?.position.set(...routePts([w.at])[0]);
      }
      drawMarks();
      fade();
    },
    /** Over walls on the map; behind them at eye level. */
    depthTest: (on: boolean) => void (routeMat.depthTest = otherMat.depthTest = stepMat.depthTest = on),
  };
}
