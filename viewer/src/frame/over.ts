// What is drawn over the scene whatever stands before it (routes, the you-are-here dot, marks: materials with no depth test), taken out
// of High's picture and drawn on the finished one, so its last passes (post.ts) change neither its colours nor its edges.
// And what moves through that picture without a depth (rain, snow, headlight on a road), which steady.ts must know of: it lowers the
// picture's alpha, which nothing else uses, by its opacity; light by a little, as it lies there for longer than a drop.
import * as THREE from "three";
import { NO_AO } from "./layers.ts";
import { treeChanges } from "../unchanged.ts";

const flat = (o: THREE.Object3D) => {
  const m = (o as THREE.Mesh).material;
  return !!m && (Array.isArray(m) ? m.every((x) => !x.depthTest) : !m.depthTest);
};

/** Blending as it is, but for the alpha. */
const MARKING = { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendAlpha: 0.996 };
const passing = (o: THREE.Object3D) => {
  const m = (o as THREE.Mesh).material as THREE.Material | undefined;
  return !!m && o.layers.mask === 1 << NO_AO && m.transparent && !m.depthWrite && (m.blending === THREE.NormalBlending || m.blending === THREE.AdditiveBlending);
};

/** Cars, birds and the like, whose instances are placed anew each frame, and what says so itself. */
export const moves = (o: THREE.Object3D) => o.layers.mask === 1 << NO_AO && ((o as THREE.InstancedMesh).instanceMatrix?.usage === THREE.DynamicDrawUsage || !!o.userData.moves);

export function overlays(scene: THREE.Scene) {
  const top = Object.assign(new THREE.Scene(), { matrixWorldAutoUpdate: false });
  let found: THREE.Object3D[] = [], marking: THREE.Material[] = [], tree = -1;
  // the route's lines turn their depth test on in Explore and off again (route/line/draw.ts), with no change to the tree
  const find = (o: THREE.Object3D) => void (flat(o) || "isLineSegments2" in o ? found.push(o) : (passing(o) && marking.push((o as THREE.Mesh).material as THREE.Material), o.children.forEach(find))); // what hangs on one is drawn with it
  const shown = (o: THREE.Object3D | null): boolean => !o || (o.visible && shown(o.parent));
  return {
    /** Draw the scene by f without them. */
    without(f: () => void) {
      if (tree !== treeChanges()) (tree = treeChanges()), (found = []), (marking = []), find(scene), (marking = [...new Set(marking)]);
      top.children = found.filter((o) => flat(o) && shown(o)); // not add(), which would take them out of the scene
      for (const o of top.children) o.visible = false;
      const was = marking.map(({ blending, blendSrc, blendDst, blendSrcAlpha, blendDstAlpha, blendAlpha }) => ({ blending, blendSrc, blendDst, blendSrcAlpha, blendDstAlpha, blendAlpha }));
      for (const m of marking) Object.assign(m, MARKING, m.blending === THREE.AdditiveBlending ? { blendDst: THREE.OneFactor, blendDstAlpha: THREE.ConstantAlphaFactor } : { blendDst: THREE.OneMinusSrcAlphaFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
      try {
        f();
      } finally {
        for (const o of top.children) o.visible = true;
        marking.forEach((m, i) => Object.assign(m, was[i]));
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
