// Frames points so that all of them show in the part of the screen the overlay leaves free: a route from end to end, a room with what is around it.
import { Box3, MathUtils, Vector3, type PerspectiveCamera } from "three";
import { ui, type UIState } from "../ui/store.ts";

/** px kept free inside the free area's edges, for the tags at the ends. */
const PAD = 40;
/** m shown around the middle of the points at least, each way. */
const AROUND = 20;
/** Controls in the right-hand corners of the free area, px from its edges (minimap.ts, ui/LocateMe.tsx); phones hide the minimap over the map. */
const CORNERS = { wide: [{ top: true, w: 212, h: 212 }, { top: false, w: 368, h: 72 }], phone: [{ top: false, w: 312, h: 72 }] };
/** px the floor list takes at the right edge while a building is open (ui/later/FloorSwitcher.tsx). */
export const FLOORS = 56;

/** How far look() stands off (`away`) and where it aims (`at`), for every point to show clear of the edges, the overlay and its corner controls.
 *  `at` is `center`, or beside it for the points to end short of `edge` px at the right. `back`: from center toward the camera. Each limit is
 *  solved on its own: farther away every point moves toward the middle. */
export function fitView(points: Vector3[], center: Vector3, back: Vector3, fov: number, w: number, h: number, insets: UIState["insets"], edge = 0) {
  const b = back.clone().normalize(), right = new Vector3(0, 1, 0).cross(b).normalize(), up = b.clone().cross(right), v = new Vector3();
  const px = Math.tan(MathUtils.degToRad(fov / 2)) / (h / 2); // tangent of the view angle one px from the middle spans
  const halfW = (w - insets.left - edge) / 2, halfH = (h - insets.top - insets.bottom) / 2;
  const corners = insets.left ? CORNERS.wide : CORNERS.phone;
  const least = 60; // px: with nearly all of the map covered (a raised sheet), a route is not drawn as a dot
  const off = (at: number, room: number) => at / (Math.max(room, least) * px);
  const away = Math.max(...points.map((p) => {
    v.subVectors(p, center);
    const x = v.dot(right), y = v.dot(up);
    return v.dot(b) + Math.max(off(Math.abs(x), halfW - PAD), off(Math.abs(y), halfH - PAD),
      ...corners.map((c) => Math.min(off(x, halfW - c.w), off(c.top ? y : -y, halfH - c.h))));
  }));
  return { away, at: right.multiplyScalar((edge / 2) * px * away).add(center) };
}

/** Looking down on a room at this from the vertical, radians: at the map's usual tilt a tall building beside it stands in the way (SS before ST 148). */
export const STEEP = MathUtils.degToRad(20);

/** frame(points, shown, tilt): flies to them. The panel that names them grows as it fills in, so they are framed again when what the
 *  overlay covers changes, until the user touches anything, a link's own view is set (stop) or `shown` says they are gone. */
export function framer(camera: PerspectiveCamera, look: (at: Vector3, size: number, ms: number, tilt?: number) => void, offset: (size: number, tilt?: number) => Vector3) {
  let again: (() => void) | null = null, { insets, building } = ui.get();
  for (const e of ["pointerdown", "wheel", "keydown"]) addEventListener(e, () => (again = null), { capture: true, passive: true });
  ui.subscribe(() => {
    const s = ui.get();
    if (insets === s.insets && !building === !s.building) return;
    ({ insets, building } = s);
    again?.();
  });
  return Object.assign((points: Vector3[], shown: () => boolean, tilt?: number) => {
    const center = new Box3().setFromPoints(points).getCenter(new Vector3());
    const around = [[AROUND, 0], [-AROUND, 0], [0, AROUND], [0, -AROUND]].map(([x, z]) => new Vector3(x, 0, z).add(center));
    again = () => {
      if (!shown()) return void (again = null);
      const back = offset(1, tilt), fit = (some: Vector3[], edge = 0) => fitView(some, center, back, camera.fov, innerWidth, innerHeight, insets, edge);
      // only the points must end short of the floor list: kept clear of it too, what is around a room would be too far off for its numbers (campus/tags.ts)
      const { at, away } = fit(points, building ? FLOORS : 0);
      look(at, Math.max(away, fit(around).away) / back.length(), 1200, tilt);
    };
    again();
  }, { stop: () => (again = null) });
}
