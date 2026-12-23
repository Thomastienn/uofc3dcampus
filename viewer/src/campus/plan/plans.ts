// Scanned floor plans drawn as image planes: each at a low resolution, and the shown floor's in full (drawFloor.ts). The other plans are baked shapes (cutaway.ts).
import * as THREE from "three";
import type { BBox, Floor } from "../../../../schema/floorplan";
import type { BinFloor } from "../../bin";
import { toWorld, type Xform } from "../../geometry";
import { phone, type Stage } from "../../stage";
import type { BuiltFloor } from "../scene";
import { drawFloor } from "./drawFloor";

// phones: 2048 px overlay (16 MB texture) instead of 4096 (64 MB)
const OVERLAY_PX = phone ? 2048 : 4096;
// raster-only floors in the campus view: 39 of them at 1024 px is ~170 MB of GPU memory, ~43 MB at 512
const RASTER_PX = phone ? 512 : 1024; // bakeRaster.ts SIZES bakes both
const TILE = 1024; // px: the overlay uploads in pieces this size, one a frame

type FloorPrims = Pick<Floor, "primitives" | "clips">;
async function floorPrims(id: string): Promise<FloorPrims> {
  const r = await fetch(`/floors/${id}.json`);
  if (!r.ok) throw new Error(`/floors/${id}.json: ${r.status}`);
  return r.json();
}

// raster-only floors, painted and keyed at bake time by bakeRaster.ts; decoded off the main thread
const rasterPng = new THREE.ImageBitmapLoader().setOptions({ imageOrientation: "flipY", premultiplyAlpha: "none" });

export type Plans = ReturnType<typeof floorPlans>;

export function floorPlans({ renderer, redraw }: Stage) {
  function rasterPlane(img: HTMLCanvasElement | ImageBitmap, x: Xform, region: BBox, y: number) {
    const tex = new THREE.CanvasTexture(img);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    // uploaded: free the canvas backing store / decoded bitmap
    tex.onUpdate = () => (img instanceof ImageBitmap ? img.close() : (img.width = img.height = 0));
    const [x0, y0, x1, y1] = region;
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry((x1 - x0) * x.mpp, (y1 - y0) * x.mpp),
      new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.02, side: THREE.DoubleSide }),
    );
    m.rotation.set(-Math.PI / 2, 0, -(x.rot ?? 0)); // plane +y (page top) -> world -z (north), then the page's rotation
    const [cx, cz] = toWorld(x, (x0 + x1) / 2, (y0 + y1) / 2);
    m.position.set(cx, y, cz);
    return m;
  }

  /** Floor f's scan as TILE-px planes, uploaded one a frame: one 64 MB upload stalled the frame a floor showed in. */
  async function tiled(f: BuiltFloor) {
    const { primitives, clips } = await floorPrims(f.id);
    const c = await drawFloor({ primitives, clips }, f.region, OVERLAY_PX), g = new THREE.Group();
    const [x0, y0, x1, y1] = f.region, kx = (x1 - x0) / c.width, ky = (y1 - y0) / c.height;
    for (let y = 0; y < c.height; y += TILE) for (let x = 0; x < c.width; x += TILE) {
      await new Promise(requestAnimationFrame);
      const t = document.createElement("canvas");
      t.width = Math.min(TILE, c.width - x);
      t.height = Math.min(TILE, c.height - y);
      t.getContext("2d")!.drawImage(c, x, y, t.width, t.height, 0, 0, t.width, t.height);
      const m = rasterPlane(t, f.x, [x0 + x * kx, y0 + y * ky, x0 + (x + t.width) * kx, y0 + (y + t.height) * ky], 0.12);
      renderer.initTexture((m.material as THREE.MeshBasicMaterial).map!);
      g.add(m);
    }
    c.width = c.height = 0;
    return g;
  }
  const dispose = (g: THREE.Object3D) =>
    g.traverse((m) => m instanceof THREE.Mesh && ((m.material as THREE.MeshBasicMaterial).map?.dispose(), m.material.dispose(), m.geometry.dispose()));

  type Shown = { f: BuiltFloor; g: THREE.Group };
  let overlay: Shown | null = null, kept: Shown | null = null;
  let show = true;
  let token = 0;
  /** Plans drawn ahead (a route's next floor) by floor id: one at most, besides the shown one. */
  const ready = new Map<string, Promise<THREE.Group>>();

  /** Draw floor f's plan now, for a draw() soon; null drops the one drawn ahead. */
  function prepare(f: BuiltFloor | null) {
    if (!f?.raster) f = null;
    let p = f && ready.get(f.id);
    if (p) return p;
    for (const q of ready.values()) q.then(dispose, () => {});
    ready.clear();
    // a failed fetch reaches draw()'s caller; drawn ahead and never shown, it is not an error
    if (f) ready.set(f.id, (p = tiled(f))), p.catch(() => {});
    return p;
  }

  return {
    showOverlay(visible: boolean) {
      show = visible;
      if (overlay) overlay.g.visible = visible;
    },
    /** Load a raster-only floor's image into its group fg. */
    raster: (fg: THREE.Group, f: Pick<BinFloor, "id" | "x" | "region">) =>
      rasterPng.loadAsync(`/floor_png/${RASTER_PX}/${f.id}.png`).then((b) => (fg.add(rasterPlane(b, f.x, f.region, 0.05)), redraw()), (e) => console.error(f.id, e)),
    /** Drop the shown plan overlay; a draw still rendering is cancelled. It is freed once this task is over, unless draw() asked for it
     *  again: a room picked on the open floor shows that floor anew, and the floor below would flash through. */
    clear() {
      ++token;
      if (!overlay) return;
      const k = (kept = overlay);
      setTimeout(() => kept === k && ((kept = null), dispose(k.g)), 0);
      overlay.g.removeFromParent();
      overlay = null;
    },
    prepare,
    /** Render floor f's scan in full over it (the one drawn ahead, if it is f's); false when clear() came first, even if it failed. */
    async draw(f: BuiltFloor) {
      const t = token, p = kept?.f === f ? Promise.resolve(kept.g) : prepare(f)!;
      if (kept?.f === f) kept = null;
      else ready.delete(f.id);
      const g = await p.catch((e) => {
        if (t === token) throw e;
      });
      if (!g || t !== token) return (g && dispose(g), false);
      overlay = { f, g };
      g.visible = show;
      f.group.add(g);
      redraw();
      return true;
    },
  };
}
