// Routing: one route finder over the loaded campus (graphs.ts), the route asked for, found again when what it depends on changes,
// and the overlay's route readout. line/draw.ts draws it.
import * as THREE from "three";
import type { BoxProp, NavEdge, NavGraph, NavNode } from "../../../schema/floorplan";
import type { Built, CampusScene } from "../campus/scene";
import type { Stage } from "../stage";
import { spotName, ui, walking, type BuildingRef, type RouteAlt, type Spot } from "../ui/store";
import { closedOnWay, warnings } from "../campus/facts/hours/closed";
import { routeClock, wayInHours } from "../campus/facts/hours/spotHours";
import { closedNow, markClosed } from "../map/works/list";
import { merge, navigator, navigatorSteps, type Place, type Prefs } from "./nav";
import { paced, type Pace as Turns } from "../paced";
import { sceneDate, season } from "../life/clock";
import { routeWeather, onClock } from "../life/hooks";
import { BEST, defaultPrefs, fastestOutdoor, icy, PACES, readRoute, ROUTE_KEY, samePrefs, savedMode, toK, weatherLean, weatherSay, type OutdoorMode, type Pace } from "./prefs";
import { OPTIONS, routeOptions, SAME, shared, type RouteOption } from "./options";
import { groundSay } from "./ground";
import { doorsSay, guessedDoors, routeSteps, sideOf } from "./steps";
import { navGraph } from "./graphs";
import { climbs } from "./line/climb";
import { routeLines } from "./line/draw";
import { ahead, along, fenced, type Fence } from "./walkthrough/avoid";
import type { Triangles } from "./walkthrough/minimap";
import type { Track } from "./walkthrough/walk";
import { stopSearch } from "./stops/search";
import { trip } from "./tour";
import { aroundEdges } from "./tune/around";
import type { Way } from "./tune/effect";
import { placeWalks } from "./walks";
import { joinedLayer } from "./reach/joinedLayer";
import { reachLayer } from "./reach/layer";
import { reach } from "./reach/live";
import { meetLayer } from "./meet/layer";

const empty: NavGraph = { nodes: [], edges: [] };
const AVOID_M = 40; // "Avoid ahead" avoids this much of the route ahead of the walker
const SETTLE_M = 20; // the walker this far along (preview or GPS, which jumps 15-40 m indoors): the other ways hide

/** What a route hands on: its walk-through, and the map's selection and camera. */
interface RouteHooks {
  startWalk(nodes: NavNode[], meters: number): void;
  endWalk(): void;
  select(id: string | null, frame: boolean): void;
  showFloor(floorId: string): void;
  /** Fetch a building's floors (Built.fill, with the view's settings), for their walls. */
  fill(b: Built): Promise<void>;
  look(at: THREE.Vector3, dist: number, ms: number): void;
  /** Brings every point into view, until `shown` says they are gone (camera/fit.ts). */
  frame(points: THREE.Vector3[], shown: () => boolean): void;
  /** Each floor's stair props (interior/propMeshes.ts), for the route up their flights. */
  stairs: () => Promise<(floorId: string) => BoxProp[]>;
}

export function router({ scene, camera, labels, redraw }: Stage, campus: CampusScene, hooks: RouteHooks) {
  /** One route finder over every loaded building joined by the campus graph, built on first use. */
  let osmDay = ""; // the day the campus graph's OSM tags were fetched
  let finder: Promise<ReturnType<typeof navigator>> | null = null, whole: NavGraph = empty;
  let turns: Turns = {};
  function* build(gs: NavGraph[], areas: Parameters<typeof markClosed>[1]) {
    const merged = merge(gs);
    yield;
    const graph = markClosed(merged, areas);
    yield;
    return { graph, find: yield* navigatorSteps(graph, () => (mode === "fastest" ? 1 : icy(routeWeather())), campus.nodeY) };
  }
  /** `hurry` false: nobody waits for it yet (ready). */
  const campusFinder = (hurry = true) => {
    if (!finder) turns = {};
    if (hurry) turns.hurry = true;
    if (finder) return finder;
    const pace = turns;
    const p = Promise.all([...campus.ids(), "campus"].map((id) => navGraph(id).catch(() => (console.warn(id, "no graph"), empty)))).then(async (gs) => {
      if (gs.includes(empty) && finder === p) finder = null; // a download dropped: the next route asks for it again
      osmDay = gs.at(-1)!.osmDay ?? "";
      const { graph, find } = await paced(build(gs, (await closedNow()).areas), pace, "route finder");
      if (!finder || finder === p) whole = graph; // not one from before reset() that took longer than its successor
      return find;
    });
    return (finder = p);
  };
  const lines = routeLines({ scene, camera, labels, redraw }, campus);
  /** Drop the route lines and the walk: back to the plain map. */
  const dropRoute = () => (lines.clear(), hooks.endWalk(), redraw());
  let routeToken = 0;
  /** The route's leave time (routeClock) and the buildings it goes round as closed when it gets there (campus/facts/hours/closed.ts). */
  let leave = new Date(), shut = new Set<string>();
  /** Of `shut`, those the way with nothing closed goes into: what the route really goes round (shut holds every building closed then). */
  let round = new Set<string>();
  /** The way Best takes there now, for Route options to say what the user's own preferences did (tune/effect.ts); null when not looked for. */
  let bestWay: (Way & { nodes: NavNode[] }) | null = null;
  const into = (r: { entries: { b: string }[] } | null) => new Set(r?.entries.map((e) => e.b).filter((b) => shut.has(b)));
  /** Other ways are offered (not while the walk shows): kept apart from `lines.ways`, which is empty while a route is found again. */
  let offered = false;
  /** What of the graph the user said to avoid on the way to `avoidTo` (nav.ts AVOID); forgotten with the route or a new destination. */
  const avoid = new Map<NavEdge, Fence>();
  let avoidTo = new Set<string>();
  /** Of building ids, those no stop of the route is in: only these can be gone round. */
  const passed = (ids: string[], spots: Spot[]) => { const ends = spots.map((x) => navPlace(x)?.floorId.split("/")[0]); return ids.filter((id) => !ends.includes(id)); };
  const wallsOf = (floorId: string) => fenced(floorId, campus.floor(floorId)?.walls, avoid.values());

  /** Where the route finder starts or ends for a room or map place; null for a room not loaded. */
  function navPlace(s: Spot): Place | null {
    if ("kind" in s) return { id: "", floorId: s.floorId && campus.floor(s.floorId) ? s.floorId : "outdoor", x: s.x, z: s.z, first: s.first }; // snaps to the nearest corridor or outdoor node
    const r = campus.resolve(s);
    return r && { id: r[2][3], floorId: r[1].id, x: r[2][1], z: r[2][2] };
  }

  /** The trip through pts leaving at `at`, round what is avoided and the buildings closed when it gets there (`shut`); `on`: round others instead. */
  function tripRound(find: ReturnType<typeof navigator>, pts: Place[], listed: boolean, loop: boolean, at: Date) {
    const { prefs, pace, facts } = ui.get(), past = aroundEdges(whole, ui.get().around);
    const on = (c: ReadonlySet<string>) => trip((i, j) => find(pts[i], pts[j], prefs, avoid, undefined, c, past), pts.length, listed, loop);
    const shut = closedOnWay(on, wayInHours, at, pace, Object.keys(facts?.buildings ?? {}));
    return { on, shut, tr: on(shut) };
  }
  /** Seconds a walk outside takes longer: Fastest picked by icy walking time, so it shows it too. shortcut: slip timed at normal pace, a slow or fast pace is off by seconds */
  const slip = (outside: number) => (mode === "fastest" ? ((fastestOutdoor(routeWeather()) * outside) / PACES.normal) * 60 : 0);

  /** From fromRef through every stop. One stop: `offer` up to OPTIONS ways to pick from (a new destination), else just the
   *  best. More stops, or `loop` (back to the start at the end): one trip (route/tour.ts), the stops as `listed` or in the shortest order. */
  async function routeTo(fromRef: Spot, stops: Spot[], offer = true, listed = false, loop = false) {
    const t = ++routeToken;
    offered = offer;
    const names = stops.map(spotName);
    const same = names.some((n) => avoidTo.has(n)), { around } = ui.get();
    if (!same) avoid.clear(); // a stop passed or added keeps what is avoided; none in common starts over
    if (around.length) ui.set({ around: same ? passed(around, [fromRef, ...stops]) : [] });
    avoidTo = new Set([...names, ...(loop ? [spotName(fromRef)] : [])]); // a round trip's start is a stop once the walk goes on from its middle (resume)
    dropRoute();
    bestWay = null;
    const pts =[fromRef, ...stops].map(navPlace);
    const say = (msg: string, busy = false) => ui.set({ going: busy && ui.get().going, // no way: nothing left to walk
      route: { busy, msg, from: fromRef, to: stops[stops.length - 1], stops, listed, loop } });
    if (!pts.every((p) => !!p)) return say("That room is not loaded yet.");
    say("Finding a route…", true);
    let opts: RouteOption[], legs: NavNode[][] | undefined;
    try {
      const find = await campusFinder(), { prefs, pace } = ui.get();
      if (t !== routeToken) return; // a newer route was asked for while this one waited
      leave = routeClock();
      const all = Object.keys(ui.get().facts?.buildings ?? {});
      if (stops.length === 1 && !loop) {
        const past = aroundEdges(whole, ui.get().around);
        /** The way on p, round `past`, and the buildings it goes round as closed when it gets there. */
        const open = (p: Prefs, past?: ReadonlySet<NavEdge>) => {
          let way: ReturnType<typeof find> = null, on = -1; // the last way closedOnWay found, and round how many: its set only grows, so as many are the same ones
          const shut = closedOnWay((c) => ((on = c.size), (way = find(pts[0], pts[1], p, avoid, undefined, c, past))), wayInHours, leave, pace, all);
          return { shut, way: on === shut.size ? way : find(pts[0], pts[1], p, avoid, undefined, shut, past) };
        };
        const mine = open(prefs, past), usual = bestPrefs();
        shut = mine.shut;
        opts = routeOptions((p, detour) => (p === prefs && !detour ? mine.way : find(pts[0], pts[1], p, avoid, detour, shut, past)), prefs, offer ? OPTIONS : 1);
        if (mode !== "fastest" || icy(routeWeather()) === 1) bestWay = past.size || !samePrefs(prefs, usual) ? open(usual).way : mine.way; // on ice the finder prices steps as Fastest does, not as Best
        // for card holders: the way through what is closed then, when it is another way than those offered
        const free = shut.size ? find(pts[0], pts[1], prefs, avoid, undefined, undefined, past) : null, card = offer && opts.length ? free : null;
        round = into(free);
        if (card && opts.every((o) => shared(card, o) < SAME)) opts.push({ ...card, kind: "card" });
      } else {
        await new Promise((r) => setTimeout(r)); // the order needs a route between every two stops: the spinner shows first
        if (t !== routeToken) return;
        const { on, tr, ...found } = tripRound(find, pts, listed, loop, leave);
        shut = found.shut;
        round = into(shut.size ? on(new Set()) : null);
        opts = tr ? [{ ...tr, kind: "best" }] : [];
        if (tr) (legs = tr.legs), (stops = tr.order.map((i) => stops[i - 1])), say("Finding a route…", true); // the stops as visited
      }
    } catch (e) {
      console.error(e);
      if (t === routeToken) say("No navigation graph (run scripts/build_graph.py).");
      return;
    }
    if (!opts.length) return say("No route between these places.");
    const stairs = await floorsOf(opts); // needed for the walk anyway
    if (t !== routeToken) return;
    for (const o of opts) o.seconds += slip(o.outside);
    lines.draw(opts, legs, stairs, wallsOf);
    choose(0);
    hooks.frame(opts.flatMap((o) => o.nodes.map((n) => new THREE.Vector3(n.point[0], campus.nodeY(n), n.point[1]))), () => t === routeToken && !ui.get().walk?.s);
  }

  const stepsOf = (path: NavNode[], ends: { i: number; name: string }[], back = false) => routeSteps(path, { ends, back, side: (n) => sideOf(n.point, campus.floor(n.floorId)?.walls),
    floor: (id) => { const b = campus.buildingOf(id), f = campus.floor(id); return b && f ? { b: b.id, level: f.level, rank: b.floors.indexOf(f), y: b.base + f.y } : null; } });
  /** The stair props, and the floors of the ways' buildings with their walls, to smooth a line by. */
  async function floorsOf(ways: { nodes: NavNode[] }[]) {
    const blds = new Set(ways.flatMap((o) => o.nodes.map((n) => campus.buildingOf(n.floorId)).filter((b) => !!b)));
    const [stairs] = await Promise.all([hooks.stairs().catch(() => () => []), // without props a stair keeps the straight hop
      ...[...blds].map((b) => hooks.fill(b).catch(() => undefined))]); // without walls a floor keeps the graph's path
    return stairs;
  }

  /** Walk way i: its line on top in the route colour, its readout, and the other ways listed beside it. */
  function choose(i: number) {
    const w = lines.highlight(i);
    if (!w) return;
    hooks.endWalk();
    const r = ui.get().route!, { meters, seconds, outside, stairs, nodes } = w.o, emergency = w.o.emergency.length;
    const floorIds = [...new Set(nodes.map((n) => n.floorId))];
    const legs = nodes.map((n) => campus.buildingOf(n.floorId)?.id ?? "outside").filter((v, i, a) => v !== a[i - 1]);
    hooks.select(legs.length === 1 && legs[0] !== "outside" ? legs[0] : null, false);
    if (floorIds.length === 1) hooks.showFloor(floorIds[0]);
    hooks.startWalk(w.path, w.o.meters); // after the pick: on the 2D map it opens the way's buildings
    const blds = legs.filter((b) => b !== "outside").filter((b, i, a) => b !== a[i - 1]); // the way outside between them is its own line
    const alts = lines.ways.flatMap((x, k) => (k === i ? [] : [{ i: k, kind: x.o.kind, meters: x.o.meters, seconds: x.o.seconds, outside: x.o.outside, stairs: x.o.stairs, locked: x.o.locked.length, unsure: x.o.unsure.length, emergency: x.o.emergency.length,
      through: [...new Set(x.o.entries.map((e) => e.b).filter((b) => shut.has(b) && !w.o.entries.some((e) => e.b === b)))] }])); // what this way's warnings already say is left out
    const names = [...r.stops.map(spotName), ...(r.loop ? [""] : [])], reached = names.length > 1 ? lines.reached : [w.path.length - 1];
    const steps = stepsOf(w.path, names.map((name, k) => ({ i: reached[k], name })), r.loop);
    const best = bestWay && { meters: bestWay.meters, seconds: bestWay.seconds, outside: bestWay.outside, stairs: bestWay.stairs, same: bestWay.nodes.map((n) => n.id).join() === nodes.map((n) => n.id).join() };
    ui.set({ route: { ...r, best, steps, guess: guessedDoors(w.path, reached), short: w.o.short, busy: false, msg: "", stuck: w.o.stuck, meters, seconds, outside, stairs, locked: doorsSay(w.o.locked), unsure: doorsSay(w.o.unsure), emergency, ground: groundSay(w.o.ground, ui.get().prefs.stairs === Infinity), groundDay: osmDay, areas: w.o.areas, alts,
      via: blds.length > 1 ? blds.join(" › ") : legs.length === 1 && floorIds.length > 1 ? `${floorIds.length} floors` : "",
      warnings: ui.get().facts ? warnings(w.o.entries, wayInHours, leave, ui.get().pace) : [], shut: [...round].filter((b) => !legs.includes(b)), buildings: [...new Set(blds)], passed: passed([...new Set(blds)], [r.from, ...r.stops]) } });
    lines.mark();
  }

  /** The other ways as the plan listed them, while they are hidden; and whether the walk has shown since they were. */
  let others: RouteAlt[] | undefined, walked = false;
  /** The walk started (played, moved along, or a route view): only the chosen way shows, with no chip. Off: back on the plan, all are offered again. */
  function settle(on: boolean) {
    lines.settle(on);
    offered = !on;
    const r = ui.get().route;
    if (on) (others = r?.alts), (walked = walking(ui.get()));
    if (r) ui.set({ route: { ...r, alts: on ? undefined : others } });
    redraw();
  }
  ui.subscribe(() => {
    const { walk: w, pace } = ui.get(), on = walking(ui.get());
    if (lines.ways.length < 2) return;
    if (w && (w.playing || w.view !== "map" || w.s > SETTLE_M)) return void (lines.alone || settle(true));
    if (!lines.alone) return lines.timeChips(pace);
    walked ||= on;
    if (on || !walked) return; // by GPS alone they stay hidden: a fix that jumps back would flash them
    settle(false);
  });

  /** Outdoor saved (set by hand) is kept; else it follows the weather (the calendar without it) or Fastest, and is never saved. */
  let mode: OutdoorMode = "weather", iced = 1;
  /** What Best is now. */
  const bestPrefs = () => {
    const w = routeWeather(), d = defaultPrefs(season(sceneDate(location.search)) === "winter");
    return w ? { ...d, outdoor: toK(weatherLean(w)) } : d;
  };
  const auto = () => (mode === "fastest" ? { ...bestPrefs(), outdoor: fastestOutdoor(routeWeather()) } : bestPrefs());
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
    if (r) routeTo(r.from, r.stops, offered, r.listed, r.loop);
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

  const { endsOf, ...walks } = placeWalks(campusFinder, navPlace);
  reachLayer({ scene, redraw }, campus, campusFinder, navPlace, hooks.look);
  joinedLayer({ scene, redraw }, campus, campusFinder);
  meetLayer({ scene, redraw }, campus, campusFinder, endsOf, hooks.frame);

  return {
    standAt: async (s: Spot | BuildingRef) => (await endsOf(s))[0]?.at ?? null,
    /** What the user asks for starts with its plan; found again on the way (resume, avoidAhead, the weather), its walk goes on. */
    to: (from: Spot, to: Spot) => (ui.set({ going: false }), routeTo(from, [to])),
    /** Several stops, or a round trip; `listed`: visit them in this order, else in the shortest. */
    tour: (from: Spot, stops: Spot[], listed: boolean, loop: boolean) => (ui.set({ going: false }), routeTo(from, stops, true, listed, loop)),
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
      if (r && (!samePrefs(old, now) || was !== pace)) routeTo(r.from, r.stops, offered, r.listed, r.loop);
    },
    /** Go round these buildings where there is a way: the current route found again. */
    goRound(around: string[]) {
      ui.set({ around });
      const r = ui.get().route;
      if (r) return routeTo(r.from, r.stops, offered, r.listed, r.loop);
    },
    /** Plan to leave at `at` (ms), null for now: the current route found again for that time. */
    setLeaveAt(at: number | null) {
      ui.set({ leaveAt: at });
      const r = ui.get().route;
      if (r) routeTo(r.from, r.stops, offered, r.listed, r.loop);
    },
    /** Drop the route and its readout. */
    clear: () => (routeToken++, dropRoute(), avoid.clear(), ui.set({ route: null, leaveAt: null, around: [] })), // a planned time shows only on a route: none left behind
    /** The route ahead is blocked or unsafe: avoid its next AVOID_M from the walker, and route again from there, back the way they came
     *  first when that is the way round. */
    avoidAhead(w: { nodes: NavNode[]; track: Track; s: number }) {
      const r = ui.get().route, nodes = lines.chosen?.o.nodes;
      if (!r || r.busy || !nodes || nodes.length < 2) return;
      const { i, p } = w.track.at(w.s), shut = ahead(nodes, w.nodes, w.track.cum, w.s, AVOID_M), [behind] = shut;
      for (const [e, fence] of along(whole, shut, (id) => campus.floor(id)?.walls)) avoid.set(e, fence);
      const name = "kind" in r.from && r.from.kind === "here" ? r.from.name : "Where you are";
      if (w.s < 1) return routeTo(r.from, r.stops, false, r.listed, r.loop);
      const [x, z] = climbs(w.nodes[i], w.nodes[i + 1]) ? behind.point : [p[0], p[2]]; // up a flight there is no floor to stand on
      return resume({ kind: "here", name, sub: "On the route", x, z, floorId: behind.floorId, first: behind.id.split("~")[0] }, i);
    },
    ...walks,
    /** The walk between two buildings on the user's preferences, on a day not known: none counts as closed. Null when there is no way. */
    async walkBetween(a: BuildingRef, b: BuildingRef) {
      const { ends, walksTo } = placeWalks(campusFinder, navPlace, ui.get().prefs), at = await ends(a, [b]);
      return "miss" in at ? null : (await walksTo([at.from], at.stops[0]))[0]?.walk ?? null;
    },
    detours: stopSearch({ campusFinder, navPlace, endsOf, tripRound, slip }),
    /** The ways to a place for its directions sheet (sheet/), with no route on screen. For guests on another day: neither the host's own
     *  preferences nor today's weather count. */
    async sheet(to: Spot | BuildingRef, stepFree: boolean, triangles: Triangles) {
      const [{ findSheet }] = await Promise.all([import("./sheet/ways"), campusFinder()]);
      const find = navigator(whole), prefs = stepFree ? { ...BEST, stairs: Infinity } : BEST;
      return findSheet(to, { find, navPlace, prefs, walks: placeWalks(async () => find, navPlace, prefs), graph: whole, triangles, told: async (nodes, name) => {
        const path = lines.pathOf(nodes, await floorsOf([{ nodes }])), i = path.length - 1;
        return { path, steps: stepsOf(path, [{ i, name }]), guess: !!guessedDoors(path, [i]) };
      } });
    },
    /** A route will be asked for soon: what the first one waits for is made meanwhile, a little at a time. */
    ready: () => void campusFinder(false).then((find) => paced(find.ready(ui.get().prefs), turns, "route finder")).catch(console.error),
    /** Forget the finder: a route asked for while loading only knew the buildings in by then. */
    reset: () => void (finder = null),
    restack: lines.restack,
    height: lines.height,
    slopes: lines.slopes,
    depthTest: lines.depthTest,
  };
}
