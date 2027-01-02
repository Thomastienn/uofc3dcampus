import { Ray, Vector3 } from "three";
import type { Stage } from "../stage";
import { groundAt } from "../dev/groundAt";
import type { campusExteriors } from "../campus/exterior";
import type { BuiltFloor } from "../campus/scene";
import type { ModeHandler } from "../camera/camera";
import { LOOK_SCALE, VIEW_SCALE } from "../ui/settings/comfort";
import { actions, ui, type Hit } from "../ui/store";
import { closeGround } from "../lighting/look";
import { roomLight } from "../interior/propMeshes";
import { finishOf } from "./indoor/surfaces/textures/finishes";
import { carve } from "./indoor/carve";
import { toGpu } from "./indoor/toGpu";
import { rise, storeys } from "./links/passage";
import { advance, clamp, jump, player, stride, type Point } from "./motion";
import { collisions, onCampus } from "./collision";
import { spawn } from "./spawn";
import { readLow, readUnder } from "./under";
import { createMinimap, type NorthMap } from "./minimap";
import { createPlan } from "./indoor/plan";
import { aim, along, glide } from "./step";
import type { Access } from "./loading/interiors";
import { travel, type Crossing } from "./loading/travel";
import { buildingAt, type Hall, type Location } from "./places";
import type { Here, Near } from "./indoor/where";
import { facing, landmark, type Landmark } from "./outlook";
import { readFooting, underfoot } from "./footing";
import { needNoise } from "../life/glsl";
import { lookingUpAt, sky } from "../life/nightsky/above";
import { mouseLook } from "./controls/mouseLook";
import { footing as onFloor } from "./stairs/storey";

export type Explorer = {
  indoor: Location | null;
  /** The mouse looks round with no button held (controls/mouseLook.ts). */
  looking: boolean;
  /** The space walked in, null outdoors and until it is known. */
  here: Here | null;
  /** The building the walker faces indoors, by name. */
  faces: string | null;
  /** What they look straight at in the night sky, by name. */
  above: string | null;
  opening: string | null;
  /** The buildings made ready behind the doors round the walker. */
  ready: string[];
  /** Those drawn beside the one walked, seen through the links between them. */
  beside: string[];
  ahead: string | null;
  failed: boolean;
  dismissError(): void;
  minimap(el: HTMLCanvasElement | null, campus?: boolean): void;
  /** The map drawn now, to zoom, move and point at. */
  chart(): NorthMap | null;
  pick(u: number, v: number): void;
  search(q: string): Hit[];
  teleport(h: Hit): void;
  building(code: string): void;
  level(id: string): void;
  /** The nearest stairs, elevator, washroom and exit from where the walker is. */
  nearest(): Near[];
  near(n: Near): void;
  stick(x: number, z: number): void;
  outside(): void;
  hall(code: Hall): void;
};
type Exterior = ReturnType<typeof campusExteriors>;
type Deps = Omit<Access, "ready" | "finish"> & { exteriors: Exterior; refresh(): void };

/** Eye height above the floor, metres. */
const EYE = 1.62;
/** m: buildings this near can stand before the sky. */
const AIR = 400;
/** One session per entry. Returning to the map drops the collision grid, meshes and minimap. */
type Drop = { x: number; z: number; bearing: number; code?: string };
export function exploreView(st: Stage, deps: () => Deps): ModeHandler & { drop(e: PointerEvent): boolean } {
  let active: ModeHandler | null = null;
  let drop: Drop | undefined;
  return {
    drop(e) {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      if (!el?.closest(".labels")) return false;
      const ray = new Ray(), at = groundAt(e, st.renderer.domElement, st.camera, st.y, ray);
      if (!at || !onCampus(at.x, at.z)) return false;
      const code = el.closest<HTMLElement>(".tag[data-id]")?.dataset.id ?? deps().exteriors.pick(ray, at.distanceTo(ray.origin));
      drop = { x: at.x, z: at.z, bearing: -st.controls.getAzimuthalAngle(), code };
      return true;
    },
    enter() { active = explore(st, deps(), drop); drop = undefined; },
    frame(dt) { active?.frame?.(dt); },
    click(e) { active?.click?.(e); },
    turn(dx, dy) { active?.turn?.(dx, dy); },
    wheel(e) { active?.wheel?.(e); },
    key(e) { active?.key?.(e); },
    esc: () => !!active?.esc?.(),
    blur() { active?.blur?.(); },
    leave() { active?.leave?.(); active = null; },
  };
}

function explore(st: Stage, deps: Deps, drop?: Drop): ModeHandler {
  const { campus, exteriors, refresh, clip } = deps;
  const { camera, controls, labels, fog, ground, redraw } = st;
  const saved = { fov: camera.fov, reach: camera.far, near: fog.near, far: fog.far,
    mode: ui.get().mapMode, ground: ground.visible };
  const world = collisions(exteriors.triangles, campus.buildings());
  const center = campus.current?.entry.center, spot = ui.get().place;
  const target = spot && "kind" in spot ? spot : center ? { x: center[0], z: center[1] } :
    camera.position.distanceTo(controls.target) < 320 ? controls.target : undefined;
  const start = drop && world.clear(drop.x, drop.z) ? drop : spawn(world, drop ?? target);
  const keys = new Set<string>(), stick = { x: 0, z: 0 };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let p = player(start), ahead: string | null = null;
  let here: Here | null = null, asked: Point | null = null, faces: string | null = null, looked = { x: NaN, z: 0, yaw: 0 };
  let above: string | null = null, night = sky();
  let map: NorthMap | null = null, overview = false;
  let canvas: HTMLCanvasElement | null = null;
  const resize = new ResizeObserver(() => { dirty = true; });
  let samples: Uint8Array = new Uint8Array(), live = true;
  let dirty = true, settling = 0, y = NaN, fov = 70;
  let step: ReturnType<typeof glide> | null = null;
  /** The free floor being walked to from a stair that ends in a wall. */
  let landing: Point | null = null;
  /** Off a stair, and maybe still in the air over the floor. */
  let left = false;
  /** How the floors kept are finished, and the floor being built again as the graphics setting asks for another finish. */
  let finish = finishOf(st.graphics()), again: BuiltFloor | null = null;
  const mouse = mouseLook(labels.domElement, turn, sync);
  const trip = travel({ ...deps, ready: toGpu(st), finish: () => finishOf(st.graphics()) }, world, start, sight, {
    begin: clear,
    arrive(sameFloor, crossing) {
      if (crossing) return crossed(crossing);
      const { yaw, pitch } = p, eye = fov, redone = !!again && trip.floor?.f === again;
      again = null;
      home();
      if (redone) p.yaw = yaw, p.pitch = pitch, fov = eye;
      if (sameFloor) sync();
      else changePlace();
    },
    sync,
    beside: redrawn,
  }, readUnder().then(world.uncover, () => {})); // older or partial caches
  readLow().then(world.lower, () => {}); // as above
  readFooting().then((v) => { if (live) { samples = v; dirty = true; } }, () => {});

  function sight(x: number, z: number, dx: number, dz: number, far: number) {
    return exteriors.reach(new Ray(new Vector3(x, st.y(x, z) + EYE, z), new Vector3(dx, 0, dz)), far);
  }

  function clear() {
    step = null;
    keys.clear();
    stick.x = stick.z = p.vx = p.vz = 0;
  }

  /** Through a door: same stride and direction, standing on the floor there at once. Through an open way to the next
   * building nothing changes but the floor walked. */
  function crossed(by: Crossing) {
    const { start } = trip;
    if (trip.failed) return changePlace();
    if (by === "door") {
      ({ x: p.x, z: p.z } = start);
      y = NaN;
      step = null;
    }
    p.y = trip.floor ? 0 : world.top(p.x, p.z);
    changePlace();
  }

  function changePlace() {
    dirty = true;
    ahead = here = asked = faces = above = null;
    looked.x = NaN;
    ground.visible = !trip.floor || trip.floor.f.y >= 0; // a basement has no view out
    fog.near = 65;
    fog.far = 530;
    camera.far = fog.far + 15;
    minimap(canvas);
    redrawn();
  }

  /** Other floors are drawn than before. */
  function redrawn() {
    dirty = true;
    carve(trip.drawn.flatMap((o) => storeys(o, campus.y(o.f))));
    sync();
    refresh();
  }

  function walk(dx: number, dz: number) {
    clear();
    step = glide({ x: dx, z: dz }, reduced.matches);
  }

  function home() {
    clear();
    p = player(trip.start);
    if (trip.floor) Object.assign(p, onFloor(trip.floor.stairs, trip.floor.nav.clear, p));
    else p.y = world.top(p.x, p.z);
    fov = (trip.floor || camera.aspect < 0.8 ? 70 : 59) * VIEW_SCALE[ui.get().comfort.view];
    p.pitch = trip.floor ? -0.055 : 0.075;
    y = NaN;
    dirty = true;
  }
  function minimap(el: HTMLCanvasElement | null, campusMap = false) {
    resize.disconnect();
    canvas = el;
    overview = campusMap;
    map = el && (trip.floor && !overview ? createPlan(el, trip.floor.shown, trip.floor.where.marks, trip.floor.location, landmarks()) : createMinimap(el, campus, world.grid, () => samples));
    if (el) resize.observe(el);
    dirty = true;
  }
  /** What the small map names around a floor. */
  function landmarks(): Landmark[] {
    const station = actions.search("University station").find((h) => "kind" in h && h.kind === "station");
    return [...[...campus.buildings()].filter((b) => onCampus(b.entry.center[0], b.entry.center[1])).map((b) => landmark(b.id, b.entry.center, b.entry.size)),
      ...station && "x" in station ? [{ id: "station", tag: "CTrain", x: station.x, z: station.z, w: 20, d: 60 }] : []];
  }
  function pick(u: number, v: number) {
    if (map) trip.map(map.pick(u, v), overview);
  }
  function sync() {
    ui.set({ explore: {
      indoor: trip.floor?.location ?? null, looking: mouse.held, here, faces, above, ahead,
      opening: trip.opening, ready: trip.near, beside: trip.beside, failed: trip.failed, dismissError: trip.dismissError, minimap, chart: () => map, pick,
      search: trip.search, teleport: trip.teleport, building(code) { void trip.building(code, p); }, outside() { void trip.leave(p); }, hall: trip.hall,
      level(id) { trip.level(id, p, -p.yaw); },
      nearest: () => trip.floor?.where.nearest(p) ?? [], near: trip.visit,
      stick(x, z) { step = null; stick.x = x; stick.z = z; },
    } });
  }

  function turn(dx: number, dy: number) {
    const k = LOOK_SCALE[ui.get().comfort.look];
    p.yaw -= dx * 0.58 * k;
    p.pitch = clamp(p.pitch - dy * 0.48 * k, -1.22, 1.2);
    dirty = true;
  }

  function frame(dt: number) {
    const { floor: inside } = trip;
    roomLight.value = +!!inside;
    if (again && trip.opening) return; // the walker waits for the floor under them
    const now = finishOf(st.graphics());
    if (!trip.opening && (inside?.finish ?? finish) !== now) { // the graphics setting changed
      again = inside?.f ?? null;
      trip.redo(p, -p.yaw);
      if (again) return;
    }
    if (!trip.opening) finish = now;
    const indoor = !!inside;
    if (night !== sky()) { night = sky(); dirty = true; } // it got dark or light, or clouded over
    // inside walls, doors and furniture let the walker through; a building's outer walls do not: the doors are the only ways in and out
    const space = inside?.nav.hull ?? world, on = inside?.stairs ?? world;
    const moving = !!(keys.size || stick.x || stick.z || p.vx || p.vz || p.vy || p.lift || step);
    if (moving || dirty) {
      st.cameraMoved();
      settling = 0.16;
    }
    else if (settling <= 0) return;
    settling -= dt;
    dirty = false;
    const x = p.x, z = p.z;
    const passing = !!landing;
    if (landing) {
      if (stride(p, landing, dt)) landing = null;
    } else if (trip.crossing !== "door") {
      const was = p.y;
      advance(p, space, keys, stick, dt, indoor, on);
      if (step && !step(p, space, on)) step = null;
      // off a stair that ends in or outside the outer wall of this floor's plan: on to the floor
      left = !p.y && (left || !!was);
      if (inside && left && !p.lift) {
        left = false;
        if (!inside.nav.clear(p.x, p.z)) landing = onFloor(inside.stairs, inside.nav.clear, p);
      }
    }
    const moved = trip.climb(p);
    if (moved != null) {
      y += moved;
      changePlace();
    } else if (!passing) {
      trip.approach(p);
      const pushing = p.vx || p.vz;
      trip.door(p, pushing ? p.vx : p.x - x, pushing ? p.vz : p.z - z);
      if (trip.floor !== inside) return frame(0); // seen from there at once: no frame is missed
    }
    const floor = trip.floor ? campus.y(trip.floor.f) + p.y + rise(trip.floor.ways.map((w) => w.way), p) : st.y(p.x, p.z) + (p.y || underfoot(samples, p.x, p.z));
    y += p.shift;
    p.shift = 0;
    y = Number.isNaN(y) ? floor : floor + (y - floor) * Math.exp(-(trip.floor ? 16 : 10) * dt);
    camera.position.set(p.x, y + EYE + p.lift, p.z);
    camera.rotation.set(p.pitch, p.yaw, 0, "YXZ");
    camera.fov = fov;
    if (inside) clip.door(inside.nav.door(p), camera.position);
    if (!indoor) {
      const code = along(world.grid, p, { x: -Math.sin(p.yaw), z: -Math.cos(p.yaw) }, 45);
      const next = code && campus.get(code) ? code : null;
      if (next !== ahead) { ahead = next; sync(); }
      // named once the view rests: a ray past every building is too dear for each frame of a turn
      const rests = settling <= 0;
      const up = night && lookingUpAt(night, camera.getWorldDirection(new Vector3()), (to) => rests && exteriors.reach(new Ray(camera.position, to), AIR) < AIR);
      if (up !== above && (rests || above)) { above = rests ? up : null; sync(); }
    }
    if (inside && !(asked && Math.hypot(p.x - asked.x, p.z - asked.z) < 0.5)) {
      asked = { x: p.x, z: p.z };
      const now = inside.where.at(p); // null in a wall: still where the walker was
      if (now && (now.name !== here?.name || now.by !== here.by)) { here = now; sync(); }
    }
    if (inside && !(Math.hypot(p.x - looked.x, p.z - looked.z) < 2 && Math.abs(p.yaw - looked.yaw) < 0.1)) {
      looked = { x: p.x, z: p.z, yaw: p.yaw };
      const now = campus.get(facing(world.grid, inside.b.id, p, p.yaw) ?? "")?.name ?? null;
      if (now !== faces) { faces = now; sync(); }
    }
    map?.draw(p.x, p.z, p.yaw);
    redraw();
  }

  labels.domElement.classList.add("exploring");
  needNoise();
  closeGround.value = true;
  ui.set({ mapMode: "none" });
  home();
  changePlace();
  frame(0);
  if (drop) {
    const code = drop.code ?? buildingAt(world.grid, drop);
    if (code && campus.get(code)) trip.building(code, drop);
  } else trip.selected();

  return {
    frame,
    click(e) {
      if (trip.opening || mouse.held) return;
      const r = labels.domElement.getBoundingClientRect();
      const v = (e.clientY - r.top) / r.height, indoor = !!trip.floor;
      const delta = aim(camera, y, p, (e.clientX - r.left) / r.width, v, indoor);
      const code = !indoor && along(world.grid, p, delta, delta.reach);
      if (code && campus.get(code)) return void trip.building(code, p);
      walk(delta.x, delta.z);
    },
    turn,
    esc: mouse.esc,
    wheel(e) {
      fov = clamp(fov * Math.exp(e.deltaY * 0.001), 28, 85);
      dirty = true;
    },
    key(e) {
      if (!/^(Key[WASD]|Shift(Left|Right)|Arrow(Up|Down|Left|Right)|Space)$/.test(e.code)) return;
      if (e.type === "keydown" && (e.ctrlKey || e.altKey || e.metaKey)) return;
      e.preventDefault();
      if (e.type === "keyup") { keys.delete(e.code); return; }
      if (e.repeat) return;
      step = null;
      if (e.code === "Space") jump(p);
      else keys.add(e.code);
      if (e.code.startsWith("Key")) mouse.take();
    },
    blur: clear,
    leave() {
      live = false;
      mouse.dispose();
      resize.disconnect();
      trip.dispose();
      carve([]);
      labels.domElement.classList.remove("exploring");
      closeGround.value = false;
      roomLight.value = 0;
      fog.near = saved.near;
      fog.far = saved.far;
      camera.far = saved.reach;
      camera.fov = saved.fov;
      ground.visible = saved.ground;
      ui.set({ explore: null, mapMode: saved.mode });
      refresh();
    },
  };
}
