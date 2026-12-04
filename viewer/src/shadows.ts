// The sun's shadow fit: one square over the whole campus, or (high quality) the ground in view once the camera rests,
// which puts the same shadow map texels on a much smaller area so shadows are sharp up close.
import * as THREE from "three";

/** ms the camera must rest before the shadows are refit to the view, so a pan or zoom renders the shadow map once, not every frame. */
const REST = 250;
/** m added round the seen ground: roofs at the view's edges stand off it, and the view's own shadows come from just outside it. */
const MARGIN = 40;

/** A shadow square: half-size r around x, y, z. */
export interface Fit { x: number; y: number; z: number; r: number }

const ndc = new THREE.Vector3();
/** Square round the ground (plane y = gy) the camera sees; null when the view reaches the horizon or the camera is below the plane. */
export function viewFit(camera: THREE.Camera, gy: number): Fit | null {
  const o = camera.position, hits: number[][] = [];
  for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    // a point at ndc depth 0.5 is in front of the camera for standard and reversed depth alike
    const d = ndc.set(x, y, 0.5).unproject(camera).sub(o), t = (gy - o.y) / d.y;
    if (!(t > 0)) return null;
    hits.push([o.x + d.x * t, o.z + d.z * t]);
  }
  const xs = hits.map((h) => h[0]), zs = hits.map((h) => h[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  return { x: cx, y: gy, z: cz, r: Math.max(...hits.map(([x, z]) => Math.hypot(x - cx, z - cz))) + MARGIN };
}

/** f with r rounded up to a power of √2 and the centre moved to whole texels of a size-texel map along the shadow camera's
 *  axes u, v: refits at a similar zoom then reuse the same texel grid, so shadow edges do not crawl between rests. */
export function snapFit(f: Fit, u: THREE.Vector3, v: THREE.Vector3, size: number): Fit {
  const r = 2 ** (Math.ceil(Math.log2(f.r) * 2) / 2), texel = (2 * r) / size;
  const c = new THREE.Vector3(f.x, f.y, f.z);
  const du = Math.round(c.dot(u) / texel) * texel - c.dot(u), dv = Math.round(c.dot(v) / texel) * texel - c.dot(v);
  c.addScaledVector(u, du).addScaledVector(v, dv);
  return { x: c.x, y: c.y, z: c.z, r };
}

/** Fits the sun's shadow camera (sun.target must be in the scene). groundY: ground height under a point, for the view fit. */
export function sunShadows(renderer: THREE.WebGLRenderer, sun: THREE.DirectionalLight, camera: THREE.Camera, groundY: (x: number, z: number) => number) {
  const dir = sun.position.clone().normalize();
  // the shadow camera's x and y axes, as Object3D.lookAt builds them from the light's direction and +y up
  const u = new THREE.Vector3(), v = new THREE.Vector3();
  const axes = () => (u.set(0, 1, 0).cross(dir).normalize(), v.copy(dir).cross(u));
  axes();
  let whole: Fit = { x: 0, y: 0, z: 0, r: 1000 }, cur: Fit = { ...whole, r: 0 };
  const seen = new THREE.Matrix4(), vp = new THREE.Matrix4();
  let moved = 0;

  /** Put the shadow camera on f; the depth range stays the campus fit's, so casters and the bias in metres do not change. */
  function apply(f: Fit) {
    if (f.x === cur.x && f.y === cur.y && f.z === cur.z && f.r === cur.r) return false;
    cur = f;
    sun.target.position.set(f.x, f.y, f.z);
    sun.position.copy(dir).multiplyScalar(whole.r * 2).add(sun.target.position);
    Object.assign(sun.shadow.camera, { left: -f.r, right: f.r, top: f.r, bottom: -f.r, near: 1, far: whole.r * 4 });
    sun.shadow.camera.updateProjectionMatrix();
    renderer.shadowMap.needsUpdate = true;
    return true;
  }
  /** The view's snapped fit, or null where only the campus fit covers the view. */
  function view() {
    const f = viewFit(camera, groundY(camera.position.x, camera.position.z));
    const s = f && snapFit(f, u, v, sun.shadow.mapSize.x);
    return s && s.r < whole.r ? s : null;
  }
  return {
    /** Fit a square of half-size r round the origin: the campus. */
    fit(r: number) {
      whole = { x: 0, y: 0, z: 0, r };
      cur = { ...whole, r: 0 }; // the depth range changed: reapply even an equal square
      apply(whole);
    },
    /** Move the sun to direction d (unit, towards it): the next frame refits and re-renders the shadow map. */
    aim(d: THREE.Vector3) {
      dir.copy(d);
      axes();
      cur = { ...cur, r: 0 };
    },
    /** Call every frame; sharp: fit to the view once the camera rests. True when the shadow map must re-render. */
    frame(now: number, sharp: boolean) {
      camera.updateMatrixWorld();
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      if (!vp.equals(seen)) (seen.copy(vp), (moved = now));
      const want = (sharp && view()) || whole;
      if (now - moved >= REST) return apply(want);
      // moving: keep the fit while it still covers the view, else the whole campus until the camera rests
      const covered = Math.hypot(want.x - cur.x, want.z - cur.z) + want.r <= cur.r;
      return !covered && apply(whole);
    },
  };
}
