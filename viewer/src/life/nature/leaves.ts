// Fallen leaves through the fall, on every level but very low: the map of where the broadleaf crowns drop theirs (leafmap.ts),
// which the ground (litter.ts) and the falling leaves (falling.ts) read, and raked piles (models/_props/props_leaves.py) by
// some of those trees.
import * as THREE from "three";
import type { Stage } from "../../stage";
import { groundTint } from "../../look";
import { MAP_KINDS } from "../../map/ground/osmGround";
import { leafPiles } from "../clock";
import { lookDate, onClock, onDressed, patch } from "../hooks";
import { fleet, glbMesh, movers } from "../movers/movers";
import { type Crown, leafMap, pileSpots } from "./leafmap";

const blank = () => Object.assign(new THREE.DataTexture(new Uint8Array(4), 1, 1), { needsUpdate: true });
/** The leaf map (leafmap.ts: r, g, b the near, grove and far spreads, 0..1) over a box of the campus (min x, min z, 1 / width,
 *  1 / depth, m). */
export const leafMapU = { value: blank() }, leafBoxU = { value: new THREE.Vector4(0, 0, 1, 1) };
/** m from the main campus's middle (the world origin) the leaves reach: 2.5 m texels. shortcut: the other campuses and the
 *  city trees farther out get none; tile the map if they need them. */
const REACH = 1500;
const MAX_PILES = 400;
const KINDS = ["leaf_pile", "leaf_pile_2", "leaf_pile_3"];
/** m a pile sits into the ground, so no lawn shows under its rim on a slope. */
const SINK = 0.04;

/** Each broadleaf copy in the trees batch (map/dressing.ts marks evergreens' vertices lifeNeedle 1): its base and crown radius, m. */
function broadleaf(b: THREE.BatchedMesh) {
  const needle = b.geometry.getAttribute("lifeNeedle"), m = new THREE.Matrix4(), box = new THREE.Box3();
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), out: Crown[] = [];
  b.updateMatrixWorld(true);
  for (let i = 0; i < b.instanceCount; i++) {
    const g = b.getGeometryIdAt(i);
    if (needle.getX(b.getGeometryRangeAt(g)!.vertexStart)) continue;
    b.getMatrixAt(i, m).premultiply(b.matrixWorld).decompose(p, q, s);
    b.getBoundingBoxAt(g, box);
    out.push({ x: p.x, z: p.z, r: Math.max(1.5, ((box.max.x - box.min.x + box.max.z - box.min.z) / 4) * s.x) });
  }
  return out;
}

/** Upload the leaf map of these trees. */
function upload(trees: Crown[]) {
  const l = leafMap(trees);
  if (!l) return;
  const tex = new THREE.DataTexture(l.data, l.w, l.h);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  leafMapU.value.dispose();
  leafMapU.value = tex;
  leafBoxU.value.set(l.x0, l.z0, 1 / (l.w * l.cell), 1 / (l.h * l.cell));
}

export function leaves(st: Stage) {
  const ims: THREE.InstancedMesh[] = [];
  let piles: number[][] = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const show = () => {
    const on = leafPiles(lookDate());
    ims.forEach((im) => (im.count = 0));
    for (const [x, z, yaw, sx, sz, k] of piles) {
      const im = ims[k];
      if (!im || !on) continue;
      im.setMatrixAt(im.count++, m.compose(p.set(x, st.y(x, z) + MAP_KINDS.grass.y - SINK, z), q.setFromAxisAngle(up, yaw), s.set(sx, (sx + sz) / 2, sz)));
    }
    ims.forEach((im) => (im.instanceMatrix.needsUpdate = true));
    st.redraw();
  };
  onDressed((url, [b]) => {
    if (url !== "/models/_trees/batch.glb") return;
    const trees = broadleaf(b as THREE.BatchedMesh).filter((t) => Math.max(Math.abs(t.x), Math.abs(t.z)) < REACH);
    upload(trees);
    piles = pileSpots(trees, MAX_PILES);
    show();
  });
  const g = movers(st, "furniture", () => {});
  Promise.all(KINDS.map((k) => glbMesh(`/models/_props/${k}.glb`))).then((got) => {
    for (const { geo, mat } of got) {
      mat.side = THREE.DoubleSide; // the leaves are single faces
      // dry leaves are matte: the trim's glossy white would wash them in sky blue
      Object.assign(mat as THREE.MeshStandardMaterial, { roughnessMap: null, metalnessMap: null, roughness: 0.85, metalness: 0 });
      // thin leaves let the daylight through: their shade glows a little, as bright as the litter round them on the unlit levels
      patch(mat, "pile", (sh) => {
        sh.uniforms.pileTint = groundTint;
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 pileTint;")
          .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += 0.35 * diffuseColor.rgb * pileTint;");
      });
      g.add((ims[ims.length] = fleet(geo, mat, MAX_PILES)));
    }
    show();
    setInterval(show, 60e3);
    onClock(show);
  });
}
