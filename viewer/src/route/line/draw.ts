// The ways offered as drawn on the map: their lines, time chips and climb marks, and which of them a tap meets.
import * as THREE from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import type { BoxProp, NavNode } from "../../../../schema/floorplan";
import type { CampusScene } from "../../campus/scene";
import { STOREY } from "../../interior/propMeshes";
import type { Stage } from "../../stage";
import { ui } from "../../ui/store";
import { isGate, stepsSay } from "../ground";
import type { RouteOption } from "../options";
import { minutes, type Pace } from "../prefs";
import { climb, climbing, floorChanges, type RouteNode } from "./climb";
import { onSlopes, type Slope } from "./slopes";
import { smooth, toSeg } from "./smooth";

const ROUTE_Y = 0.5; // above the nav overlay
const HIT_PX = 16; // a tap this close to another way's line picks it
/** The route's colour, and paler where it runs on another floor than the one shown. */
const ROUTE = new THREE.Color(0xc2410c), FADED = ROUTE.clone().lerp(new THREE.Color(0xffffff), 0.6);

export function routeLines({ scene, camera, labels, redraw }: Pick<Stage, "scene" | "camera" | "labels" | "redraw">, campus: CampusScene) {
  let slope: Slope | null = null;
  /** World y of a route node, on the slopes that walk view draws. */
  const height = (n: NavNode) => campus.nodeY(n) + (slope?.(n.floorId, ...n.point) ?? 0);
  const routePts = (nodes: NavNode[]) => nodes.map((n): [number, number, number] => [n.point[0], height(n) + ROUTE_Y, n.point[1]]);
  const laid = (path: RouteNode[]) => (slope ? onSlopes(path, slope) : path);
  // width in px; drawn over walls (map view, see viewChanged); its colour per point (fade below)
  const routeMat = new LineMaterial({ color: 0xffffff, vertexColors: true, linewidth: 5, depthTest: false });
  const stepMat = new LineMaterial({ color: 0xffffff, linewidth: 3, dashed: true, dashSize: 0.35, gapSize: 0.35, depthTest: false }); // rungs up the stairs
  const otherMat = new LineMaterial({ color: 0x8b95a5, linewidth: 5, depthTest: false }); // the ways not picked, under the route
  /** The ways offered (route/options.ts) with their lines and time chips; `chosen` is walked. While `alone`, only it shows, chipless.
   *  `path`: its nodes as drawn and walked, smoothed (smooth.ts). */
  let ways: { o: RouteOption; path: NavNode[]; line: Line2; chip: CSS2DObject | null; at: NavNode }[] = [];
  let chosen = 0, chipPace = "", alone = false;
  const offers = () => !alone && ways.length > 1;
  const dropWay = (w: (typeof ways)[number]) => (w.line.removeFromParent(), w.line.geometry.dispose(), w.chip?.removeFromParent());
  /** The chosen way's climb marks: a tag where it changes floor ("Stairs ↑ Floor 3"), and white rungs up its stair flights. */
  let marks: { tags: CSS2DObject[]; steps: LineSegments2 | null } = { tags: [], steps: null };
  /** The chosen way's path index where each stop is reached, in visiting order; a round trip's last is the start again. */
  let reached: number[] = [];
  const dropMarks = () => (marks.tags.forEach((t) => t.removeFromParent()), marks.steps?.removeFromParent(), marks.steps?.geometry.dispose(),
    (marks = { tags: [], steps: null }));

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
    marks.tags.push(...w.o.locked.map((n) => tag("route-locked", isGate(n) ? "Locked gate" : "Card needed", n)), ...w.o.unsure.map((n) => tag("route-locked", "May need a card", n)),
      ...w.o.emergency.map((n) => tag("route-locked", "Emergency exit", n)));
    const stepFree = ui.get().prefs.stairs === Infinity;
    for (const g of w.o.ground) {
      if (g.kind === "steps") marks.tags.push(tag("route-climb", stepsSay(g), g.at));
      if (g.kind === "barrier" && stepFree) marks.tags.push(tag("route-locked", g.why[0].toUpperCase() + g.why.slice(1), g.at));
    }
    // several stops: each one's number in the visiting order
    const stops = ui.get().route?.stops ?? [];
    if (stops.length > 1) marks.tags.push(...stops.map((_, k) => tag("route-stop", `${k + 1}`, w.path[reached[k]])));
  }
  /** Off the shown floors (another floor of a building; outdoors never), the route line pales. */
  let fadedFor: ReadonlySet<string> | null = null;
  function fade() {
    const on = (fadedFor = campus.shown);
    const off = (n: RouteNode) => !!on.size && !!campus.floor(n.floorId) && !on.has(n.floorId) && !(n.lift && on.has(n.lift.floorId));
    for (const w of ways) w.line.geometry.setColors(laid(w.path).flatMap((n) => (off(n) ? FADED : ROUTE).toArray()));
    redraw();
  }
  ui.subscribe(() => ways.length && campus.shown !== fadedFor && fade());

  /** A way's nodes as drawn and walked: smoothed by the floors' `walls`, and up its stairs. `stairs(floorId)`: a floor's stair props. */
  const pathOf = (nodes: NavNode[], stairs: (floorId: string) => BoxProp[], walls = (id: string) => campus.floor(id)?.walls): RouteNode[] => climb(smooth(nodes, walls), stairs, (n) => campus.nodeY(n, 1), STOREY);

  /** Draw the ways offered. `legs`: the one way of a trip, stop by stop; `stairs`, `walls`: as in pathOf. */
  function draw(opts: RouteOption[], legs: NavNode[][] | undefined, stairs: (floorId: string) => BoxProp[], walls?: (floorId: string) => Float32Array | undefined) {
    ways = opts.map((o, i) => {
      // each leg smoothed on its own, so the line still goes to every stop
      const path: RouteNode[] = [];
      reached = (legs ?? [o.nodes]).map((l, k) => path.push(...pathOf(l, stairs, walls).slice(k ? 1 : 0)) - 1);
      const line = new Line2(new LineGeometry().setPositions(routePts(laid(path)).flat()), routeMat);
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
    alone = false;
  }

  const v = new THREE.Vector3();
  /** Way index whose line is nearest a click, within HIT_PX; the chosen one wins where lines overlap. */
  function lineAt(e: MouseEvent) {
    const r = labels.domElement.getBoundingClientRect();
    const px = (p: number[]): [number, number] | null => {
      v.set(p[0], p[1], p[2]).applyMatrix4(camera.matrixWorldInverse);
      if (v.z >= 0) return null; // behind the camera
      v.applyMatrix4(camera.projectionMatrix);
      return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height];
    };
    const dist = (w: (typeof ways)[number]) => {
      const pts = routePts(w.path).map(px);
      let d = Infinity;
      for (let k = 1; k < pts.length; k++) if (pts[k - 1] && pts[k]) d = Math.min(d, toSeg([e.clientX, e.clientY], pts[k - 1]!, pts[k]!));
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
    const i = offers() ? lineAt(e) : -1;
    labels.domElement.style.cursor = i >= 0 && i !== chosen ? "pointer" : "";
  });

  return {
    get ways() { return ways; },
    /** The way walked; undefined with no route drawn. */
    get chosen(): (typeof ways)[number] | undefined { return ways[chosen]; },
    get reached() { return reached; },
    draw, pathOf,
    /** Way i's line on top in the route colour; returns it, undefined when there is none. Then mark(), once the route's readout is set. */
    highlight(i: number): (typeof ways)[number] | undefined {
      const w = ways[i];
      if (!w) return;
      chosen = i;
      ways.forEach((x, k) => ((x.line.material = k === i ? routeMat : otherMat), (x.line.renderOrder = k === i ? 10 : 9), x.chip?.element.classList.toggle("picked", k === i)));
      return w;
    },
    /** The chosen way's climb marks and stop numbers, and the lines' colours for the floor shown. */
    mark() {
      drawMarks();
      fade();
    },
    get alone() { return alone; },
    /** Only the chosen way shows, with no chip; or all of them again. */
    settle(on: boolean) {
      alone = on;
      ways.forEach((w, k) => ((w.line.visible = !on || k === chosen), w.chip && (w.chip.visible = !on)));
    },
    /** The minutes on the time chips, at this pace. */
    timeChips(pace: Pace) {
      if (pace === chipPace) return;
      chipPace = pace;
      for (const x of ways) x.chip!.element.textContent = `${minutes(x.o.meters, pace, x.o.seconds)} min`;
    },
    /** Drop the lines and marks. */
    clear: () => (ways.forEach(dropWay), dropMarks(), (ways = [])),
    /** Map view: a tap on another way's line or time chip walks that way (`choose`); false when it missed them (a tag under it wins). */
    pick(e: MouseEvent, choose: (i: number) => void) {
      if (!offers()) return false;
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>(".tag");
      let i = el ? ways.findIndex((w) => w.chip?.element === el) : lineAt(e);
      if (i < 0 || i === chosen) return i === chosen && !!el; // a chip: taken; the chosen line: on to the map's own pick
      choose(i);
      return true;
    },
    /** Route line again at the current floor spacing (a scale would also stretch the ground heights). */
    restack() {
      for (const w of ways) {
        w.line.geometry.dispose();
        w.line.geometry = new LineGeometry().setPositions(routePts(laid(w.path)).flat());
        w.chip?.position.set(...routePts([w.at])[0]);
      }
      drawMarks();
      fade();
    },
    height,
    /** The slopes of the floors as drawn, null where all are drawn flat; then restack(). */
    slopes: (to: Slope | null) => void (slope = to),
    /** Over walls on the map; behind them at eye level. */
    depthTest: (on: boolean) => void (routeMat.depthTest = otherMat.depthTest = stepMat.depthTest = on),
  };
}
