import * as THREE from "three";
import type { NavGraph } from "../../../../schema/floorplan";
import type { Built, BuiltFloor } from "../../campus/scene";
import { lampLit, propMask } from "../../interior/propMeshes";
import type { walkClip } from "../../interior/walkClip";
import { indoorSide, leadsBack, wallSide, type Door } from "../doors";
import { dress } from "../dressing/dressing";
import { buildHall } from "../hall/build";
import { FACADE, HALL_FLOOR, HALL_LEVELS, OUT, hallCut, obstacles, prism, reshape } from "../hall/plan";
import type { Steps } from "../../paced";
import { locationOf } from "../places";
import { decorate } from "./surfaces/decor";
import { without } from "./surfaces/faces";
import { tallScene } from "./tallScene";
import type { Tall } from "./tallData";
import { navigation } from "./navigation";
import { whereabouts } from "./where";
import type { Fixture } from "./lighting";
import { ahead, linkAt, meets, opened, passages, portals } from "./links";
import { shellStart, type Opening } from "./partitions";

/** `start`: where the walker lands, set by travel.ts on the way in. */
export type Opened = ReturnType<typeof openFloor> extends Steps<infer O> ? O : never;

/** Per building with an opened floor shown: those floors, and which of its floors were on before. */
const isolated = new Map<Built, { on: Set<BuiltFloor>; was: boolean[] }>();
/** Draw only a building's opened floors, or all it had once none is. */
function isolate(b: Built, f: BuiltFloor, show: boolean) {
  const own = isolated.get(b) ?? { on: new Set(), was: b.floors.map((o) => o.group.visible) };
  if (show) own.on.add(f);
  else own.on.delete(f);
  if (own.on.size) isolated.set(b, own);
  else isolated.delete(b);
  b.floors.forEach((o, i) => { o.group.visible = own.was[i] && (!own.on.size || own.on.has(o)); });
}

/** Keep the map selection intact. Isolate just this storey, including in buildings with overlapping mezzanines.
 *  ENG floor 01 is walked through the Engineering hall (explore/hall) instead of the plan's closed rooms 122 and 135.
 *  Other halls keep the plan and are dressed on it (explore/dressing).
 *  Built in steps (paced.ts), and in the scene only with the last one: a build given up half way leaves nothing behind.
 *  `ways`: openings to cut besides the links' own. `doors`: the floor's own, `name(code)`: what a link's sign says, `use(room)`: what a room's sign says under its number. */
export function* openFloor(b: Built, f: BuiltFloor, graph: NavGraph, clip: ReturnType<typeof walkClip>, lights: Fixture[], spaces: Tall[], doors: Door[], name: (code: string) => string, use: (room: string) => string | undefined, ways: Opening[] = []) {
  const level = HALL_LEVELS[f.id], cut = level != null && f.walls ? hallCut(f.id) : null;
  const parts = new THREE.Group(), dressed = dress(b, { ...f, group: parts }, spaces); // `parts`: what is built, until the last step
  // The walked copy of floor 01: the plan's walls with the hall opened, and its rooms part of the open floor. The floor itself is not touched.
  const areas = f.areas?.map((a) => (a.label === "122" || a.label === "135" ? { kind: "corridor" as const, ring: a.ring } : a));
  const shown: BuiltFloor = cut && f.id === HALL_FLOOR ? { ...f, areas, ...reshape(f.walls!, shellStart(f)) } : dressed?.shown ?? f;
  yield;
  const nav = navigation(shown, graph, cut ? obstacles(level) : dressed?.obstacles);
  yield;
  const plan = dressed?.shown ?? f, walls = plan.walls ?? new Float32Array(), shell = shellStart(plan);
  const thresholds = doors.map((d) => (d.to && wallSide(nav, d, walls, shell)) || indoorSide(nav, d));
  const links = thresholds.filter((t) => t.door.to).map((t) => linkAt(t, name(t.door.to!.split("/")[0]), walls, shell, nav.world));
  const gaps = [...links.map((l) => l.gap), ...ways], portal = portals(links);
  parts.add(portal.group);
  yield;
  const tall = yield* tallScene(dressed ? { ...b, floors: dressed.floors } : b, { ...plan, group: parts }, dressed?.spaces ?? spaces);
  const bareWall = (i: number) => !!(tall?.open(i) || dressed?.glazed(i)); // no facade there
  const lit = (l: Fixture) => (cut && f.id === HALL_FLOOR ? !cut.inside(l.x, l.z) : true) && (tall?.lit(l.x, l.z) ?? true) && (dressed?.lit(l.x, l.z) ?? true);
  const framed = dressed ? { ...graph, nodes: graph.nodes.filter((n) => n.floorId !== f.id || n.kind !== "door" || !dressed.replaces(...n.point)) } : graph;
  yield;
  const hall = cut && buildHall(f.y), undress = dressed?.build();
  yield;
  const where = whereabouts(shown, graph, nav.world);
  const decor = decorate(shown, framed,lights.filter(lit), cut ?? undefined, tall || dressed ? { holes: tall?.holes ?? [], open: bareWall } : undefined, gaps, {
    where: { code: b.id, name: b.name, level: f.level }, use, exits: doors.filter((d) => !d.to),
    links: links.map((l) => ({ name: l.name, at: l, inner: l.t.door.inner })),
  });
  // Its last step hides the plain floor's walls. What that floor shows is read right before: the map may change it between two steps.
  let before = new Map<THREE.Object3D, boolean>(), made = { done: false } as ReturnType<typeof decor.next>;
  while (!made.done) {
    yield;
    clip.facade(undefined); // a route's plain facade of the wait: taken off later, it would put the shell back over the finished one
    before = new Map(f.group.children.map((o) => [o, o.visible]));
    made = decor.next();
  }
  const finish = made.value!;
  const left = opened(walls, shell, gaps);
  const outer = left.walls.filter((_, i) => i >= left.shell && !bareWall(left.from[i >> 2]));
  const bare = clip.facadeOf(f, outer, finish.clear.length ? { solid: without(outer, finish.clear), glass: finish.clear.flat() } : undefined);
  const glazing: THREE.Mesh[] = [];
  if (hall) {
    f.group.add(hall.group);
    // No window glazing along the void and the stone wall; the plan's stair and columns there give way to the hall's.
    for (const m of f.group.children) if (m instanceof THREE.Mesh && m.name === "facade") {
      m.material = (m.material as THREE.Material).clone();
      if (!m.material.transparent) lampLit(m.material); // a clone loses the patch
      Object.assign(m.material, { clippingPlanes: prism(FACADE), clipIntersection: true });
      glazing.push(m);
    }
  }
  // the hall has its own stair and columns, and a link its own doors
  const replaced = (p: BuiltFloor, x: number, z: number) => p === f && (links.some((l) => Math.hypot(l.x - x, l.z - z) < 1.2) ||
    !!dressed?.replaces(x, z) || !!hall && x >= OUT[0] && x <= OUT[2] && z >= OUT[1] && z <= OUT[3]);
  if (parts.children.length) f.group.add(...parts.children);
  // what this added to the floor, and what gives way to it
  const added = f.group.children.filter((o) => !before.has(o));
  const hide = [...before].filter(([o, on]) => on && (!o.visible || o.name === "line" || o.name === "fill")).map(([o]) => o);
  let on: boolean | null = null;
  /** Put it in the scene in place of the plain floor, or take it out again. Built once, so this costs nothing. */
  function show(to: boolean) {
    if (on === to) return;
    if (on != null || to) isolate(b, f, to);
    on = to;
    for (const o of added) o.visible = to;
    for (const o of hide) o.visible = !to;
    if (to) propMask.add(replaced);
    else propMask.delete(replaced);
  }
  show(true);
  return {
    show, join,
    b, f, shown, nav, where, thresholds, links, portal, start: { x: 0, z: 0, bearing: 0 }, location: locationOf(b, f),
    pit: [...cut ? [cut.ground] : [], ...tall?.pit ?? []],
    dispose() {
      show(false);
      bare();
      portal.dispose();
      finish.dispose();
      tall?.dispose();
      hall?.dispose();
      undress?.();
      for (const m of glazing) (m.material as THREE.Material).dispose();
    },
  };
}

/** Open the links between two floors drawn together. `step`: how much higher the second one is, metres. */
export function join(a: Opened, b: Opened, step: number) {
  const pairs = a.links.flatMap((l, i) => {
    const j = b.links.findIndex((o) => leadsBack(l.t.door, o.t.door));
    return j >= 0 && meets(l, b.links[j], step) ? [[i, j]] : [];
  });
  function set(open: boolean) {
    for (const [i, j] of pairs) a.portal.open(i, open), b.portal.open(j, open);
  }
  set(true);
  const mesh = passages(pairs.map(([i, j]) => [a.links[i], b.links[j]]), step);
  a.f.group.add(mesh);
  const home = [a, b].map((o) => o.f.group.position.clone());
  /** Only `o` is walked. The other floor stands a hair away from and below it, so walls and floors drawn in the same place do not flicker. */
  function walk(o: Opened) {
    const other = o === a ? b : a, { ux, uz } = o.links[pairs[0][o === a ? 0 : 1]];
    [a, b].forEach(({ f }, k) => f.group.position.copy(home[k]));
    other.f.group.position.add({ x: 0.04 * ux, y: -0.02, z: 0.04 * uz });
    for (const [i, j] of pairs) {
      const [near, far] = o === a ? [i, j] : [j, i], d = ahead(o.links[near], other.links[far]);
      // one frame where the plans touch or overlap, at the opening that comes first: two would hide the sign
      o.portal.show(near, true, d < 0 ? other.links[far] : undefined);
      other.portal.show(far, d > 0.25);
    }
  }
  return {
    walk,
    count: pairs.length,
    /** Whether the door of one of the two floors is an open way to the other. */
    through: (d: Door) => pairs.some(([i, j]) => a.links[i].t.door === d || b.links[j].t.door === d),
    dispose() {
      set(false);
      for (const [i, j] of pairs) a.portal.show(i, true), b.portal.show(j, true);
      [a, b].forEach(({ f }, k) => f.group.position.copy(home[k]));
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mesh.material.dispose();
    },
  };
}
