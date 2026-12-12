import type { Stage } from "../stage";
import type { CampusScene } from "../campus/scene";
import type { campusExteriors } from "../campus/exterior";
import type { ModeHandler } from "../camera/camera";
import type { Clock } from "../life/clock";
import type { Interior, visit } from "./rooms/visit";
import { ui } from "../ui/store";
import { clockChanged } from "../life/hooks";
import { closeGround } from "../look";
import { advance, clamp, follow, jump, player } from "./motion";
import { collisions } from "./collision";
import { spawn } from "./spawn";
import { createAvatar } from "./avatar";
import { createMinimap } from "./minimap";
import { contactShadow } from "./contact";
import { footing, readFooting } from "./footing";
import { artTrail, type Progress } from "./trail";

export const rooms = { TFDL: "TFDL learning commons", ENG: "Engineering atrium", MSC: "Mac Hall food court" };
export type Explorer = {
  room: Interior | null;
  loading: boolean;
  failed: boolean;
  first: boolean;
  progress: Progress;
  minimap(el: HTMLCanvasElement | null): void;
  stick(x: number, z: number): void;
  jump(): void;
  toggle(): void;
  home(): void;
  restart(): void;
  enter(code: Interior | null): void;
  light(clock: Clock): void;
};
type Exterior = ReturnType<typeof campusExteriors>;
type Deps = { campus: CampusScene; exteriors: Exterior; refresh(): void };

/** One session per entry. Returning to the map drops the collision grid, meshes and minimap. */
export function exploreView(st: Stage, deps: () => Deps): ModeHandler {
  let active: ModeHandler | null = null;
  return {
    enter() { active = explore(st, deps()); },
    frame(dt) { active?.frame?.(dt); },
    turn(dx, dy) { active?.turn?.(dx, dy); },
    wheel(e) { active?.wheel?.(e); },
    key(e) { active?.key?.(e); },
    blur() { active?.blur?.(); },
    leave() { active?.leave?.(); active = null; },
  };
}

function explore(st: Stage, { campus, exteriors, refresh }: Deps): ModeHandler {
  const { camera, controls, labels, scene, fog, ground, redraw } = st;
  const saved = { fov: camera.fov, near: fog.near, far: fog.far, clock: ui.get().clock, mode: ui.get().mapMode, ground: ground.visible };
  const world = collisions(exteriors.triangles, campus.buildings());
  const art = artTrail(exteriors);
  const center = campus.current?.entry.center, spot = ui.get().place;
  const target = spot && "kind" in spot ? spot : center ? { x: center[0], z: center[1] } :
    camera.position.distanceTo(controls.target) < 320 ? controls.target : undefined;
  const start = spawn(world, target);
  const avatar = createAvatar(), shade = contactShadow();
  const keys = new Set<string>(), stick = { x: 0, z: 0 };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let outside = player(start), p = outside, first = false, outsideFirst = false;
  let room: ReturnType<typeof visit> | null = null;
  let draw: ReturnType<typeof createMinimap> | null = null;
  let samples: Uint8Array = new Uint8Array(), live = true, request = 0;
  let loading = false, failed = false, dirty = true, settling = 0, y = NaN;
  let progress = art.visit(p, 0);
  readFooting().then((v) => { if (live) { samples = v; dirty = true; } }, () => {}); // older or partial caches

  function clear() {
    keys.clear();
    stick.x = stick.z = p.vx = p.vz = 0;
  }

  function changePlace() {
    clear();
    dirty = true;
    y = NaN;
    (room?.scene ?? scene).add(avatar.root, shade.mesh);
    st.showRoom(room?.scene ?? null);
    sync();
  }

  async function enter(code: Interior | null) {
    const id = ++request;
    clear();
    failed = false;
    if (code) {
      loading = true;
      sync();
      try {
        const { visit } = await import("./rooms/visit");
        if (id !== request || !live) return;
        const next = visit(code);
        if (!room) outsideFirst = first;
        avatar.root.removeFromParent();
        shade.mesh.removeFromParent();
        room?.dispose();
        room = next;
        first = true;
        p = player(next.start);
        p.pitch = -0.04;
      } catch (error) {
        console.error("Could not open interior", error);
        failed = true;
      }
    } else if (room) {
      avatar.root.removeFromParent();
      shade.mesh.removeFromParent();
      room.dispose();
      room = null;
      p = outside;
      first = outsideFirst;
    }
    loading = false;
    changePlace();
  }

  function home() {
    clear();
    if (room) {
      p = player(room.start);
      p.pitch = -0.04;
    } else p = outside = player(start);
    y = NaN;
    dirty = true;
  }
  function toggle() {
    first = !first;
    if (!first) p.pitch = clamp(p.pitch, -0.4, 0.12);
    dirty = true;
    sync();
  }
  function light(clock: Clock) { ui.set({ clock }); clockChanged(); dirty = true; }
  function minimap(el: HTMLCanvasElement | null) {
    draw = el && createMinimap(el, campus, world.grid);
    dirty = true;
  }
  function sync() {
    ui.set({ explore: {
      progress, first, room: room?.code ?? null, loading, failed, minimap, enter, home, toggle, light,
      stick(x, z) { stick.x = x; stick.z = z; },
      jump() { jump(p); },
      restart() { art.reset(); home(); },
    } });
  }

  function frame(dt: number) {
    const space = room?.world ?? world;
    const moving = !!(keys.size || stick.x || stick.z || p.vx || p.vz || p.vy || p.lift);
    if (moving || dirty) {
      if (!room) st.cameraMoved();
      settling = 0.8;
    }
    else if (settling <= 0 && !progress.found && (reduced.matches || !st.graphics().motion || first)) return;
    settling -= dt;
    dirty = false;
    advance(p, space, keys, stick, dt, !!room);
    const eye = follow(p, space, first, dt, !!room);
    const floor = room ? 0 : st.y(p.x, p.z) + footing(samples, p.x, p.z);
    y = Number.isNaN(y) ? floor : floor + (y - floor) * Math.exp(-16 * dt);
    const cy = Math.max(y + eye.height + p.lift * (eye.visible ? 0.4 : 1), room ? 0.3 : st.y(eye.x, eye.z) - 0.42);
    camera.position.set(eye.x, cy, eye.z);
    camera.rotation.set(p.pitch, p.yaw, 0, "YXZ");
    camera.fov = eye.visible ? 58 : 70;
    avatar.root.position.set(p.x, floor + p.lift, p.z);
    avatar.root.rotation.y = p.facing;
    shade.place(p.x, floor, p.z, room ? null : st.y);
    shade.mesh.material.opacity = 1 - p.lift * 0.75;
    avatar.root.visible = shade.mesh.visible = eye.visible;
    if (eye.visible) avatar.update(dt, p.speed, p.lift > 0);
    if (!room) {
      const next = art.visit(p, dt), prev = progress;
      progress = next;
      if (prev.goal !== next.goal || prev.distance !== next.distance || prev.found !== next.found) sync();
      draw?.(p.x, p.z, p.yaw, next.goal);
    }
    redraw();
  }

  labels.domElement.classList.add("exploring");
  closeGround.value = true;
  fog.near = 65;
  fog.far = 530;
  ground.visible = true;
  ui.set({ mapMode: "none" });
  changePlace();
  refresh();
  const params = new URLSearchParams(location.search);
  if (saved.clock.time === "auto" && !params.has("time")) light({ ...saved.clock, time: "noon" });
  frame(0);

  return {
    frame,
    turn(dx, dy) {
      p.yaw -= dx * 0.58;
      p.pitch = clamp(p.pitch - dy * 0.48, first ? -1.22 : room ? -0.52 : -1.1, first ? 1.2 : 0.28);
      dirty = true;
    },
    wheel(e) { p.zoom = clamp(p.zoom * Math.exp(e.deltaY * 0.001), 2.6, 8); dirty = true; },
    key(e) {
      if (!/^(Key[WASDVR]|Shift(Left|Right)|Arrow(Up|Down|Left|Right)|Space)$/.test(e.code)) return;
      if (e.type === "keydown" && (e.ctrlKey || e.altKey || e.metaKey)) return;
      e.preventDefault();
      if (e.type === "keyup") { keys.delete(e.code); return; }
      if (e.repeat) return;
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
      room?.dispose();
      st.showRoom(null);
      labels.domElement.classList.remove("exploring");
      closeGround.value = false;
      fog.near = saved.near;
      fog.far = saved.far;
      camera.fov = saved.fov;
      ground.visible = saved.ground;
      ui.set({ explore: null, mapMode: saved.mode });
      if (ui.get().clock !== saved.clock) light(saved.clock);
      controls.update();
      refresh();
    },
  };
}
