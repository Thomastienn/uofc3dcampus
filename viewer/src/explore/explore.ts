import { Ray } from "three";
import type { Stage } from "../stage";
import { groundAt } from "../dev/groundAt";
import type { campusExteriors } from "../campus/exterior";
import type { ModeHandler } from "../camera/camera";
import type { Clock } from "../life/clock";
import type { Interior } from "./rooms/visit";
import { ui, type Hit } from "../ui/store";
import { setClock } from "../life/hooks";
import { closeGround } from "../look";
import { advance, clamp, follow, jump, phase, player } from "./motion";
import { collisions, onCampus } from "./collision";
import { spawn } from "./spawn";
import { createAvatar } from "./avatar";
import { createMinimap } from "./minimap";
import { createPlan } from "./indoor/plan";
import { aim, along, glide } from "./step";
import { travel, type Access } from "./travel";
import { buildingAt, type Location } from "./places";
import { contactShadow } from "./contact";
import { footing, readFooting } from "./footing";
import { artTrail, type Progress } from "./trail";

export const rooms: Record<Interior, string> = { TFDL: "TFDL learning commons", ENG: "Engineering atrium",
  MSC: "Mac Hall food court", TI: "Taylor Institute atrium" };
export const hasScene = (code: string): code is Interior => Object.hasOwn(rooms, code);
export type Explorer = {
  room: Interior | null;
  indoor: Location | null;
  opening: string | null;
  ahead: string | null;
  failed: boolean;
  dismissError(): void;
  first: boolean;
  phasing: boolean;
  togglePhase(): void;
  progress: Progress;
  minimap(el: HTMLCanvasElement | null, campus?: boolean): void;
  pick(u: number, v: number): void;
  search(q: string): Hit[];
  teleport(h: Hit): void;
  building(code: string): void;
  level(id: string): void;
  forward(): void;
  stick(x: number, z: number): void;
  jump(): void;
  toggle(): void;
  home(): void;
  restart(): void;
  enter(code: Interior | null): void;
  light(clock: Clock): void;
};
type Exterior = ReturnType<typeof campusExteriors>;
type Deps = Access & { exteriors: Exterior; refresh(): void };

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
  const { camera, controls, labels, scene, fog, ground, redraw } = st;
  const saved = { fov: camera.fov, reach: camera.far, near: fog.near, far: fog.far,
    clock: ui.get().clock, mode: ui.get().mapMode, ground: ground.visible };
  const world = collisions(exteriors.triangles, campus.buildings());
  const art = artTrail(exteriors);
  const center = campus.current?.entry.center, spot = ui.get().place;
  const target = spot && "kind" in spot ? spot : center ? { x: center[0], z: center[1] } :
    camera.position.distanceTo(controls.target) < 320 ? controls.target : undefined;
  const start = drop ?? spawn(world, target);
  const avatar = createAvatar(), shade = contactShadow();
  const keys = new Set<string>(), stick = { x: 0, z: 0 };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let p = player(start), first = true, ahead: string | null = null;
  let phasing = true, footprint = buildingAt(world.grid, p);
  let map: ReturnType<typeof createMinimap> | null = null, overview = false;
  let canvas: HTMLCanvasElement | null = null;
  const resize = new ResizeObserver(() => { dirty = true; });
  let samples: Uint8Array = new Uint8Array(), live = true;
  let dirty = true, settling = 0, y = NaN, fov = 70;
  let step: ReturnType<typeof glide> | null = null;
  const trip = travel(deps, world, start, {
    begin() {
      clear();
      // Photo scenes dispose their whole subtree on exit.
      if (trip.photo) { avatar.root.removeFromParent(); shade.mesh.removeFromParent(); }
    },
    arrive(sameFloor, crossing) {
      if (crossing && phasing) return changePlace(true);
      first = true;
      home();
      if (sameFloor) sync();
      else changePlace();
    },
    sync,
  });
  let progress = art.visit(p, 0);
  readFooting().then((v) => { if (live) { samples = v; dirty = true; } }, () => {}); // older or partial caches

  function clear() {
    step = null;
    keys.clear();
    stick.x = stick.z = p.vx = p.vz = 0;
  }

  function changePlace(crossing = false) {
    if (!crossing) clear();
    dirty = true;
    y = NaN;
    ahead = null;
    (trip.photo?.scene ?? scene).add(avatar.root, shade.mesh);
    st.showRoom(trip.photo?.scene ?? null);
    ground.visible = !trip.floor;
    fog.near = trip.floor ? 55 : 65;
    fog.far = trip.floor ? 200 : 530;
    camera.far = fog.far + 15;
    minimap(canvas);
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
    footprint = buildingAt(world.grid, p);
    fov = trip.photo || trip.floor || camera.aspect < 0.8 ? 70 : 59;
    p.pitch = trip.photo?.code === "TI" ? 0.16 : trip.photo || trip.floor ? -0.055 : 0.075;
    y = NaN;
    dirty = true;
  }
  function toggle() {
    first = !first;
    if (!first) p.pitch = clamp(p.pitch, -0.4, 0.12);
    dirty = true;
    sync();
  }
  function light(clock: Clock) { setClock(clock, false); dirty = true; }
  function minimap(el: HTMLCanvasElement | null, campusMap = false) {
    resize.disconnect();
    canvas = el;
    overview = campusMap;
    map = el && (trip.floor && !overview ? createPlan(el, trip.floor.f) : createMinimap(el, campus, world.grid, () => samples));
    if (el) resize.observe(el);
    dirty = true;
  }
  function pick(u: number, v: number) {
    if (map) trip.map(map.pick(u, v, p), overview);
  }
  function sync() {
    ui.set({ explore: {
      progress, first, phasing, room: trip.photo?.code ?? null, indoor: trip.floor?.location ?? null, ahead,
      togglePhase() {
        phasing = !phasing;
        // A wall can contain the player when collisions resume. Return to a valid landing.
        if (!phasing) home();
        sync();
      },
      opening: trip.opening, failed: trip.failed, dismissError: trip.dismissError, minimap, pick, home, toggle, light,
      search: trip.search, teleport: trip.teleport, building: trip.building, enter: trip.enter,
      level(id) { trip.level(id, p); },
      forward() {
        const d = trip.floor || trip.photo ? 2.5 : 6;
        walk(-Math.sin(p.yaw) * d, -Math.cos(p.yaw) * d);
      },
      stick(x, z) { step = null; stick.x = x; stick.z = z; },
      jump() { jump(p); },
      restart() { art.reset(); home(); },
    } });
  }

  function frame(dt: number) {
    const { photo: room, floor: inside } = trip;
    const obstacles = room?.world ?? inside?.nav.world ?? world, indoor = !!(room || inside);
    const space = phasing ? phase : obstacles;
    const moving = !!(keys.size || stick.x || stick.z || p.vx || p.vz || p.vy || p.lift || step);
    if (moving || dirty) {
      if (!room) st.cameraMoved();
      settling = first ? 0.16 : 0.8;
    }
    else if (settling <= 0 && (first || indoor || !progress.found) && (reduced.matches || !st.graphics().motion || first)) return;
    settling -= dt;
    dirty = false;
    const x = p.x, z = p.z;
    advance(p, space, keys, stick, dt, indoor);
    if (step && !step(p, space)) step = null;
    if (phasing && !room) {
      const code = buildingAt(world.grid, p);
      if (code === undefined) { p.x = x; p.z = z; step = null; }
      else if (footprint !== code && !trip.opening) {
        footprint = code;
        // Preserve direction, held keys and chase view while the active floor swaps.
        if (code !== (inside?.b.id ?? "") && (inside || campus.get(code))) {
          void trip.cross(code, p);
          if (trip.floor !== inside) return;
        }
      }
    }
    // Only the player phases. Always retract the camera before it loses sight of the avatar.
    const eye = follow(p, inside?.nav.chase ?? obstacles, first, dt, indoor);
    const floor = room ? 0 : inside ? campus.y(inside.f) : st.y(p.x, p.z) + footing(samples, p.x, p.z);
    y = Number.isNaN(y) ? floor : floor + (y - floor) * Math.exp(-16 * dt);
    const cy = Math.max(y + eye.height + p.lift * (eye.visible ? 0.4 : 1), indoor ? floor + 0.3 : st.y(eye.x, eye.z) - 0.42);
    camera.position.set(eye.x, cy, eye.z);
    camera.rotation.set(p.pitch, p.yaw, 0, "YXZ");
    camera.fov = eye.visible ? 58 : fov;
    avatar.root.position.set(p.x, floor + p.lift, p.z);
    avatar.root.rotation.y = p.facing;
    avatar.root.visible = shade.mesh.visible = eye.visible;
    if (eye.visible) {
      shade.place(p.x, floor, p.z, indoor ? null : st.y);
      shade.mesh.material.opacity = 1 - p.lift * 0.75;
      avatar.update(dt, p.speed, p.lift > 0);
    }
    if (inside) clip.door(inside.nav.door(p), camera.position);
    if (!indoor) {
      const code = along(world.grid, p, { x: -Math.sin(p.yaw), z: -Math.cos(p.yaw) }, 45);
      const next = code && campus.get(code) ? code : null;
      if (next !== ahead) { ahead = next; sync(); }
    }
    if (!indoor && !first) {
      const next = art.visit(p, dt), prev = progress;
      progress = next;
      if (prev.goal !== next.goal || prev.distance !== next.distance || prev.found !== next.found) sync();
    }
    if (!room) map?.draw(p.x, p.z, p.yaw, first || indoor ? null : progress.goal);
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
    if (code && hasScene(code)) trip.enter(code);
    else if (code && campus.get(code)) trip.building(code);
  } else trip.selected();

  return {
    frame,
    click(e) {
      if (trip.opening) return;
      const r = labels.domElement.getBoundingClientRect();
      const v = (e.clientY - r.top) / r.height, indoor = !!(trip.floor || trip.photo);
      const delta = aim(camera, y, p, (e.clientX - r.left) / r.width, v, indoor);
      const code = !indoor && along(world.grid, p, delta, delta.reach);
      if (code && campus.get(code)) return void trip.building(code);
      walk(delta.x, delta.z);
    },
    turn(dx, dy) {
      p.yaw -= dx * 0.58;
      p.pitch = clamp(p.pitch - dy * 0.48, first ? -1.22 : trip.photo || trip.floor ? -0.52 : -1.1, first ? 1.2 : 0.28);
      dirty = true;
    },
    wheel(e) {
      if (first) fov = clamp(fov * Math.exp(e.deltaY * 0.001), 28, 85);
      else p.zoom = clamp(p.zoom * Math.exp(e.deltaY * 0.001), 2.6, 8);
      dirty = true;
    },
    key(e) {
      if (!/^(Key[WASDVR]|Shift(Left|Right)|Arrow(Up|Down|Left|Right)|Space)$/.test(e.code)) return;
      if (e.type === "keydown" && (e.ctrlKey || e.altKey || e.metaKey)) return;
      e.preventDefault();
      if (e.type === "keyup") { keys.delete(e.code); return; }
      if (e.repeat) return;
      step = null;
      if (e.code === "Space") jump(p);
      else if (e.code === "KeyV") toggle();
      else if (e.code === "KeyR") home();
      else keys.add(e.code);
    },
    blur: clear,
    leave() {
      live = false;
      avatar.root.removeFromParent();
      shade.mesh.removeFromParent();
      avatar.dispose();
      shade.dispose();
      resize.disconnect();
      trip.dispose();
      st.showRoom(null);
      labels.domElement.classList.remove("exploring");
      closeGround.value = false;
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
