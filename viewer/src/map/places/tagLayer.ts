// Places the map's tags (CSS2DObjects) over the 3D view, in place of CSS2DRenderer's own render: that one walks the whole scene
// graph (thousands of objects, a few hundred of them tags) three times a frame and writes every tag's style, unseen ones too.
import * as THREE from "three";
import type { CSS2DObject, CSS2DRenderer } from "three/addons/renderers/CSS2DRenderer.js";
import { treeChanges } from "../../unchanged.ts";
import { tagDeclutter } from "./declutter.ts";

/** A tag on the map. `on`: in the layer, before the camera; `x`, `y`: where its anchor is on screen (px); `d`: m² to the camera;
 *  `covered`: it gave way to another tag (declutter.ts); `drawnX`, `drawnY`, `z`: where its element was last put, and its z-index (0: due a new one). */
export interface Tag { o: CSS2DObject; el: HTMLElement; on: boolean; x: number; y: number; d: number; covered: boolean; drawnX: number; drawnY: number; z: number }

/** Returns the render. Places stay placeGap px apart (phones); size: the tags', 1 as designed. */
export function tagLayer(labels: CSS2DRenderer, scene: THREE.Scene, placeGap: number, size = () => 1) {
  const known = new WeakMap<CSS2DObject, Tag>(), at = new THREE.Vector3(), eye = new THREE.Vector3(), vp = new THREE.Matrix4();
  let tags: Tag[] = [], tree = -1, scale = 1;
  /** The tags in the scene, found again only when something joined or left it. */
  function find() {
    const was = new Set(tags);
    tags = [];
    scene.traverse((o) => {
      if (!("isCSS2DObject" in o)) return;
      const tag = o as THREE.Object3D as CSS2DObject;
      let t = known.get(tag);
      if (!t) known.set(tag, (t = { o: tag, el: tag.element, on: false, x: 0, y: 0, d: 0, covered: false, drawnX: NaN, drawnY: NaN, z: 0 }));
      was.delete(t);
      tags.push(t);
    });
    for (const t of was) hide(t); // left with its group
  }
  const hide = (t: Tag) => t.on && ((t.on = false), (t.z = 0), (t.el.style.display = "none"));
  const visible = (o: THREE.Object3D | null) => {
    for (; o; o = o.parent) if (!o.visible) return false;
    return true;
  };

  /** Writes what changed to the elements; `shown` nearest first, the nearest on top. A covered tag waits where it was last put.
   *  A new z-index costs the browser 10 to 50 times a move, so a tag keeps its own while that still puts it above every farther one;
   *  else it gets one halfway to the next tag's, for later ones to fit between. */
  function draw(shown: Tag[]) {
    const drawn: Tag[] = [];
    for (const t of shown) {
      const { style } = t.el, visibility = t.covered ? "hidden" : "";
      if (style.visibility !== visibility) style.visibility = visibility;
      if (!t.covered) drawn.push(t);
      else if (((t.z = 0), !Number.isNaN(t.drawnX))) continue;
      if (t.x !== t.drawnX || t.y !== t.drawnY) style.transform = `translate(-50%, -50%) translate(${(t.drawnX = t.x)}px, ${(t.drawnY = t.y)}px)${scale === 1 ? "" : ` scale(${scale})`}`;
    }
    let below = 0;
    for (let i = drawn.length - 1; i >= 0; i--) {
      const t = drawn[i], above = i ? drawn[i - 1].z : 0;
      if (t.z <= below) t.el.style.zIndex = String((t.z = above > below + 1 ? (below + above) >> 1 : below + 1000));
      below = t.z;
    }
  }
  let declutter = tagDeclutter(placeGap, draw);

  return (camera: THREE.Camera) => {
    if (tree !== treeChanges()) (tree = treeChanges()), find();
    if (scale !== size()) { // each tag put and measured again
      scale = size();
      labels.domElement.style.setProperty("--tag-scale", String(scale));
      for (const t of tags) t.drawnX = NaN;
      declutter.stop();
      declutter = tagDeclutter(placeGap, draw);
    }
    camera.updateMatrixWorld();
    vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    eye.setFromMatrixPosition(camera.matrixWorld);
    const { width, height } = labels.getSize(), layer = labels.domElement, shown: Tag[] = [];
    let parent: THREE.Object3D | null = null, open = false; // tags come group by group: look a group's parents up once
    for (const t of tags) {
      const { o, el } = t;
      if (o.visible && o.parent !== parent) open = visible((parent = o.parent));
      if (!o.visible || !open) { hide(t); continue; }
      at.setFromMatrixPosition(o.matrixWorld);
      t.d = at.distanceToSquared(eye);
      at.applyMatrix4(vp);
      if (at.z < -1 || at.z > 1) { hide(t); continue; }
      o.onBeforeRender(labels as never, scene as never, camera as never);
      if (!t.on) (t.on = true), (el.style.display = "");
      (t.x = ((at.x + 1) * width) / 2), (t.y = ((1 - at.y) * height) / 2);
      if (el.parentNode !== layer) layer.appendChild(el);
      shown.push(t);
    }
    declutter(shown.sort((a, b) => a.d - b.d));
  };
}
