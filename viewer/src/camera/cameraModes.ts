import * as THREE from "three";
import type { MapControls } from "three/addons/controls/MapControls.js";
import { free, steps, type CameraEvent, type Mode, type ModeHandler } from "./camera";

export interface CameraHooks {
  /** Map (and flight): a click on the labels layer that was not a pan or orbit. */
  pick(e: MouseEvent): void;
  /** Esc on the map. */
  esc(): void;
  /** After each mode step, once the map camera is saved or restored, before the new mode's enter(). */
  changed(from: Mode, to: Mode): void;
  redraw(): void;
  /** Where look() puts the camera from the spot it frames, `size` m across (camera/topDown.ts). */
  offset(size: number, tilt?: number): THREE.Vector3;
}

/** The camera's one mode, its transitions, and the frame and input dispatch to the active mode's handler. */
export function cameraModes(camera: THREE.PerspectiveCamera, controls: MapControls, el: HTMLElement,
  modes: Record<Exclude<Mode, "map" | "flight">, ModeHandler>, hooks: CameraHooks) {
  let mode: Mode = "map";
  /** Map camera to return to when leaving walk, follow or drone view. */
  let saved: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null;
  /** Camera move in progress (see look); user input cancels it. */
  let flight = { t0: 0, ms: 1, p0: new THREE.Vector3(), q0: new THREE.Vector3(), p1: new THREE.Vector3(), q1: new THREE.Vector3() };
  const handlers: Record<Mode, ModeHandler> = {
    map: { click: hooks.pick, frame: () => controls.update() && hooks.redraw() },
    flight: {
      click: hooks.pick,
      frame() {
        const t = Math.min(1, (performance.now() - flight.t0) / flight.ms);
        const e = t * t * (3 - 2 * t); // smoothstep
        camera.position.lerpVectors(flight.p0, flight.p1, e);
        controls.target.lerpVectors(flight.q0, flight.q1, e);
        controls.update();
        hooks.redraw();
        if (t === 1) go("arrive");
      },
    },
    ...modes,
  };
  const active = () => handlers[mode];

  function go(e: CameraEvent) {
    for (const to of steps(mode, e)) {
      const from = mode;
      handlers[from].leave?.();
      if (from === "flight" && to === "explore") saved = { pos: flight.p1, target: flight.q1 };
      else if (free(from) && !free(to)) saved = { pos: camera.position.clone(), target: controls.target.clone() };
      else if (to === "map" && !free(from) && saved) {
        camera.position.copy(saved.pos);
        controls.target.copy(saved.target);
        controls.update();
      }
      mode = to;
      controls.enabled = free(to);
      camera.near = to === "walk" || to === "drone" || to === "explore" ? 0.1 : 1;
      camera.updateProjectionMatrix();
      hooks.changed(from, to);
      handlers[to].enter?.();
    }
  }

  /** Frame `center` from above (`tilt` from the vertical, radians); ms > 0 flies there instead of jumping. Walk and follow view keep their camera. */
  function look(center: THREE.Vector3, size: number, ms = 0, tilt?: number) {
    const pos = center.clone().add(hooks.offset(size, tilt));
    if (!free(mode)) return active().look?.(pos, ms);
    if (ms) return fly(pos, center.clone(), ms);
    controls.target.copy(center);
    camera.position.copy(pos);
    go("arrive");
  }

  controls.addEventListener("start", () => go("input"));
  addEventListener("keydown", (e) => {
    if ((e.target as HTMLElement).closest?.("input, select, textarea")) return;
    if (e.code === "Space" && (e.target as HTMLElement).closest?.("button, [role=button]")) return;
    if (e.defaultPrevented && (e.target as HTMLElement).closest?.("[popover], [role=combobox]")) return; // Escape that closed an open menu, list or popover
    if (e.code === "Escape") return active().esc?.() ? undefined : free(mode) ? hooks.esc() : go("esc");
    active().key?.(e);
  });
  addEventListener("keyup", (e) => active().key?.(e));
  addEventListener("blur", () => active().blur?.());
  // turning modes: right-drag (touch: any drag) turns the view the way the pointer moves (like a first-person game),
  // 2 pi per screen height like the map's right-drag
  let down: { x: number; y: number; id: number } | null = null, drag: { x: number; y: number; id: number } | null = null;
  el.addEventListener("pointerdown", (e) => {
    if (document.pointerLockElement) return; // the mouse looks round by itself, and cannot be captured
    down = { x: e.clientX, y: e.clientY, id: e.pointerId };
    if (!active().turn || (e.pointerType === "mouse" && e.button !== 2 && mode !== "explore")) return;
    drag = down;
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener("pointermove", (e) => {
    const turn = active().turn;
    if (!drag || e.pointerId !== drag.id || !turn) return;
    const [dx, dy] = [e.clientX - drag.x, e.clientY - drag.y].map((d) => (d * 2 * Math.PI) / el.clientHeight);
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
    turn(dx, dy);
  });
  for (const t of ["pointerup", "pointercancel"]) addEventListener(t, (e) => {
    if ((e as PointerEvent).pointerId === drag?.id) drag = null;
  });
  // MapControls blocks the right-click menu only while enabled, and it is off outside the map
  el.addEventListener("contextmenu", (e) => !free(mode) && e.preventDefault());
  // MapControls captures the pointer, so the click lands on the labels layer, not the tag
  el.addEventListener("click", (e) => {
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) <= 4) active().click?.(e); // else a pan or orbit
  });
  el.addEventListener("wheel", (e) => {
    const wheel = active().wheel;
    if (!wheel) return; // MapControls zooms
    e.preventDefault();
    wheel(e);
  }, { passive: false });

  /** Fly the map's camera to `pos`, looking at `target`; at once with reduced motion. */
  function fly(pos: THREE.Vector3, target: THREE.Vector3, ms: number) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) ms = 1;
    flight = { t0: performance.now(), ms, p0: camera.position.clone(), q0: controls.target.clone(), p1: pos, q1: target };
    go("look");
  }

  return {
    get mode() { return mode; },
    /** Where the map's camera is, is flying to, or comes back to from another view. */
    get at(): { pos: THREE.Vector3; target: THREE.Vector3 } {
      return mode === "flight" ? { pos: flight.p1, target: flight.q1 } : !free(mode) && saved ? saved : { pos: camera.position.clone(), target: controls.target.clone() };
    },
    go,
    look,
    fly,
    /** Zoom along the current sight line without changing the map tilt or compass bearing. */
    zoom(inward: boolean) {
      if (!free(mode)) return;
      const target = controls.target.clone(), offset = camera.position.clone().sub(target);
      const dist = THREE.MathUtils.clamp(offset.length() * (inward ? 0.6 : 1 / 0.6), 4, 4000);
      fly(target.clone().add(offset.setLength(dist)), target, 220);
    },
    /** Move the camera for a frame; capped like play(): no jump after a background tab. */
    frame: (dt: number) => active().frame?.(Math.min(dt, 0.1)),
  };
}
