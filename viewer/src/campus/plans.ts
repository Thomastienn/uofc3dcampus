// Floor plans drawn as image planes: the shown floor's vector plan (drawFloor.ts) and the raster-only floors.
import * as THREE from "three";
import type { BBox, Floor } from "../../../schema/floorplan";
import type { BinFloor } from "../bin";
import { toWorld, type Xform } from "../geometry";
import { phone, type Stage } from "../stage";
import { drawFloor } from "./drawFloor";
import { pool } from "./load";
import type { BuiltFloor } from "./scene";

// phones: 2048 px overlay (16 MB texture) instead of 4096 (64 MB)
const OVERLAY_PX = phone ? 2048 : 4096;
// raster-only floors in the campus view: 39 of them at 1024 px is ~170 MB of GPU memory, ~43 MB at 512
const RASTER_PX = phone ? 512 : 1024; // bakeRaster.ts SIZES bakes both

type FloorPrims = Pick<Floor, "primitives" | "clips">;
const floorPrims = async (id: string): Promise<FloorPrims> => (await fetch(`/floors/${id}.json`)).json();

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

  /** Raster-only floors, drawn after all vector geometry is in so they do not delay the first view. */
  const rasterJobs: (() => Promise<unknown>)[] = [];
  let overlay: THREE.Mesh | null = null;
  let token = 0;

  return {
    /** Queue the render of a raster-only floor into its group fg. */
    raster(fg: THREE.Group, f: Pick<BinFloor, "id" | "x" | "region">) {
      rasterJobs.push(() => rasterPng.loadAsync(`/floor_png/${RASTER_PX}/${f.id}.png`).then((b) => (fg.add(rasterPlane(b, f.x, f.region, 0.05)), redraw()), (e) => console.error(f.id, e)));
    },
    /** Draw the queued raster floors. */
    loadRasters: () => pool(rasterJobs, 2),
    /** Drop the shown plan overlay; a draw still rendering is cancelled. */
    clear() {
      ++token;
      overlay?.removeFromParent();
      if (overlay) {
        (overlay.material as THREE.MeshBasicMaterial).map?.dispose();
        overlay.geometry.dispose();
      }
      overlay = null;
    },
    /** Render floor f's vector plan over it; false when clear() came first. */
    async draw(f: BuiltFloor) {
      const t = token;
      const m = rasterPlane(await drawFloor(await floorPrims(f.id), f.region, OVERLAY_PX), f.x, f.region, 0.12);
      if (t !== token) return (m.geometry.dispose(), false);
      overlay = m;
      f.group.add(m);
      redraw();
      return true;
    },
  };
}
