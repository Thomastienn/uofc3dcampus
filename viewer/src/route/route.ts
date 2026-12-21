// Routing: one route finder over the loaded campus (graphs.ts), the route asked for, found again when what it depends on changes,
// and the overlay's route readout. line/draw.ts draws it.
import * as THREE from "three";
import type { BoxProp, NavGraph, NavNode } from "../../../schema/floorplan";
import type { Built, CampusScene } from "../campus/scene";
import type { Stage } from "../stage";
import { spotName, ui, type Spot } from "../ui/store";
import { closedOnWay, warnings } from "../campus/facts/hours/closed";
import { hoursOf, routeClock } from "../campus/facts/hours/spotHours";
import { merge, navigator, stillThrough, type Place, type Prefs } from "./nav";
import { sceneDate, season } from "../life/clock";
import { routeWeather, onClock } from "../life/hooks";
import { defaultPrefs, fastestOutdoor, icy, PACES, readRoute, ROUTE_KEY, savedMode, toK, weatherLean, weatherSay, type OutdoorMode, type Pace } from "./prefs";
import { OPTIONS, routeOptions, SAME, shared, type RouteOption } from "./options";
import { groundSay } from "./ground";
import { navGraph } from "./graphs";
import { routeLines } from "./line/draw";
import type { Track } from "./walkthrough/walk";
import { trip } from "./tour";
import { placeWalks } from "./walks";
import { reachLayer } from "./reach/layer";
import { reach } from "./reach/live";

const empty: NavGraph = { nodes: [], edges: [] };
const AVOID_M = 40; // "Avoid ahead" avoids this much of the route ahead of the walker
const SETTLE_M = 20; // the walker this far along (preview or GPS, which jumps 15-40 m indoors): the other ways go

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
  /** One route finder over every loaded building joined by the campus graph, built on first use. */
  let osmDay = ""; // the day the campus graph's OSM tags were fetched
  let finder: Promise<ReturnType<typeof navigator>> | null = null;
  const campusFinder = () =>
    (finder ??= Promise.all([...campus.ids(), "campus"].map((id) => navGraph(id).catch(() => (console.warn(id, "no graph"), empty))))
      .then((gs) => ((osmDay = gs.at(-1)!.osmDay ?? ""), navigator(merge(gs), () => (mode === "fastest" ? 1 : icy(routeWeather()))))));
  const lines = routeLines({ scene, camera, labels, redraw }, campus);
  /** Drop the route lines and the walk: back to the plain map. */
  const dropRoute = () => (lines.clear(), hooks.endWalk(), redraw());
  let routeToken = 0;
  /** The route's leave time (routeClock) and the buildings it goes round as closed when it gets there (campus/facts/hours/closed.ts). */
  let leave = new Date(), shut = new Set<string>();
  /** Of `shut`, those the way with nothing closed goes into: what the route really goes round (shut holds every building closed then). */
  let round = new Set<string>();
  const into = (r: { entries: { b: string }[] } | null) => new Set(r?.entries.map((e) => e.b).filter((b) => shut.has(b)));
  /** Other ways are offered (till the walk starts): kept apart from `lines.ways`, which is empty while a route is found again. */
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
    lines.draw(opts, legs, stairs);
    choose(0);
    const xs = opts.flatMap((o) => o.nodes.map((n) => n.point[0])), zs = opts.flatMap((o) => o.nodes.map((n) => n.point[1]));
    const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    const one = new Set(opts.flatMap((o) => o.nodes.map((n) => campus.buildingOf(n.floorId)?.id ?? "outside"))).size === 1;
    const h = one ? campus.nodeY(opts[0].nodes[0]) : y((x0 + x1) / 2, (z0 + z1) / 2);
    hooks.look(new THREE.Vector3((x0 + x1) / 2, h, (z0 + z1) / 2), Math.max(x1 - x0, z1 - z0, 40), 1200);
  }

  /** Walk way i: its line on top in the route colour, its readout, and the other ways listed beside it. */
  function choose(i: number) {
    const w = lines.highlight(i);
    if (!w) return;
    hooks.endWalk();
    hooks.startWalk(w.path, w.o.meters);
    const r = ui.get().route!, { meters, seconds, outside, stairs, nodes } = w.o, locked = w.o.locked.length, emergency = w.o.emergency.length;
    const floorIds = [...new Set(nodes.map((n) => n.floorId))];
    const legs = nodes.map((n) => campus.buildingOf(n.floorId)?.id ?? "outside").filter((v, i, a) => v !== a[i - 1]);
    const blds = legs.filter((b) => b !== "outside").filter((b, i, a) => b !== a[i - 1]); // the way outside between them is its own line
    const alts = lines.ways.flatMap((x, k) => (k === i ? [] : [{ i: k, kind: x.o.kind, meters: x.o.meters, seconds: x.o.seconds, outside: x.o.outside, stairs: x.o.stairs, locked: x.o.locked.length, emergency: x.o.emergency.length,
      through: [...new Set(x.o.entries.map((e) => e.b).filter((b) => shut.has(b) && !w.o.entries.some((e) => e.b === b)))] }])); // what this way's warnings already say is left out
    ui.set({ route: { ...r, busy: false, msg: "", stuck: stillThrough(nodes, avoid), meters, seconds, outside, stairs, locked, emergency, ground: groundSay(w.o.ground, ui.get().prefs.stairs === Infinity), groundDay: osmDay, alts,
      via: blds.length > 1 ? blds.join(" › ") : legs.length === 1 && floorIds.length > 1 ? `${floorIds.length} floors` : "",
      warnings: warnings(w.o.entries, hoursOf, leave, ui.get().pace), shut: [...round].filter((b) => !legs.includes(b)), buildings: [...new Set(blds)] } });
    hooks.select(legs.length === 1 && legs[0] !== "outside" ? legs[0] : null, false);
    if (floorIds.length === 1) hooks.showFloor(floorIds[0]);
    lines.mark();
  }

  /** The walk started (played, moved along, or a route view): only the chosen way stays, with no chip. */
  function settle() {
    lines.settle();
    offered = false;
    const r = ui.get().route;
    if (r) ui.set({ route: { ...r, alts: undefined } });
    redraw();
  }
  ui.subscribe(() => {
    const { walk: w, pace } = ui.get();
    if (lines.ways.length < 2) return;
    if (w && (w.playing || w.view !== "map" || w.s > SETTLE_M)) return settle();
    lines.timeChips(pace);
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
    if (r) routeTo(r.from, r.stops, lines.ways.length > 1, r.listed, r.loop);
    return !!r;
  }
  onClock(() => void weatherChanged());
  weatherChanged(); // ?weather= came before the router did

  /** A new route from `from` (the walker, or the user off the route) on to the stops not yet reached at path node i, in
   *  the order they were to be visited; a round trip still ends at its start. */
  function resume(from: Spot, i: number) {
    const r = ui.get().route!, all = [...r.stops, ...(r.loop ? [r.from] : [])], left = all.filter((_, k) => lines.reached[k] > i);
    return routeTo(from, left.length ? left : all.slice(-1), false, true);
  }

  reachLayer({ scene, redraw }, campus, campusFinder, navPlace, hooks.look);

  return {
    to: (from: Spot, to: Spot) => routeTo(from, [to]),
    /** Several stops, or a round trip; `listed`: visit them in this order, else in the shortest. */
    tour: (from: Spot, stops: Spot[], listed: boolean, loop: boolean) => routeTo(from, stops, true, listed, loop),
    /** The user left the route: a new one from where they are (`from`), for a walker at path node i. */
    resume,
    pick: (e: MouseEvent) => lines.pick(e, choose),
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
    clear: () => (routeToken++, dropRoute(), avoid.clear(), ui.set({ route: null, leaveAt: null })), // a planned time shows only on a route: none left behind
    /** The route ahead is blocked or unsafe: avoid its next AVOID_M from the walker, and route again from there. */
    avoidAhead(w: { nodes: NavNode[]; track: Track; s: number }) {
      const r = ui.get().route;
      if (!r || r.busy) return;
      const { i, p } = w.track.at(w.s);
      // at least one edge, even when the next node is farther than AVOID_M
      const ids = new Set<string>();
      for (let k = i; k < w.nodes.length && (k <= i + 1 || w.track.cum[k] <= w.s + AVOID_M); k++) ids.add(w.nodes[k].id.split("~")[0]);
      // the walk is the smoothed path (line/smooth.ts), which skips graph nodes: avoid every graph node of the route over that stretch
      const raw = lines.chosen?.o.nodes ?? [], at = raw.flatMap((n, k) => (ids.has(n.id) ? [k] : []));
      for (let k = at[0] ?? 0; k <= (at[at.length - 1] ?? -1); k++) avoid.add(raw[k].id);
      const name = "kind" in r.from && r.from.kind === "here" ? r.from.name : "Where you are";
      if (w.s < 1) return routeTo(r.from, r.stops, false, r.listed, r.loop);
      return resume({ kind: "here", name, sub: "On the route", x: p[0], z: p[2], floorId: w.nodes[i].floorId }, i);
    },
    ...placeWalks(campusFinder, navPlace),
    /** Forget the finder: a route asked for while loading only knew the buildings in by then. */
    reset: () => void (finder = null),
    restack: lines.restack,
    depthTest: lines.depthTest,
  };
}
