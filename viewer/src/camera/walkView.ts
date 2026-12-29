import * as THREE from "three";
import type { ModeHandler } from "./camera";
import { flat } from "./flat";
import { chase, turnToward, type Track } from "../route/walkthrough/walk";
import { ui } from "../ui/store";

/** Degrees up and down, as Explore indoors; more on an upright phone, which would show a strip of wall. */
const fov = (aspect: number) => (aspect < 0.8 ? 85 : 70);
export const EYE = 1.6; // m: eye height of an average adult (about 1.7 m tall)
/** Follow camera at zoom 1, m: behind and above the point it looks at, which is ahead of the walker so the next turn shows. */
const FOLLOW = { back: 30, up: 45, ahead: 8 };
/** The same on the 2D map: straight above, a hair back so the way ahead is still up the screen. */
const ABOVE = { back: 0.009, up: 90, ahead: 8 };

/** The route being walked, as the views read it: metres walked, the route's heading and the user's look offset (turn, pitch), and walk view's eye height in the world. */
export interface Walker { track: Track; s: number; yaw: number; turn: number; pitch: number; eye: number }

/** Walk view (the camera at eye height on the route) and follow view (a chase camera above and behind the walker, looking down; straight down on the 2D map).
 *  `place`: the walker or look offset changed; `moved`: the follow camera moved. */
export function routeViews(camera: THREE.PerspectiveCamera, walker: () => Walker, place: () => void, moved: () => void) {
  const turn = (dx: number, dy: number) => {
    const w = walker();
    w.turn -= dx;
    w.pitch = THREE.MathUtils.clamp(w.pitch - dy, -1.4, 1.4);
    place();
  };
  const lens = (degrees: number) => {
    if (camera.fov === degrees) return;
    camera.fov = degrees;
    camera.updateProjectionMatrix();
  };
  const mapFov = camera.fov;
  const walk: ModeHandler = {
    leave: () => lens(mapFov),
    frame() {
      lens(fov(camera.aspect));
      const w = walker(), [x, , z] = w.track.at(w.s).p;
      camera.position.set(x, w.eye, z);
      camera.rotation.set(w.pitch, w.yaw + w.turn, 0, "YXZ");
    },
    turn,
    // the wheel scrubs along the route
    wheel(e) {
      const w = walker();
      w.s = THREE.MathUtils.clamp(w.s + e.deltaY * 0.02, 0, w.track.length);
      place();
    },
  };

  /** Follow camera state: the eased walker point and heading, and the wheel's zoom (a multiple of FOLLOW). */
  const at = new THREE.Vector3(), eye = new THREE.Vector3();
  let yaw = 0, zoom = 1;
  /** Ease the follow camera toward the walker by dt seconds; renders only while it still moves. */
  function chaseCam(dt: number) {
    const w = walker(), [x, y, z] = w.track.at(w.s).p, k = 1 - Math.exp(-dt * 3); // about a second to settle after a turn
    yaw = turnToward(yaw, w.yaw + w.turn, k);
    at.lerp(eye.set(x, y, z), k);
    const from = ui.get().topDown ? ABOVE : FOLLOW, c = chase(at.toArray(), yaw, from.back * zoom, from.up * zoom, from.ahead * zoom);
    flat.walker = c.at[1];
    if (camera.position.distanceToSquared(eye.set(...c.eye)) < 1e-6) return;
    camera.position.copy(eye);
    camera.lookAt(...c.at);
    moved();
  }
  const follow: ModeHandler = {
    enter: () => chaseCam(Infinity), // start on the walker, not eased in from the map camera
    frame: chaseCam,
    turn,
    // the wheel zooms; chaseCam picks it up
    wheel: (e) => void (zoom = THREE.MathUtils.clamp(zoom * Math.exp(e.deltaY * 0.001), 0.4, 3)),
  };
  return { walk, follow };
}
