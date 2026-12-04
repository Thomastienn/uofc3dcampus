// GTAO (post.ts) draws the scene once more with scene.overrideMaterial for its depth and normals; a sky or a light pool drawn
// there would read as a surface and shade what is behind it.
import type * as THREE from "three";

/** Show o while show() holds, and never in GTAO's pass. */
export function noAO(scene: THREE.Scene, o: THREE.Object3D, show: () => boolean) {
  const prev = scene.onBeforeRender;
  scene.onBeforeRender = function (...a) {
    o.visible = show() && !scene.overrideMaterial;
    prev.apply(this, a);
  };
}
