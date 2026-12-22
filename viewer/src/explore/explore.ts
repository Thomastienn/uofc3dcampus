import { Ray, Vector3 } from "three";
import type { Stage } from "../stage";
import { groundAt } from "../dev/groundAt";
import type { campusExteriors } from "../campus/exterior";
import type { ModeHandler } from "../camera/camera";
import type { Clock } from "../life/clock";
import { ui, type Hit } from "../ui/store";
import { setClock } from "../life/hooks";
import { closeGround } from "../lighting/look";
import { roomLight } from "../interior/propMeshes";
import { SHELL_H } from "../campus/building";
import { carve } from "./indoor/carve";
import { outerWalls } from "./indoor/partitions";
import { advance, clamp, jump, player, stride, type Point, type Start } from "./motion";
import { collisions, onCampus } from "./collision";
import { spawn } from "./spawn";
import { createMinimap } from "./minimap";
import { createPlan } from "./indoor/plan";
import { aim, along, glide } from "./step";
import type { Access } from "./interiors";
import { travel, type Crossing } from "./travel";
import { buildingAt, type Hall, type Location } from "./places";
import type { Here, Near } from "./indoor/where";
import { footing, readFooting } from "./footing";

export type Explorer = {
  indoor: Location | null;
  /** The space walked in, null outdoors and until it is known. */
  here: Here | null;
  opening: string | null;
  /** The building loaded ahead, behind the nearest door. */
  next: string | null;
  /** The building drawn beside the one walked, seen through the link between them. */
  beside: string | null;
  ahead: string | null;
  failed: boolean;
  dismissError(): void;
  phasing: boolean;
  togglePhase(): void;
  minimap(el: HTMLCanvasElement | null, campus?: boolean): void;
  pick(u: number, v: number): void;
  search(q: string): Hit[];
  teleport(h: Hit): void;
  building(code: string): void;
  level(id: string): void;
  /** The nearest stairs, elevator, washroom and exit from where the walker is. */
  nearest(): Near[];
  near(n: Near): void;
  forward(): void;
  stick(x: number, z: number): void;
  home(): void;
  outside(): void;
  hall(code: Hall): void;
  light(clock: Clock): void;
};
type Exterior = ReturnType<typeof campusExteriors>;
type Deps = Access & { exteriors: Exterior; refresh(): void };

/** Eye height above the floor, metres. */
const EYE = 1.62;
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
    blur() { active?.blur?.(); },
    leave() { active?.leave?.(); active = null; },
  };
}

function explore(st: Stage, deps: Deps, drop?: Drop): ModeHandler {
  const { campus, exteriors, refresh, clip } = deps;
  const { camera, controls, labels, fog, ground, redraw } = st;
  const saved = { fov: camera.fov, reach: camera.far, near: fog.near, far: fog.far,
    clock: ui.get().clock, mode: ui.get().mapMode, ground: ground.visible };
  const world = collisions(exteriors.triangles, campus.buildings());
  const center = campus.current?.entry.center, spot = ui.get().place;
  const target = spot && "kind" in spot ? spot : center ? { x: center[0], z: center[1] } :
    camera.position.distanceTo(controls.target) < 320 ? controls.target : undefined;
  const start = drop && world.clear(drop.x, drop.z) ? drop : spawn(world, drop ?? target);
  const keys = new Set<string>(), stick = { x: 0, z: 0 };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let p = player(start), ahead: string | null = null;
  let phasing = true;
  let here: Here | null = null, asked: Point | null = null;
  let map: ReturnType<typeof createMinimap> | null = null, overview = false;
  let canvas: HTMLCanvasElement | null = null;
  const resize = new ResizeObserver(() => { dirty = true; });
  let samples: Uint8Array = new Uint8Array(), live = true;
  let dirty = true, settling = 0, y = NaN, fov = 70;
  let step: ReturnType<typeof glide> | null = null;
  /** The landing being walked to across a link. */
  let across: Start | null = null;
  const trip = travel(deps, world, start, sight, {
    begin: clear,
    arrive(sameFloor, crossing) {
      if (crossing) return crossed(crossing);
      home();
      if (sameFloor) sync();
      else changePlace();
    },
    sync,
    beside: redrawn,
  });
  readFooting().then((v) => { if (live) { samples = v; dirty = true; } }, () => {}); // older or partial caches

  function sight(x: number, z: number, dx: number, dz: number, far: number) {
    return exteriors.reach(new Ray(new Vector3(x, st.y(x, z) + EYE, z), new Vector3(dx, 0, dz)), far);
  }

  function clear() {
    if (across) ({ x: p.x, z: p.z } = across); // never left standing between two buildings
    step = across = null;
    keys.clear();
    stick.x = stick.z = p.vx = p.vz = 0;
  }

  /** Through a door: same stride and direction, standing on the floor there at once. An open link to the next building is
   * walked across. Small height steps between buildings are climbed on the way. */
  function crossed(by: Crossing) {
    const { start } = trip;
    if (trip.failed) return changePlace();
    if (by === "link") across = start;
    else {
      ({ x: p.x, z: p.z } = start);
      y = NaN;
    }
    step = null;
    changePlace();
  }

  function changePlace() {
    dirty = true;
    ahead = here = asked = null;
    ground.visible = !trip.floor;
    fog.near = trip.floor ? 55 : 65;
    fog.far = trip.floor ? 200 : 530;
    camera.far = fog.far + 15;
    minimap(canvas);
    redrawn();
  }

  /** Other floors are drawn than before. */
  function redrawn() {
    dirty = true;
    carve(trip.drawn.map(({ f }) => ({ id: f.id, outline: outerWalls(f), low: campus.y(f) - 0.3, high: campus.y(f) + SHELL_H })));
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
    fov = trip.floor || camera.aspect < 0.8 ? 70 : 59;
    p.pitch = trip.floor ? -0.055 : 0.075;
    y = NaN;
    dirty = true;
  }
  function light(clock: Clock) { setClock(clock, false); dirty = true; }
  function minimap(el: HTMLCanvasElement | null, campusMap = false) {
    resize.disconnect();
    canvas = el;
    overview = campusMap;
    map = el && (trip.floor && !overview ? createPlan(el, trip.floor.shown, trip.floor.where.marks) : createMinimap(el, campus, world.grid, () => samples));
    if (el) resize.observe(el);
    dirty = true;
  }
  function pick(u: number, v: number) {
    if (map) trip.map(map.pick(u, v, p), overview);
  }
  function sync() {
    ui.set({ explore: {
      phasing, indoor: trip.floor?.location ?? null, here, ahead,
      togglePhase() {
        phasing = !phasing;
        // A wall can contain the player when collisions resume. Return to a valid landing.
        if (!phasing) home();
        sync();
      },
      opening: trip.opening, next: trip.next, beside: trip.beside, failed: trip.failed, dismissError: trip.dismissError, minimap, pick, home, light,
      search: trip.search, teleport: trip.teleport, building(code) { void trip.building(code, p); }, outside() { void trip.leave(p); }, hall: trip.hall,
      level(id) { trip.level(id, p, -p.yaw); },
      nearest: () => trip.floor?.where.nearest(p) ?? [], near: trip.near,
      forward() {
        const d = trip.floor ? 2.5 : 6;
        walk(-Math.sin(p.yaw) * d, -Math.cos(p.yaw) * d);
      },
      stick(x, z) { step = null; stick.x = x; stick.z = z; },
    } });
  }

  function frame(dt: number) {
    const { floor: inside } = trip;
    // the lower the sun (3.3 or 1.6 at noon, stage.ts look), the more the rooms' lamps make up for it
    roomLight.value = inside ? Math.max(0, 1 - st.sun.intensity / (st.graphics().lighting ? 3.3 : 1.6)) : 0;
    const indoor = !!inside;
    // passing through walls still stops at a building's outer walls: the doors are the only ways in and out
    const space = (phasing ? inside?.nav.hull : inside?.nav.world) ?? world;
    const moving = !!(keys.size || stick.x || stick.z || p.vx || p.vz || p.vy || p.lift || step || across);
    if (moving || dirty) {
      st.cameraMoved();
      settling = 0.16;
    }
    else if (settling <= 0) return;
    settling -= dt;
    dirty = false;
    const x = p.x, z = p.z;
    const passing = !!across;
    if (across) {
      if (stride(p, across, dt)) across = null;
    } else if (!trip.crossing) {
      advance(p, space, keys, stick, dt, indoor);
      if (step && !step(p, space)) step = null;
    }
    if (!passing) {
      const pushing = p.vx || p.vz;
      trip.door(p, pushing ? p.vx : p.x - x, pushing ? p.vz : p.z - z);
      if (trip.floor !== inside) return;
    }
    const floor = inside ? campus.y(inside.f) : st.y(p.x, p.z) + footing(samples, p.x, p.z);
    y = Number.isNaN(y) ? floor : floor + (y - floor) * Math.exp(-16 * dt);
    camera.position.set(p.x, y + EYE + p.lift, p.z);
    camera.rotation.set(p.pitch, p.yaw, 0, "YXZ");
    camera.fov = fov;
    if (inside) clip.door(inside.nav.door(p), camera.position);
    if (!indoor) {
      const code = along(world.grid, p, { x: -Math.sin(p.yaw), z: -Math.cos(p.yaw) }, 45);
      const next = code && campus.get(code) ? code : null;
      if (next !== ahead) { ahead = next; sync(); }
    }
    if (inside && !(asked && Math.hypot(p.x - asked.x, p.z - asked.z) < 0.5)) {
      asked = { x: p.x, z: p.z };
      const now = inside.where.at(p); // null in a wall: still where the walker was
      if (now && (now.name !== here?.name || now.by !== here.by)) { here = now; sync(); }
    }
    map?.draw(p.x, p.z, p.yaw);
    redraw();
  }

  labels.domElement.classList.add("exploring");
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
      if (trip.opening) return;
      const r = labels.domElement.getBoundingClientRect();
      const v = (e.clientY - r.top) / r.height, indoor = !!trip.floor;
      const delta = aim(camera, y, p, (e.clientX - r.left) / r.width, v, indoor);
      const code = !indoor && along(world.grid, p, delta, delta.reach);
      if (code && campus.get(code)) return void trip.building(code, p);
      walk(delta.x, delta.z);
    },
    turn(dx, dy) {
      p.yaw -= dx * 0.58;
      p.pitch = clamp(p.pitch - dy * 0.48, -1.22, 1.2);
      dirty = true;
    },
    wheel(e) {
      fov = clamp(fov * Math.exp(e.deltaY * 0.001), 28, 85);
      dirty = true;
    },
    key(e) {
      if (!/^(Key[WASDR]|Shift(Left|Right)|Arrow(Up|Down|Left|Right)|Space)$/.test(e.code)) return;
      if (e.type === "keydown" && (e.ctrlKey || e.altKey || e.metaKey)) return;
      e.preventDefault();
      if (e.type === "keyup") { keys.delete(e.code); return; }
      if (e.repeat) return;
      step = null;
      if (e.code === "Space") jump(p);
      else if (e.code === "KeyR") home();
      else keys.add(e.code);
    },
    blur: clear,
    leave() {
      live = false;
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
      if (ui.get().clock !== saved.clock) light(saved.clock);
      refresh();
    },
  };
}
