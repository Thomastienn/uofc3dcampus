// What is drawn over the scene whatever stands before it (routes, the you-are-here dot, marks: materials with no depth test), taken out
// of High's picture and drawn on the finished one, so its last passes (post.ts) change neither its colours nor its edges.
import * as THREE from "three";
import { treeChanges } from "./unchanged.ts";

const flat = (o: THREE.Object3D) => {
  const m = (o as THREE.Mesh).material;
  return !!m && (Array.isArray(m) ? m.every((x) => !x.depthTest) : !m.depthTest);
};

export function overlays(scene: THREE.Scene) {
  const top = Object.assign(new THREE.Scene(), { matrixWorldAutoUpdate: false });
  let found: THREE.Object3D[] = [], tree = -1;
  // the route's lines turn their depth test on in Explore and off again (route/line/draw.ts), with no change to the tree
  const find = (o: THREE.Object3D) => void (flat(o) || "isLineSegments2" in o ? found.push(o) : o.children.forEach(find)); // what hangs on one is drawn with it
  const shown = (o: THREE.Object3D | null): boolean => !o || (o.visible && shown(o.parent));
  return {
    /** Draw the scene by f without them. */
    without(f: () => void) {
      if (tree !== treeChanges()) (tree = treeChanges()), (found = []), find(scene);
      top.children = found.filter((o) => flat(o) && shown(o)); // not add(), which would take them out of the scene
      for (const o of top.children) o.visible = false;
      try {
        f();
      } finally {
        for (const o of top.children) o.visible = true;
      }
    },
    /** Draw those left out last over what is in the target now. */
    draw(renderer: THREE.WebGLRenderer, camera: THREE.Camera) {
      if (!top.children.length) return;
      top.fog = scene.fog;
      const { autoClear } = renderer;
      renderer.autoClear = false;
      renderer.render(top, camera);
      renderer.autoClear = autoClear;
    },
  };
}
