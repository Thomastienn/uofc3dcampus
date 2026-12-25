// A building's floor parts drawn as one THREE.BatchedMesh per material, one draw call instead of one per floor (WEBGL_multi_draw;
// without it three draws them one by one, as before). Each part stays in its floor group as an undrawn proxy: show, hide and move
// it or its floor as for any mesh, and its batch follows on the next render.
import * as THREE from "three";
import { mats, release } from "../../mesh";
import { cullOnChange } from "../../unchanged";
import { WALL_H } from "../building";

// a material shared by a batch and plain meshes (the ground's fill) would switch shader programs on every draw
/** What the plates under the floors are drawn with (cut.ts finds them by it). */
export const plate = mats.fill.clone();
const NONE = new THREE.BufferGeometry();
const m = new THREE.Matrix4(), at = new THREE.Vector3(); // scratch for sync

/** A part's `userData.below` (scene.ts showFloor): under the shown floor, dimmed. */
const BELOW = new THREE.Color("#c3c8cc"), PLAIN = new THREE.Color(1, 1, 1);

/** Parts that go with walls cut low: gone with them (the Room walls switch), and in walk view, where the walls rise over eye level. */
const CUT_ONLY = new Set(["top", "rim"]);
/** The Room walls are on. */
const walled = (floor: THREE.Object3D) => !!floor.children.find((o) => o.name === "wall")?.visible;
export function low(floor: THREE.Object3D) {
  const wall = floor.children.find((o) => o.name === "wall");
  return !!wall?.visible && wall.scale.y < WALL_H;
}

interface Item { part: THREE.Mesh; y: number; h: number; below: boolean }

class FloorBatch extends THREE.BatchedMesh {
  private items: Item[] = [];

  constructor(parts: THREE.Mesh[]) {
    const sum = (f: (g: THREE.BufferGeometry) => number) => parts.reduce((s, p) => s + f(p.geometry), 0);
    const material = parts[0].material as THREE.Material;
    super(parts.length, sum((g) => g.attributes.position.count), sum((g) => g.index?.count ?? 0), material === mats.fill ? plate : material);
    this.name = "floorBatch";
    // BatchedMesh is a Mesh, so the renderer would draw triangles: flag lines as lines
    if (material === mats.line) Object.assign(this, { isMesh: false, isLine: true, isLineSegments: true });
    for (const part of parts) {
      this.addInstance(this.addGeometry(part.geometry));
      this.items.push({ part, y: NaN, h: NaN, below: false });
      part.layers.disableAll();
      // walkClip builds the walked floor's facade from its shell: keep that one (int16 positions only until used)
      if (part.name === "shell") part.geometry.deleteAttribute("normal");
      else part.geometry = NONE;
    }
    // the GPU has the data once uploaded (the index stays: three reads it every frame)
    for (const a of Object.values(this.geometry.attributes)) (a as THREE.BufferAttribute).onUpload(release);
    cullOnChange(this as THREE.BatchedMesh);
  }

  /** `userData.cut` of the building's group (selection/shown.ts): its outside model stands round the floors, so no shell.
   *  Copy each proxy's visibility, height (floor spacing) and wall height to its instance. */
  private sync() {
    let moved = false;
    this.items.forEach((it, i) => {
      const { part } = it, floor = part.parent!, on = floor.visible && part.visible && (!CUT_ONLY.has(part.name) || low(floor)) && (part.name !== "shade" || walled(floor)) && !(part.name === "shell" && this.parent!.userData.cut);
      if (this.getVisibleAt(i) !== on) this.setVisibleAt(i, on);
      const y = floor.position.y + part.position.y, h = part.scale.y;
      const below = !!part.userData.below && part.name !== "shade"; // it multiplies the floor, which is dimmed itself
      if (below !== it.below) this.setColorAt(i, (it.below = below) ? BELOW : PLAIN);
      if (y === it.y && h === it.h) return;
      (it.y = y), (it.h = h), (moved = true);
      this.setMatrixAt(i, m.compose(at.set(part.position.x, y, part.position.z), part.quaternion, part.scale));
    });
    if (moved) this.computeBoundingSphere(); // also caches every part's bounds while the positions are still on the CPU
  }

  /** Runs on every render before culling. */
  override updateMatrixWorld(force?: boolean) {
    this.sync();
    super.updateMatrixWorld(force);
  }
}

/** Batches for a building's floor parts (each already in its floor group); add them to the building's group. */
export function floorBatches(all: THREE.Mesh[]): THREE.Object3D[] {
  const by = new Map<THREE.Material, THREE.Mesh[]>();
  for (const part of all) {
    const m = part.material as THREE.Material;
    (by.get(m) ?? by.set(m, []).get(m)!).push(part);
  }
  return [...by.values()].map((parts) => new FloorBatch(parts));
}

/** Uploads buildings' floor batches to the GPU ahead of showing them, one batch per frame into a 1x1 target, so a building opened
 *  later (a route's next one) costs no upload stall in the frame it shows. `frame()` every frame; three keeps uploaded buffers. */
export function batchWarmer(renderer: THREE.WebGLRenderer, camera: THREE.Camera) {
  const queue: THREE.Object3D[] = [], queued = new WeakSet<THREE.Object3D>();
  const target = new THREE.WebGLRenderTarget(1, 1);
  return {
    /** Queue a building group's batches (fill() made them). */
    add: (group: THREE.Object3D) => group.traverse((o) => o instanceof FloorBatch && !queued.has(o) && (queued.add(o), queue.push(o))),
    frame() {
      let o = queue.shift();
      while (o && !o.parent) o = queue.shift(); // unloaded (load.ts) while it waited: its buffers are gone
      if (!o) return;
      const { visible, frustumCulled } = o, prev = renderer.getRenderTarget();
      Object.assign(o, { visible: true, frustumCulled: false }); // the renderer uploads only what it would draw
      renderer.setRenderTarget(target);
      renderer.render(o, camera);
      renderer.setRenderTarget(prev);
      Object.assign(o, { visible, frustumCulled });
    },
  };
}
