// Warm pools of lamplight on the ground under each street lamp (life/light/night.ts): one radial-gradient disc per lamp, tilted to
// the terrain, that multiplies what is under it (dst * (1 + light)) so snow brightens more than asphalt, as under a real lamp.
// No real lights. Shown at night on every level but very low, and kept out of the ambient-occlusion pass.
import * as THREE from "three";
import { LEVELS } from "../../quality";
import type { Stage } from "../../stage";
import { noAO } from "./noAO";

/** Over the map fills (0.71-0.95 m under the terrain height, map/osmGround.ts) and building ground patches (0.3-0.5, campus/building.ts). */
const LIFT = -0.25;
const UP = new THREE.Vector3(0, 1, 0);
/** Pool radius in lamp heights: the tail is ~6% at the rim. */
const REACH = 4;

/** Where the lens is in the model: the centroid of its warm-white vertices (see night.ts lens), else the top of the model. */
function lensOf(geo: THREE.BufferGeometry) {
  const pos = geo.getAttribute("position"), col = geo.getAttribute("color");
  const c = new THREE.Vector3();
  let n = 0;
  for (let i = 0; col && i < col.count; i++)
    if (col.getX(i) > 0.7 && col.getZ(i) < col.getX(i) * 0.95) c.add(new THREE.Vector3().fromBufferAttribute(pos, i)), n++;
  if (n) return c.divideScalar(n);
  geo.computeBoundingBox();
  return new THREE.Vector3(0, geo.boundingBox!.max.y, 0);
}

export function lampPools(st: Stage, dark: { value: number }) {
  // src * dst + dst: the framebuffer is 8-bit, so one pass tops out at 2x (the blend is on sRGB values)
  const mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false,
    blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  mat.onBeforeCompile = (s) => {
    s.uniforms.cfNight = dark;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 cfP;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\ncfP = position.xz * 2.0;");
    // cfP is distance over the disc radius (REACH lamp heights): a wide lens's 1 / (1 + (d/h)^2) with a long soft tail, no rim
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float cfNight;\nvarying vec2 cfP;")
      .replace("#include <dithering_fragment>", `#include <dithering_fragment>
float cfR = length(cfP), cfD = cfR * ${REACH.toFixed(1)};
gl_FragColor = vec4(vec3(1.0, 0.68, 0.38) * cfNight * 0.9 / (1.0 + cfD * cfD) * (1.0 - smoothstep(0.5, 1.0, cfR)), 1.0);`);
  };
  const disc = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const done = new Set<string>();
  const show = () => LEVELS[st.level()].scenery && dark.value > 0;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), n = new THREE.Vector3(), s = new THREE.Vector3();

  /** Pools for url's lamps, once: the tier swap moves no lamp. */
  return (url: string, ims: (THREE.InstancedMesh | THREE.BatchedMesh)[]) => {
    if (done.has(url) || !ims.length) return;
    done.add(url);
    const at = lensOf(ims[0].geometry);
    const len = (im: THREE.InstancedMesh | THREE.BatchedMesh) => im instanceof THREE.BatchedMesh ? im.instanceCount : im.count;
    const count = ims.reduce((k, im) => k + len(im), 0);
    const pools = new THREE.InstancedMesh(disc, mat, count);
    let i = 0;
    for (const im of ims)
      for (let j = 0, cnt = len(im); j < cnt; j++) {
        im.getMatrixAt(j, m);
        p.copy(at).applyMatrix4(m);
        const y = st.y(p.x, p.z), h = Math.max(p.y - y, 2);
        // the slope by central differences, so the disc lies on the hill rather than cutting into it
        n.set(st.y(p.x - 1, p.z) - st.y(p.x + 1, p.z), 2, st.y(p.x, p.z - 1) - st.y(p.x, p.z + 1)).normalize();
        pools.setMatrixAt(i++, m.compose(s.set(p.x, y + LIFT, p.z), q.setFromUnitVectors(UP, n), p.setScalar(h * 2 * REACH)));
      }
    pools.computeBoundingSphere();
    // drawn twice over the same instances: 2x per pass is too faint on a dark night, two passes reach 4x
    const again = new THREE.InstancedMesh(disc, mat, count);
    again.instanceMatrix = pools.instanceMatrix;
    again.boundingSphere = pools.boundingSphere;
    const both = new THREE.Group().add(pools, again);
    st.part("furniture").add(both);
    noAO(st.scene, both, show);
    st.redraw();
  };
}
