import * as THREE from "three";
import type { NavGraph } from "../../../../schema/floorplan";
import type { Built, BuiltFloor } from "../../campus/scene";
import { lampLit, propLift, propMask, stairRise, STOREY } from "../../interior/propMeshes";
import type { walkClip } from "../../interior/walkClip";
import { indoorSide, wallSide, type Door } from "../doors";
import { dress } from "../dressing/dressing";
import { buildHall } from "../hall/build";
import { ACROSS, FACADE, FOOT_FLOOR, HALL_FLOOR, HALL_LEVELS, STAIR, STONE_FLOOR, hallCut, hallFromC, inCorridor, obstacles, overRail, prism, reachesIn, reshape, setBack, setBackFloor } from "../hall/plan";
import type { Steps } from "../../paced";
import { locationOf } from "../places";
import { isolate } from "./isolate";
import { decorate } from "./surfaces/decor";
import { without } from "./surfaces/faces";
import { tallScene } from "./tallScene";
import { unrailed, voids, type Tall } from "./tallData";
import { navigation } from "./walking/navigation";
import { mouths } from "./walking/strays";
import { whereabouts } from "./where";
import type { Fixture } from "./lighting";
import { atEnd, bars, blind, extended, gone, inWay, joints, meets, nudge, open, openings, thresholds as endings } from "../links/passage";
import { portals, shaft } from "../links/portal";
import { bend, lift } from "../links/bend";
import { linkAt, shutDoors } from "../links/shut";
import { opened, outerWalls, shellStart, type Opening } from "./walking/partitions";
import type { Style } from "./surfaces/looks";
import { readyFinishes } from "./surfaces/textures/finishes";
import { CEILING } from "./surfaces/slabs";
import { shafts } from "../stairs/shaft";
import { storey } from "../stairs/storey";
import { corners, holesIn, inBox, lid, wallTop, within, without as cutOut, type Well } from "../stairs/wells";

/** `start`: where the walker lands, set by travel.ts on the way in. */
export type Opened = ReturnType<typeof openFloor> extends Steps<infer O> ? O : never;

/** Keep the map selection intact. Isolate just this storey, including in buildings with overlapping mezzanines.
 *  ENG floor 01 is walked through the Engineering hall (explore/hall) instead of the plan's closed rooms 122 and 135.
 *  Other halls keep the plan and are dressed on it (explore/dressing).
 *  Built in steps (paced.ts), and in the scene only with the last one: a build given up half way leaves nothing behind.
 *  `passed`: openings to cut besides the links' own. `party`: its outer walls with another building right behind, a scan's walls that stand in one (data/party_walls.json). `doors`: the floor's own, `name(code)`: what a link's sign says, `use(room)`: what a room's sign says under its number. `wells`: the building's stairs, to walk on; without them they are scenery. `style`: how it is drawn; `plain` leaves out the lamps, the textures and the halls' furniture. */
export function* openFloor(b: Built, f: BuiltFloor, graph: NavGraph, clip: ReturnType<typeof walkClip>, lights: Fixture[], spaces: Tall[], doors: Door[], name: (code: string) => string, use: (room: string) => string | undefined, passed: Opening[] = [], party: number[] = [], wells: Well[] = [], style: Style = { finish: "painted", rooms: {} }) {
  const level = HALL_LEVELS[f.id], cut = level != null && f.walls ? hallCut(f.id) : null, furnished = style.finish !== "plain";
  const parts = new THREE.Group(), dressed = dress(b, { ...f, group: parts }, spaces); // `parts`: what is built, until the last step
  // The walked copy of floor 01: the plan's walls with the hall opened, and its rooms part of the open floor. The floor itself is not touched.
  const areas = f.areas?.map((a) => (a.label === "122" || a.label === "135" ? { kind: "corridor" as const, ring: a.ring } : a));
  if (reachesIn(f.id)) party = setBack(f.id, party);
  const ways = joints(doors), through = ways.map((w) => w.way), widened = (o: BuiltFloor) => extended(o, through, party);
  const drawn: BuiltFloor = cut && f.id === HALL_FLOOR ? { ...f, areas, ...reshape(f.walls!, shellStart(f)) } : dressed?.shown ?? (reachesIn(f.id) && f.walls ? setBackFloor(f, shellStart(f)) : f);
  // openings the plan's outline lacks: no floor, no ceiling, no railings drawn as walls, and no way in but the flights
  const missing = voids(spaces, f.id), railless = (o: BuiltFloor): BuiltFloor => (missing.length && o.walls ? { ...o, ...unrailed(o.walls, shellStart(o), spaces, f.id) } : o);
  const flights = wells.filter((w) => w.from === f.id || w.to === f.id).flatMap((w) => w.slopes.map((p) => corners(p, 0.5)));
  const own = railless(drawn), wide = widened(own), shown = wide.f;
  yield;
  const nav = navigation(shown, graph, cut ? obstacles(level, furnished) : reachesIn(f.id) ? inCorridor : dressed?.obstacles(furnished), through, cutOut(missing, flights), (x, z) => dressed?.ground?.(x, z, 0) != null);
  yield;
  const base = f.id === HALL_FLOOR ? railless(dressed?.shown ?? f) : own, spread = own === base ? wide : widened(base), plan = spread.f, walls = plan.walls ?? new Float32Array(), shell = shellStart(plan);
  const past = shell === walls.length ? party : [], box = outerWalls(shown); // of a scan
  const thresholds = doors.filter((d) => !open(d)).map((d) => (d.to && wallSide(nav, d, walls, shell)) || indoorSide(nav, d));
  const links = thresholds.filter((t) => t.door.to).map((t) => linkAt(t, name(t.door.to!.split("/")[0]), walls, shell, nav.world));
  const gaps = [...links.map((l) => l.gap), ...through.flatMap(openings), ...passed];
  if (style.finish !== "plain") yield* readyFinishes(b.id);
  const portal = portals(through, ways.map((w) => name(w.door.to!.split("/")[0])), b.id), shut = shutDoors(links);
  yield;
  const stairs = storey(wells, f.id, dressed?.ground, dressed?.openings), taken = gone(through);
  const over = [...new Set(stairs.up.map((w) => w.to))].flatMap((to) => holesIn(wells, to, f.id));
  const holes = { floor: [...taken.floor, ...holesIn(wells, f.id), ...missing], ceiling: [...taken.ceiling, ...over, ...missing, ...cut?.open ? [cut.open] : []], wallTop: wallTop(stairs.up) };
  yield;
  const plain = cut ? wells.filter((w) => w.prop.x !== STAIR.x || w.prop.z !== STAIR.z) : wells; // the hall draws what is round its own stair
  const well = shafts(plain, f.id, plain.length < wells.length ? storey(plain, f.id) : stairs, f.walls ?? new Float32Array(), CEILING, (id) => b.floors.find((o) => o.id === id)?.level ?? "");
  parts.add(portal.group, shut.group, well.group);
  yield;
  const tall = yield* tallScene(dressed ? { ...b, floors: dressed.floors } : b, { ...plan, group: parts }, dressed?.spaces ?? spaces, shaft(through));
  const none = (i: number) => !!(tall?.open(i) || dressed?.glazed(spread.from(i))) || f.id === STONE_FLOOR && overRail(walls, i), bareWall = (i: number) => none(i) || !!spread.solid(i); // no facade there
  const held = (l: Fixture) => [-0.5, 0, 0.5].every((k) => !holes.ceiling.some((h) => within(h, l.x + k * l.length * Math.cos(l.yaw), l.z - k * l.length * Math.sin(l.yaw)))); // no lamp half over a stairwell
  const lit = (l: Fixture) => held(l) && (cut && f.id === HALL_FLOOR ? !cut.inside(l.x, l.z) : true) && (tall?.lit(l.x, l.z) ?? true) && (dressed?.lit(l.x, l.z) ?? true);
  const outerGaps = [...through.flatMap(endings), ...mouths(shown.areas, box)], left = opened(walls, shell, gaps, outerGaps);
  const framed = dressed ? { ...graph, nodes: graph.nodes.filter((n) => n.floorId !== f.id || n.kind !== "door" || !dressed.replaces(...n.point)) } : graph;
  yield;
  const from = parts.children.length, hall = cut || f.id === STONE_FLOOR ? buildHall(f.y, furnished) : null, undress = dressed?.build((id) => holesIn(wells, id), furnished), dressing = parts.children.slice(from);
  yield;
  const where = whereabouts(own, graph, nav.world);
  yield;
  const decor = decorate(shown, framed,lights.filter(lit), cut ?? undefined, { holes: tall?.holes ?? [], open: (i) => none(i) || !!wide.solid(i), solid: blind(left, (i) => (none(i) ? 0 : spread.solid(i))).filter(([a, b]) => !cut?.inside((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)), past }, gaps, {
    where: { code: b.id, name: b.name, level: f.level }, use, exits: doors.filter((d) => !d.to && !ways.some((w) => bars(w, d))),
    links: [...links.map((l) => ({ name: l.name, at: l, inner: l.t.door.inner })), ...ways.map(({ door, way }) => ({ name: name(door.to!.split("/")[0]), at: way, inner: door.inner }))],
  }, holes, outerGaps, style);
  // Its last step hides the plain floor's walls. What that floor shows is read right before: the map may change it between two steps.
  let before = new Map<THREE.Object3D, boolean>(), made = { done: false } as ReturnType<typeof decor.next>;
  while (!made.done) {
    yield;
    clip.facade(undefined); // a route's plain facade of the wait: taken off later, it would put the shell back over the finished one
    before = new Map(f.group.children.map((o) => [o, o.visible]));
    made = decor.next();
  }
  const finish = made.value!;
  const outer = left.walls.filter((_, i) => i >= left.shell && !bareWall(left.from[i >> 2]));
  const bare = clip.facadeOf(f, outer, finish.clear.length ? { solid: without(outer, finish.clear), glass: finish.clear.flat() } : undefined);
  const glazing: THREE.Mesh[] = [];
  if (hall) f.group.add(hall.group);
  // No window glazing along the void and the stone wall; the plan's stair and columns there give way to the hall's.
  if (cut && f.id !== FOOT_FLOOR) for (const m of f.group.children) if (m instanceof THREE.Mesh && m.name === "facade") {
    m.material = (m.material as THREE.Material).clone();
    if (!m.material.transparent) lampLit(m.material); // a clone loses the patch
    Object.assign(m.material, { clippingPlanes: prism(FACADE), clipIntersection: true });
    glazing.push(m);
  }
  // the hall has its own stair and columns, and a link its own doors
  const replaced = (p: BuiltFloor, x: number, z: number, k: string) => p === f && (links.some((l) => Math.hypot(l.x - x, l.z - z) < 1.2) || through.some((w) => inWay(w, x, z)) ||
    !!dressed?.replaces(x, z) || !!cut?.inside(x, z) || lid(k, x, z, holes.floor));
  if (parts.children.length) f.group.add(...parts.children);
  // what this added to the floor, and what gives way to it
  const added = f.group.children.filter((o) => !before.has(o));
  const hide = [...before].filter(([o, on]) => on && (!o.visible || ["line", "fill", "shade"].includes(o.name))).map(([o]) => o);
  const rise = stairs.up.some((w) => w.rise !== STOREY) ? (x: number, z: number) => stairs.up.find((w) => inBox(w.prop, x, z, 0.5))?.rise : null;
  const unbend = bend(added, through), higher = lift(through);
  const aside = nudge(b.id);
  let on: boolean | null = null, company: Parameters<typeof among> | null = null;
  /** Put it in the scene in place of the plain floor, or take it out again. Built once, so this costs nothing. */
  function show(to: boolean) {
    if (on === to) return;
    if (on != null || to) isolate(b, f, to);
    on = to;
    for (const k of ["x", "y", "z"] as const) f.group.position[k] += (to ? 1 : -1) * aside[k];
    for (const o of added) o.visible = to;
    if (to && company) among(...company); // that turned on what the other floors drawn replace
    for (const o of hide) o.visible = !to;
    if (to) propMask.add(replaced);
    else propMask.delete(replaced);
    if (to && rise) stairRise.set(f, rise);
    else stairRise.delete(f);
    if (to && higher) propLift.set(f, higher);
    else propLift.delete(f);
  }
  /** The other floors drawn with it, of this building and the next ones. `walked`: the high spaces they share are drawn from this one. */
  function among(others: Set<string>, walked: boolean) {
    company = [others, walked];
    well.open(others);
    hall?.among(new Set([...others, f.id]));
    tall?.among(others, walked);
    for (const o of dressing) o.visible = walked;
    if (hall) hall.group.visible = walked && (!!cut || hallFromC([...others, f.id]));
  }
  hall?.among(new Set([f.id]));
  show(true);
  return {
    show, join, among, ways, stairs,
    b, f, shown, finish: style.finish, nav, where, thresholds, portal, start: { x: 0, z: 0, bearing: 0 }, location: locationOf(b, f),
    /** Whether p is where this scan ends in the next building (atEnd), but for the ways there: those have their own line. */
    ends: (p: { x: number; z: number }) => atEnd(box, past, p) && !through.some((w) => inWay(w, p.x, p.z)),
    pit: [...hall ? [(cut ?? hallCut(ACROSS)).ground] : [], ...tall?.pit ?? []],
    high: tall?.high ?? [],
    dispose() {
      show(false);
      unbend();
      bare();
      portal.dispose();
      shut.dispose();
      well.dispose();
      finish.dispose();
      tall?.dispose();
      hall?.dispose();
      undress?.();
      for (const m of glazing) (m.material as THREE.Material).dispose();
    },
  };
}

/** Open the ways between two floors drawn together: the soft light in them gives way to the other floor. */
export function join(a: Opened, b: Opened) {
  const pairs = a.ways.flatMap((w, i) => { const j = b.ways.findIndex((o) => meets(w, o)); return j < 0 ? [] : [[i, j]]; });
  function set(on: boolean) {
    for (const [i, j] of pairs) a.portal.open(i, on), b.portal.open(j, on);
  }
  set(true);
  return {
    count: pairs.length,
    dispose() { set(false); },
  };
}
