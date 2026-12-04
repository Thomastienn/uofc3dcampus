// Routing: the nav graphs, one route finder over the loaded campus, the route line, and the overlay's route readout.
import * as THREE from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import type { NavGraph, NavNode } from "../../../schema/floorplan";
import type { CampusScene } from "../campus/scene";
import type { Stage } from "../stage";
import { spotName, ui, type Spot } from "../ui/store";
import { merge, navigator, type Place, type Prefs } from "./nav";
import { sceneDate, season } from "../life/clock";
import { ALTERNATIVES, defaultPrefs, harder, readRoute, ROUTE_KEY, type Pace } from "./prefs";
import type { Track } from "./walk";

/** NavGraph per building and "campus" (walkways, bridges) from scripts/build_graph.py, fetched once. */
const navs = new Map<string, Promise<NavGraph>>();
export const navGraph = (id: string) =>
  navs.get(id) ?? navs.set(id, fetch(`/graph/${id}.json`).then((r) => r.json())).get(id)!;
const empty: NavGraph = { nodes: [], edges: [] };
const ROUTE_Y = 0.5; // above the nav overlay
const AVOID_M = 40; // "Avoid this way" avoids this much of the route ahead of the walker

/** What a route hands on: its walk-through, and the map's selection and camera. */
interface RouteHooks {
  startWalk(nodes: NavNode[], meters: number): void;
  endWalk(): void;
  select(id: string | null, frame: boolean): void;
  showFloor(floorId: string): void;
  look(at: THREE.Vector3, dist: number, ms: number): void;
}

export function router({ scene, y, redraw }: Stage, campus: CampusScene, hooks: RouteHooks) {
  const routePts = (nodes: NavNode[]) => nodes.map((n): [number, number, number] => [n.point[0], campus.nodeY(n) + ROUTE_Y, n.point[1]]);
  /** One route finder over every loaded building joined by the campus graph, built on first use. */
  let finder: Promise<ReturnType<typeof navigator>> | null = null;
  const campusFinder = () =>
    (finder ??= Promise.all([...campus.ids(), "campus"].map((id) => navGraph(id).catch(() => (console.warn(id, "no graph"), empty))))
      .then((gs) => navigator(merge(gs))));
  const routeMat = new LineMaterial({ color: 0xc2410c, linewidth: 5, depthTest: false }); // width in px; drawn over walls (map view, see viewChanged)
  let routeLine: Line2 | null = null;
  /** Drop the route line and its walk: back to the plain map. */
  const dropRoute = () => (routeLine?.removeFromParent(), routeLine?.geometry.dispose(), (routeLine = null), hooks.endWalk(), redraw());
  let routeToken = 0;
  /** Nav node ids the user said to avoid on the way to `avoidTo` (nav.ts AVOID); forgotten with the route or a new destination. */
  const avoid = new Set<string>();
  let avoidTo = "";

  /** Where the route finder starts or ends for a room or map place; null for a room not loaded. */
  function navPlace(s: Spot): Place | null {
    if ("kind" in s) return { id: "", floorId: s.floorId && campus.floor(s.floorId) ? s.floorId : "outdoor", x: s.x, z: s.z }; // snaps to the nearest corridor or outdoor node
    const r = campus.resolve(s);
    return r && { id: r[2][3], floorId: r[1].id, x: r[2][1], z: r[2][2] };
  }

  async function routeTo(fromRef: Spot, toRef: Spot) {
    const t = ++routeToken;
    if (spotName(toRef) !== avoidTo) avoid.clear(), (avoidTo = spotName(toRef));
    dropRoute();
    const a = navPlace(fromRef), z = navPlace(toRef);
    const say = (msg: string, busy = false) => ui.set({ route: { busy, msg, from: fromRef, to: toRef } });
    if (!a || !z) return say("That room is not loaded yet.");
    say("Finding a route…", true);
    let found, find;
    const prefs = ui.get().prefs;
    try {
      find = await campusFinder();
      found = find(a, z, prefs, avoid);
    } catch (e) {
      console.error(e);
      if (t === routeToken) say("No navigation graph (run scripts/build_graph.py).");
      return;
    }
    if (t !== routeToken) return; // a newer route was asked for while this one waited
    if (!found) return say("No route between these places.");
    routeLine = new Line2(new LineGeometry().setPositions(routePts(found.nodes).flat()), routeMat);
    routeLine.renderOrder = 10;
    scene.add(routeLine);
    hooks.startWalk(found.nodes, found.meters);
    const floorIds = [...new Set(found.nodes.map((n) => n.floorId))];
    const where = (n: NavNode) => campus.buildingOf(n.floorId)?.id ?? "outside";
    const legs = found.nodes.map(where).filter((v, i, a) => v !== a[i - 1]);
    // the same route avoiding one more thing hard, offered when it really avoids more of it
    const alts = ALTERNATIVES.flatMap(({ label, key }) => {
      const p = harder(prefs, key), r = p && find(a, z, p, avoid);
      const better = r && (key === "outdoor" ? r.outside < found.outside - 20 : r.stairs < found.stairs);
      return better ? [{ label, prefs: p, meters: r.meters, seconds: r.seconds, outside: r.outside, stairs: r.stairs }] : [];
    });
    ui.set({ route: { busy: false, msg: "", from: fromRef, to: toRef, meters: found.meters, seconds: found.seconds, outside: found.outside, stairs: found.stairs, alts,
      via: legs.length > 1 ? `via ${legs.join(" › ")}` : floorIds.length > 1 ? `${floorIds.length} floors` : "" } });
    hooks.select(legs.length === 1 && legs[0] !== "outside" ? legs[0] : null, false);
    if (floorIds.length === 1) hooks.showFloor(floorIds[0]);
    const xs = found.nodes.map((n) => n.point[0]), zs = found.nodes.map((n) => n.point[1]);
    const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    const h = legs.length === 1 ? campus.nodeY(found.nodes[0]) : y((x0 + x1) / 2, (z0 + z1) / 2);
    hooks.look(new THREE.Vector3((x0 + x1) / 2, h, (z0 + z1) / 2), Math.max(x1 - x0, z1 - z0, 40), 1200);
  }

  try {
    ui.set(readRoute(() => localStorage.getItem(ROUTE_KEY), defaultPrefs(season(sceneDate(location.search)) === "winter")));
  } catch {} // storage blocked: the defaults

  return {
    to: routeTo,
    /** New route preferences or pace: remembered, and the current route found again on new prefs. */
    setPrefs(prefs: Prefs, pace: Pace) {
      const old = ui.get().prefs;
      ui.set({ prefs, pace });
      try {
        localStorage.setItem(ROUTE_KEY, JSON.stringify({ prefs, pace }));
      } catch {} // storage blocked: they work, just not remembered
      const r = ui.get().route;
      if (r && (old.outdoor !== prefs.outdoor || old.stairs !== prefs.stairs || old.rooms !== prefs.rooms)) routeTo(r.from, r.to);
    },
    /** Drop the route and its readout. */
    clear: () => (dropRoute(), avoid.clear(), ui.set({ route: null })),
    /** The route ahead is blocked or unsafe: avoid its next AVOID_M from the walker, and route again from there. */
    avoidAhead(w: { nodes: NavNode[]; track: Track; s: number }) {
      const r = ui.get().route;
      if (!r || r.busy) return;
      const { i, p } = w.track.at(w.s);
      // at least one edge, even when the next node is farther than AVOID_M
      for (let k = i; k < w.nodes.length && (k <= i + 1 || w.track.cum[k] <= w.s + AVOID_M); k++) avoid.add(w.nodes[k].id);
      const name = "kind" in r.from && r.from.kind === "here" ? r.from.name : "Where you are";
      routeTo(w.s < 1 ? r.from : { kind: "here", name, sub: "On the route", x: p[0], z: p[2], floorId: w.nodes[i].floorId }, r.to);
    },
    /** Forget the finder: a route asked for while loading only knew the buildings in by then. */
    reset: () => void (finder = null),
    /** Route line again at the current floor spacing (a scale would also stretch the ground heights). */
    restack(nodes: NavNode[]) {
      if (!routeLine) return;
      routeLine.geometry.dispose();
      routeLine.geometry = new LineGeometry().setPositions(routePts(nodes).flat());
    },
    /** Over walls on the map; behind them at eye level. */
    depthTest: (on: boolean) => void (routeMat.depthTest = on),
  };
}
